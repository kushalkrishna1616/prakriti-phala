import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { recordAdminAudit, requireAdmin } from "@/lib/auth/admin";
import { revalidateStorefrontCatalog } from "@/lib/catalog/revalidation";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { adminProductPayloadSchema } from "@/lib/validation/admin";
import { objectIdStringSchema } from "@/lib/validation/auth";
import {
  CategoryModel,
  OrderModel,
  ProductModel,
  VariantModel,
} from "@/models/index";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = await context.params;
  if (!objectIdStringSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const product = await ProductModel.findById(id).lean();
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const variants = await VariantModel.find({ productId: product._id })
      .sort({ grams: 1 })
      .lean();

    return NextResponse.json({
      product: {
        id: String(product._id),
        slug: product.slug,
        name: product.name,
        categorySlug: product.categorySlug,
        status: product.status,
        featured: Boolean(product.featured),
        sortOrder: product.sortOrder,
        tags: product.tags ?? [],
        aliases: product.aliases ?? [],
        media: product.media ?? [],
        content: product.content ?? {},
        compliance: product.compliance ?? {
          reviewed: false,
          intendedUse: null,
          licenceRef: null,
        },
        variants: variants.map((v) => ({
          id: String(v._id),
          label: v.label,
          grams: v.grams,
          sku: v.sku,
          pricePaise: v.pricePaise,
          comparePaise: v.comparePaise,
          stock: v.stock,
          lowStockAt: v.lowStockAt,
          isDefault: Boolean(v.isDefault),
          active: v.active !== false,
          isDemoVariant: Boolean(v.isDemoVariant),
        })),
      },
    });
  } catch (err: unknown) {
    console.error(
      "GET /api/admin/products/[id] failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load product." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = await context.params;
  if (!objectIdStringSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = adminProductPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product update." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    await connectToDatabase();

    const existingProduct = await ProductModel.findById(id).lean();
    if (!existingProduct) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const categoryDoc = await CategoryModel.findOne({
      slug: data.categorySlug,
    }).lean();
    if (!categoryDoc) {
      return NextResponse.json(
        { error: `Category '${data.categorySlug}' does not exist.` },
        { status: 400 }
      );
    }

    const beforeVariants = await VariantModel.find({
      productId: existingProduct._id,
    }).lean();

    // Check SKU conflicts against other products
    const requestedSkus = data.variants.map((v) => v.sku.toUpperCase());
    const conflictingSku = await VariantModel.findOne({
      sku: mongoose.trusted({ $in: requestedSkus }),
      productId: mongoose.trusted({ $ne: existingProduct._id }),
    })
      .select("sku")
      .lean();
    if (conflictingSku) {
      return NextResponse.json(
        { error: `SKU '${conflictingSku.sku}' is already used by another product.` },
        { status: 409 }
      );
    }

    const nextSlug = data.slug || existingProduct.slug;
    if (nextSlug !== existingProduct.slug) {
      const slugClash = await ProductModel.findOne({
        slug: nextSlug,
        _id: mongoose.trusted({ $ne: existingProduct._id }),
      })
        .select("_id")
        .lean();
      if (slugClash) {
        return NextResponse.json(
          { error: `Slug '${nextSlug}' is already in use.` },
          { status: 409 }
        );
      }
    }

    await ProductModel.updateOne(
      { _id: existingProduct._id },
      {
        $set: {
          slug: nextSlug,
          name: {
            en: data.nameEn,
            te: data.nameTe,
            teReviewStatus: "verified",
          },
          categoryId: categoryDoc._id,
          categorySlug: categoryDoc.slug,
          status: data.status,
          featured: data.featured,
          sortOrder: data.sortOrder,
          tags: data.tags,
          aliases: data.aliases,
          media: data.media.map((m, idx) => ({
            id: m.id,
            url: m.url,
            publicId: m.publicId ?? null,
            slot: m.slot,
            slotLabel: {
              en: idx === 0 ? "Primary Photo" : `Photo ${idx + 1}`,
              te: null,
              teReviewStatus: "draft",
            },
            alt: {
              en: m.altEn || data.nameEn,
              te: m.altTe ?? data.nameTe,
              teReviewStatus: "draft",
            },
          })),
          content: {
            description: data.descriptionEn
              ? { en: data.descriptionEn, te: data.descriptionTe ?? null, teReviewStatus: "draft" }
              : null,
            ingredients: data.ingredientsEn
              ? { en: data.ingredientsEn, te: data.ingredientsTe ?? null, teReviewStatus: "draft" }
              : null,
            suggestedUse: data.suggestedUseEn
              ? { en: data.suggestedUseEn, te: data.suggestedUseTe ?? null, teReviewStatus: "draft" }
              : null,
            storage: data.storageEn
              ? { en: data.storageEn, te: data.storageTe ?? null, teReviewStatus: "draft" }
              : null,
            shelfLife: data.shelfLifeEn
              ? { en: data.shelfLifeEn, te: data.shelfLifeTe ?? null, teReviewStatus: "draft" }
              : null,
            allergens: data.allergensEn
              ? { en: data.allergensEn, te: data.allergensTe ?? null, teReviewStatus: "draft" }
              : null,
          },
          compliance: {
            intendedUse: data.intendedUse ?? null,
            reviewed: data.complianceReviewed,
            licenceRef: data.licenceRef ?? null,
          },
        },
      }
    );

    const hasDefault = data.variants.some((v) => v.isDefault);
    const keepVariantIds = new Set<string>();

    for (let idx = 0; idx < data.variants.length; idx++) {
      const v = data.variants[idx];
      const isDefaultVal = hasDefault ? v.isDefault : idx === 0;
      const matchFilter =
        v.id && objectIdStringSchema.safeParse(v.id).success
          ? { _id: v.id, productId: existingProduct._id }
          : { sku: v.sku.toUpperCase(), productId: existingProduct._id };

      const updated = await VariantModel.findOneAndUpdate(
        matchFilter,
        {
          $set: {
            label: v.label,
            grams: v.grams,
            sku: v.sku.toUpperCase(),
            pricePaise: v.pricePaise,
            comparePaise: v.comparePaise ?? null,
            stock: v.stock,
            lowStockAt: v.lowStockAt,
            isDefault: isDefaultVal,
            active: v.active,
            isDemoVariant: v.isDemoVariant,
          },
        },
        { returnDocument: "after" }
      );
      if (updated) {
        keepVariantIds.add(String(updated._id));
        continue;
      }

      const inserted = await VariantModel.create({
        productId: existingProduct._id,
        label: v.label,
        grams: v.grams,
        sku: v.sku.toUpperCase(),
        pricePaise: v.pricePaise,
        comparePaise: v.comparePaise ?? null,
        stock: v.stock,
        lowStockAt: v.lowStockAt,
        isDefault: isDefaultVal,
        active: v.active,
        isDemoVariant: v.isDemoVariant,
      });
      keepVariantIds.add(String(inserted._id));
    }

    // Safely handle removed variants (deactivate if referenced in any order, else delete)
    const removedVariants = beforeVariants.filter(
      (bv) => !keepVariantIds.has(String(bv._id))
    );
    for (const rv of removedVariants) {
      const referencedInOrder = await OrderModel.exists({
        "lines.variantId": rv._id,
      });
      if (referencedInOrder) {
        await VariantModel.updateOne(
          { _id: rv._id },
          { $set: { active: false, isDefault: false } }
        );
      } else {
        await VariantModel.deleteOne({ _id: rv._id });
      }
    }

    const afterVariants = await VariantModel.find({
      productId: existingProduct._id,
    }).lean();

    await recordAdminAudit({
      actorId: authResult.admin.id,
      action: "product.update",
      entity: "product",
      entityId: id,
      before: {
        status: existingProduct.status,
        featured: existingProduct.featured,
        variants: beforeVariants.map((v) => ({
          sku: v.sku,
          pricePaise: v.pricePaise,
          stock: v.stock,
          active: v.active,
        })),
      },
      after: {
        status: data.status,
        featured: data.featured,
        variants: afterVariants.map((v) => ({
          sku: v.sku,
          pricePaise: v.pricePaise,
          stock: v.stock,
          active: v.active,
        })),
      },
      request,
    });

    revalidateStorefrontCatalog([existingProduct.slug, nextSlug]);

    return NextResponse.json({ updated: true, slug: nextSlug });
  } catch (err: unknown) {
    console.error(
      "PATCH /api/admin/products/[id] failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = await context.params;
  if (!objectIdStringSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const product = await ProductModel.findById(id).lean();
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    // Archive safely instead of hard-deleting to preserve historical orders & audit trail
    await ProductModel.updateOne(
      { _id: product._id },
      {
        $set: {
          status: "archived",
          featured: false,
          featuredPour: false,
        },
      }
    );

    await recordAdminAudit({
      actorId: authResult.admin.id,
      action: "product.archive",
      entity: "product",
      entityId: id,
      before: { status: product.status, slug: product.slug },
      after: { status: "archived", slug: product.slug },
      request,
    });

    revalidateStorefrontCatalog([product.slug]);

    return NextResponse.json({ archived: true });
  } catch (err: unknown) {
    console.error(
      "DELETE /api/admin/products/[id] failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to archive product." },
      { status: 500 }
    );
  }
}
