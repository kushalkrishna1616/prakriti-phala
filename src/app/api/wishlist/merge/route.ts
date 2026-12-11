import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/rbac";
import { shouldIncludeDrafts } from "@/lib/catalog/mongo-repository";
import { getValidatedUserWishlist } from "@/lib/catalog/wishlist-service";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/ratelimit";
import { wishlistMergeSchema } from "@/lib/validation/auth";
import { ProductModel, WishlistModel } from "@/models/index";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const limit = await checkRateLimit(`rl:wishlist:${authResult.user.id}`, 60, 60);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = wishlistMergeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid wishlist merge payload." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const candidateIds = parsed.data.productIds
      .filter((id) => mongoose.isValidObjectId(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    if (candidateIds.length > 0) {
      const includeDrafts = shouldIncludeDrafts();
      const validProducts = await ProductModel.find({
        _id: mongoose.trusted({ $in: candidateIds }),
        status: includeDrafts
          ? mongoose.trusted({ $in: ["draft", "published"] })
          : "published",
        ...(includeDrafts ? {} : { "compliance.reviewed": true }),
      })
        .select("_id")
        .lean();

      const validIds = validProducts.map((p) => p._id);
      if (validIds.length > 0) {
        await WishlistModel.findOneAndUpdate(
          { userId: authResult.user.id },
          { $addToSet: { productIds: { $each: validIds } } },
          { upsert: true }
        );
      }
    }

    const productIds = await getValidatedUserWishlist(authResult.user.id);
    return NextResponse.json({ productIds });
  } catch (err: unknown) {
    console.error(
      "POST /api/wishlist/merge failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to merge wishlist." },
      { status: 500 }
    );
  }
}
