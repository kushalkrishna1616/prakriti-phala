import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import mongoose from "mongoose";
import { parseAllowlistedAdminEmails } from "../src/lib/auth/admin-allowlist.ts";
import { hashPassword } from "../src/lib/auth/password.ts";
import { connectToDatabase } from "../src/lib/db/mongoose.ts";
import { passwordPolicySchema } from "../src/lib/validation/auth.ts";
import { UserModel } from "../src/models/index.ts";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envPath);
}

async function run() {
  const allowlist = parseAllowlistedAdminEmails(process.env.ADMIN_EMAILS);
  if (allowlist.length === 0) {
    console.error(
      "ADMIN_EMAILS is not configured in .env.local. Add up to two comma-separated emails first."
    );
    process.exitCode = 1;
    return;
  }

  console.log("\nPrakriti Phala — Server-Only Admin Account Setup");
  console.log(`Allowlisted emails (${allowlist.length}/2):`);
  allowlist.forEach((email, idx) => console.log(`  ${idx + 1}. ${email}`));

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const emailInput = (
      await rl.question("\nEnter allowlisted admin email to configure: ")
    )
      .trim()
      .toLowerCase();

    if (!allowlist.includes(emailInput)) {
      console.error("Denied: Email is not present in ADMIN_EMAILS.");
      process.exitCode = 1;
      return;
    }

    const nameInput = (
      await rl.question("Admin display name (e.g. Brand Admin): ")
    ).trim();

    const passwordInput = await rl.question(
      "Set password (min 8 chars, letter + number): "
    );
    const pwCheck = passwordPolicySchema.safeParse(passwordInput);
    if (!pwCheck.success) {
      console.error(pwCheck.error.issues[0]?.message ?? "Weak password.");
      process.exitCode = 1;
      return;
    }

    await connectToDatabase();
    const passwordHash = await hashPassword(pwCheck.data);
    const now = new Date();

    const existing = await UserModel.findOne({ email: emailInput });
    if (existing) {
      await UserModel.updateOne(
        { _id: existing._id },
        {
          $set: {
            name: nameInput || existing.name || "Administrator",
            passwordHash,
            role: "admin",
            emailVerified: existing.emailVerified ?? now,
            failedLoginAttempts: 0,
            lockedUntil: null,
          },
          $addToSet: { authProviders: "credentials" },
        }
      );
      console.log(`\nUpdated verified admin credentials for ${emailInput}.`);
    } else {
      await UserModel.create({
        email: emailInput,
        name: nameInput || "Administrator",
        passwordHash,
        role: "admin",
        emailVerified: now,
        authProviders: ["credentials"],
      });
      console.log(`\nCreated verified admin account for ${emailInput}.`);
    }
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

run().catch((err: unknown) => {
  console.error("Admin setup failed:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
