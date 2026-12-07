import "server-only";
import mongoose from "mongoose";
import { shouldIncludeDrafts } from "./mongo-repository";
import { connectToDatabase } from "../db/mongoose";
import { ProductModel, VariantModel, CartModel } from "../../models/index";

export interface ServerCartLine {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface ServerCartNotice {
  type: "removed_unavailable" | "quantity_capped";
  productId: string;
  message: string;
}

export interface ServerCartState {
  lines: ServerCartLine[];
  subtotalPaise: number;
  notices: ServerCartNotice[];
}

/**
 * Validates cart lines strictly against MongoDB Product & Variant collections.
 * Never trusts client-supplied prices or stock counts.
 */
export async function validateAndPriceCartLines(
  rawLines: ServerCartLine[]
): Promise<ServerCartState> {
  if (rawLines.length === 0) {
    return { lines: [], subtotalPaise: 0, notices: [] };
  }

  await connectToDatabase();

  const validObjectIds = rawLines
    .filter(
      (l) =>
        mongoose.isValidObjectId(l.productId) &&
        mongoose.isValidObjectId(l.variantId)
    )
    .map((l) => ({
      productId: l.productId,
      variantId: l.variantId,
      quantity: Math.max(1, Math.min(10, Math.floor(l.quantity))),
    }));

  if (validObjectIds.length === 0) {
    return { lines: [], subtotalPaise: 0, notices: [] };
  }

  const productIds = Array.from(
    new Set(validObjectIds.map((l) => new mongoose.Types.ObjectId(l.productId)))
  );
  const variantIds = Array.from(
    new Set(validObjectIds.map((l) => new mongoose.Types.ObjectId(l.variantId)))
  );

  const includeDrafts = shouldIncludeDrafts();

  const [productDocs, variantDocs] = await Promise.all([
    ProductModel.find({
      _id: mongoose.trusted({ $in: productIds }),
      status: includeDrafts
        ? mongoose.trusted({ $in: ["draft", "published"] })
        : "published",
      ...(includeDrafts ? {} : { "compliance.reviewed": true }),
    })
      .select("_id name status")
      .lean(),
    VariantModel.find({
      _id: mongoose.trusted({ $in: variantIds }),
      active: true,
      ...(includeDrafts ? {} : { isDemoVariant: false }),
    })
      .select("_id productId pricePaise stock reserved active")
      .lean(),
  ]);

  const productMap = new Map(productDocs.map((p) => [String(p._id), p]));
  const variantMap = new Map(variantDocs.map((v) => [String(v._id), v]));

  const deduped = new Map<string, ServerCartLine>();
  const notices: ServerCartNotice[] = [];

  for (const line of validObjectIds) {
    const product = productMap.get(line.productId);
    const variant = variantMap.get(line.variantId);

    if (!product || !variant || String(variant.productId) !== line.productId) {
      notices.push({
        type: "removed_unavailable",
        productId: line.productId,
        message: "An unavailable item was removed from your bag.",
      });
      continue;
    }

    const availableStock =
      typeof variant.stock === "number"
        ? Math.max(0, variant.stock - (variant.reserved ?? 0))
        : 10;

    if (availableStock <= 0) {
      notices.push({
        type: "removed_unavailable",
        productId: line.productId,
        message: `${product.name?.en ?? "Item"} is currently out of stock and was removed.`,
      });
      continue;
    }

    const key = `${line.productId}::${line.variantId}`;
    const prevQty = deduped.get(key)?.quantity ?? 0;
    const requested = prevQty + line.quantity;
    const maxAllowed = Math.min(10, availableStock);
    const finalQty = Math.min(requested, maxAllowed);

    if (requested > maxAllowed) {
      notices.push({
        type: "quantity_capped",
        productId: line.productId,
        message: `Quantity for ${product.name?.en ?? "item"} adjusted to ${finalQty}.`,
      });
    }

    deduped.set(key, {
      productId: line.productId,
      variantId: line.variantId,
      quantity: finalQty,
    });
  }

  const finalLines = Array.from(deduped.values());
  let subtotalPaise = 0;

  for (const line of finalLines) {
    const variant = variantMap.get(line.variantId);
    if (variant && typeof variant.pricePaise === "number") {
      subtotalPaise += variant.pricePaise * line.quantity;
    }
  }

  return { lines: finalLines, subtotalPaise, notices };
}

export async function getUserValidatedCart(
  userId: string
): Promise<ServerCartState> {
  await connectToDatabase();
  const cartDoc = await CartModel.findOne({ userId }).lean();
  if (!cartDoc || !Array.isArray(cartDoc.lines)) {
    return { lines: [], subtotalPaise: 0, notices: [] };
  }

  const rawLines: ServerCartLine[] = cartDoc.lines.map((l) => ({
    productId: String(l.productId),
    variantId: String(l.variantId),
    quantity: Number(l.quantity),
  }));

  const validated = await validateAndPriceCartLines(rawLines);

  if (
    validated.notices.length > 0 ||
    validated.lines.length !== rawLines.length
  ) {
    await CartModel.updateOne(
      { userId },
      {
        $set: {
          lines: validated.lines.map((l) => ({
            productId: new mongoose.Types.ObjectId(l.productId),
            variantId: new mongoose.Types.ObjectId(l.variantId),
            quantity: l.quantity,
          })),
        },
      }
    );
  }

  return validated;
}

export async function saveUserValidatedCart(
  userId: string,
  rawLines: ServerCartLine[]
): Promise<ServerCartState> {
  const validated = await validateAndPriceCartLines(rawLines);
  await CartModel.findOneAndUpdate(
    { userId },
    {
      $set: {
        lines: validated.lines.map((l) => ({
          productId: new mongoose.Types.ObjectId(l.productId),
          variantId: new mongoose.Types.ObjectId(l.variantId),
          quantity: l.quantity,
        })),
      },
    },
    { upsert: true, returnDocument: "after" }
  );
  return validated;
}
