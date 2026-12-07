import "server-only";
import mongoose from "mongoose";
import { shouldIncludeDrafts } from "./mongo-repository";
import { connectToDatabase } from "../db/mongoose";
import { ProductModel, WishlistModel } from "../../models/index";

/**
 * Fetches a user's wishlist from MongoDB, pruning any deleted or unavailable
 * product references so customer UI and badges always match live catalog visibility.
 */
export async function getValidatedUserWishlist(userId: string): Promise<string[]> {
  await connectToDatabase();
  const doc = await WishlistModel.findOne({ userId }).lean();
  if (!doc || !Array.isArray(doc.productIds) || doc.productIds.length === 0) {
    return [];
  }

  const includeDrafts = shouldIncludeDrafts();
  const existingProducts = await ProductModel.find({
    _id: mongoose.trusted({ $in: doc.productIds }),
    status: includeDrafts
      ? mongoose.trusted({ $in: ["draft", "published"] })
      : "published",
    ...(includeDrafts ? {} : { "compliance.reviewed": true }),
  })
    .select("_id")
    .lean();

  const validSet = new Set(existingProducts.map((p) => String(p._id)));
  const cleaned = doc.productIds
    .map((id) => String(id))
    .filter((id) => validSet.has(id));

  if (cleaned.length !== doc.productIds.length) {
    await WishlistModel.updateOne(
      { userId },
      {
        $set: {
          productIds: cleaned.map((id) => new mongoose.Types.ObjectId(id)),
        },
      }
    );
  }

  return Array.from(new Set(cleaned));
}
