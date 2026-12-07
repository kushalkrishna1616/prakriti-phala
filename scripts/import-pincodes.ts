import fs from "node:fs";
import readline from "node:readline";
import path from "node:path";
import { connectToDatabase } from "../src/lib/db/mongoose.ts";
import { PincodeModel } from "../src/models/Pincode.ts";

const DEFAULT_CSV_URL =
  "https://raw.githubusercontent.com/dropdevrahul/pincodes-india/main/pincode.csv";

const LOWER_WORDS = new Set(["and", "of", "the", "in"]);

function toDisplayCase(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";

  const normalizedAlias =
    cleaned.toUpperCase() === "TAMILNADU" ? "TAMIL NADU" : cleaned;

  return normalizedAlias
    .toLowerCase()
    .split(" ")
    .map((word, index) => {
      if (index > 0 && LOWER_WORDS.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

async function resolveInputStream(sourceArg?: string): Promise<NodeJS.ReadableStream> {
  if (sourceArg && fs.existsSync(path.resolve(sourceArg))) {
    return fs.createReadStream(path.resolve(sourceArg), { encoding: "utf8" });
  }

  const res = await fetch(sourceArg || DEFAULT_CSV_URL);
  if (!res.ok || !res.body) {
    throw new Error(`Failed to fetch India Post CSV (${res.status})`);
  }
  const { Readable } = await import("node:stream");
  return Readable.fromWeb(res.body as unknown as import("node:stream/web").ReadableStream);
}

async function main() {
  const csvPathArg = process.argv[2];
  console.log("Loading All-India Pincode Directory from:", csvPathArg || DEFAULT_CSV_URL);

  const stream = await resolveInputStream(csvPathArg);
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let headerIdx: Record<string, number> | null = null;
  const uniqueMap = new Map<
    string,
    {
      pincode: string;
      district: string;
      state: string;
      stateNormalized: string;
      deliveryOffice: boolean;
    }
  >();

  let totalRows = 0;
  for await (const rawLine of rl) {
    const line = rawLine.trim();
    if (!line) continue;
    const cols = parseCsvLine(line);

    if (!headerIdx) {
      headerIdx = {};
      cols.forEach((col, i) => {
        headerIdx![col.replace(/^\uFEFF/, "").toLowerCase()] = i;
      });
      continue;
    }

    totalRows += 1;
    const pincode = cols[headerIdx["pincode"] ?? 4]?.trim() ?? "";
    const districtRaw = cols[headerIdx["district"] ?? 7]?.trim() ?? "";
    const stateRaw = cols[headerIdx["statename"] ?? 8]?.trim() ?? "";
    const deliveryRaw = cols[headerIdx["delivery"] ?? 6]?.trim() ?? "";

    if (!/^[1-9]\d{5}$/.test(pincode) || !districtRaw || !stateRaw) {
      continue;
    }

    const isDelivery = deliveryRaw.toLowerCase() === "delivery";
    const district = toDisplayCase(districtRaw);
    const state = toDisplayCase(stateRaw);
    const stateNormalized = state.toUpperCase();

    const existing = uniqueMap.get(pincode);
    if (!existing || (!existing.deliveryOffice && isDelivery)) {
      uniqueMap.set(pincode, {
        pincode,
        district,
        state,
        stateNormalized,
        deliveryOffice: isDelivery,
      });
    }
  }

  console.log(`Parsed ${totalRows} post-office rows into ${uniqueMap.size} unique PIN codes.`);

  await connectToDatabase();
  await PincodeModel.syncIndexes();

  const entries = Array.from(uniqueMap.values());
  const BATCH_SIZE = 2000;
  let upserted = 0;

  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE);
    await PincodeModel.bulkWrite(
      batch.map((entry) => ({
        updateOne: {
          filter: { pincode: entry.pincode },
          update: {
            $set: {
              district: entry.district,
              state: entry.state,
              stateNormalized: entry.stateNormalized,
              deliveryOffice: entry.deliveryOffice,
              source: "india_post_directory",
            },
          },
          upsert: true,
        },
      })),
      { ordered: false }
    );
    upserted += batch.length;
    console.log(`Imported ${upserted}/${entries.length} PIN codes...`);
  }

  console.log("Pincode directory import complete. Total indexed:", await PincodeModel.countDocuments());
  process.exit(0);
}

main().catch((err) => {
  console.error("Pincode import failed:", err);
  process.exit(1);
});
