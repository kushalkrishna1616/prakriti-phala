import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/rbac";
import { shouldIncludeDrafts } from "@/lib/catalog/mongo-repository";
import { getValidatedUserWishlist } from "@/lib/catalog/wishlist-service";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/ratelimit";
import { wishlistMutationSchema } from "@/lib/validation/auth";
import { ProductModel, WishlistModel } from "@/models/index";

export async function GET() {
  const authResult = await requireAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    const productIds = await getValidatedUserWishlist(authResult.user.id);
    return NextResponse.json({ productIds });
  } catch (err: unknown) {
    console.error(
      "GET /api/wishlist failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load wishlist." },
      { status: 500 }
    );
  }
}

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
    const parsed = wishlistMutationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }

    await connectToDatabase();
    const includeDrafts = shouldIncludeDrafts();
    const productExists = await ProductModel.findOne({
      _id: parsed.data.productId,
      status: includeDrafts
        ? mongoose.trusted({ $in: ["draft", "published"] })
        : "published",
      ...(includeDrafts ? {} : { "compliance.reviewed": true }),
    })
      .select("_id")
      .lean();

    if (!productExists) {
      return NextResponse.json(
        { error: "Product not found or unavailable." },
        { status: 404 }
      );
    }

    const current = await getValidatedUserWishlist(authResult.user.id);
    const exists = current.includes(parsed.data.productId);
    const pid = new mongoose.Types.ObjectId(parsed.data.productId);

    if (exists) {
      await WishlistModel.updateOne(
        { userId: authResult.user.id },
        { $pull: { productIds: pid } }
      );
    } else {
      await WishlistModel.findOneAndUpdate(
        { userId: authResult.user.id },
        { $addToSet: { productIds: pid } },
        { upsert: true }
      );
    }

    const productIds = await getValidatedUserWishlist(authResult.user.id);
    return NextResponse.json({ productIds, added: !exists });
  } catch (err: unknown) {
    console.error(
      "POST /api/wishlist failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update wishlist." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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
    const productId = request.nextUrl.searchParams.get("productId");
    if (!productId || !mongoose.isValidObjectId(productId)) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }

    await connectToDatabase();
    await WishlistModel.updateOne(
      { userId: authResult.user.id },
      { $pull: { productIds: new mongoose.Types.ObjectId(productId) } }
    );

    const productIds = await getValidatedUserWishlist(authResult.user.id);
    return NextResponse.json({ productIds });
  } catch (err: unknown) {
    console.error(
      "DELETE /api/wishlist failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update wishlist." },
      { status: 500 }
    );
  }
}
