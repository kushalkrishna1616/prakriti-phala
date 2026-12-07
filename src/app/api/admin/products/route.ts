import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { recordAdminAudit, requireAdmin } from "@/lib/auth/admin";
import { revalidateStorefrontCatalog } from "@/lib/catalog/revalidation";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { adminProductPayloadSchema, slugifyText } from "@/lib/validation/admin";
import { sanitizeSearchQuery } from "@/lib/validation/catalog";
import { CategoryModel, ProductModel, VariantModel } from "@/models/index";

export async function GET(request: NextRequest) {
  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const q = sanitizeSearchQuery(searchParams.get("q") ?? "");
    const status = searchParams.get("status");
    const category = searchParams.get("category");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};
    if (status && ["draft", "published", "archived"].includes(status)) {
      filter.status = status;
    }
    if (category && /^[a-z0-9-]+$/.test(category)) {
      filter.categorySlug = category;
    }
    if (q) {
      const pattern = new RegExp(q, "i");
      filter.$or = [
        { "name.en": pattern },
        { "name.te": pattern },
        { slug: pattern },
        { tags: pattern },
      ];
    }

    const products = await ProductModel.find(filter)
      .sort({ sortOrder: 1, updatedAt: -1 })
      .lean();

    const productIds = products.map((p) => p._id);
    const variants =
      productIds.length > 0
        ? await VariantModel.find({
            productId: mongoose.trusted({ $in: productIds }),
          })
            .sort({ grams: 1 })
            .lean()
        : [];

    const variantsMap = new Map<string, typeof variants>();
    for (const v of variants) {
      const pid = String(v.productId);
      const list = variantsMap.get(pid) ?? [];
      list.push(v);
      variantsMap.set(pid, list);
    }

    return NextResponse.json({
      products: products.map((p) => {
        const pVariants = variantsMap.get(String(p._id)) ?? [];
        return {
          id: String(p._id),
          slug: p.slug,
          name: p.name,
          categorySlug: p.categorySlug,
          status: p.status,
          featured: Boolean(p.featured),
          sortOrder: p.sortOrder,
          media: p.media ?? [],
          content: p.content ?? {},
          compliance: p.compliance ?? { reviewed: false, intendedUse: null, licenceRef: null },
          tags: p.tags ?? [],
          aliases: p.aliases ?? [],
          updatedAt: p.updatedAt,
          variants: pVariants.map((v) => ({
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
        };
      }),
    });
  } catch (err: unknown) {
    console.error(
      "GET /api/admin/products failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load products." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    const body: unknown = await request.json();
    const parsed = adminProductPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product data." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    await connectToDatabase();

    const categoryDoc = await CategoryModel.findOne({
      slug: data.categorySlug,
    }).lean();
    if (!categoryDoc) {
      return NextResponse.json(
        { error: `Category '${data.categorySlug}' does not exist.` },
        { status: 400 }
      );
    }

    const baseSlug = data.slug || slugifyText(data.nameEn);
    if (!baseSlug) {
      return NextResponse.json(
        { error: "Could not derive a valid slug from product name." },
        { status: 400 }
      );
    }

    let finalSlug = baseSlug;
    const existingSlug = await ProductModel.findOne({ slug: finalSlug })
      .select("_id")
      .lean();
    if (existingSlug) {
      finalSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    // Check SKU collisions globally
    const requestedSkus = data.variants.map((v) => v.sku.toUpperCase());
    const skuCollision = await VariantModel.findOne({
      sku: mongoose.trusted({ $in: requestedSkus }),
    })
      .select("sku")
      .lean();
    if (skuCollision) {
      return NextResponse.json(
        { error: `SKU '${skuCollision.sku}' already exists on another variant.` },
        { status: 409 }
      );
    }

    const createdProduct = await ProductModel.create({
      slug: finalSlug,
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
    });

    const hasDefault = data.variants.some((v) => v.isDefault);
    const createdVariants = await VariantModel.insertMany(
      data.variants.map((v, idx) => ({
        productId: createdProduct._id,
        label: v.label,
        grams: v.grams,
        sku: v.sku.toUpperCase(),
        pricePaise: v.pricePaise,
        comparePaise: v.comparePaise ?? null,
        stock: v.stock,
        lowStockAt: v.lowStockAt,
        isDefault: hasDefault ? v.isDefault : idx === 0,
        active: v.active,
        isDemoVariant: v.isDemoVariant,
      }))
    );

    await recordAdminAudit({
      actorId: authResult.admin.id,
      action: "product.create",
      entity: "product",
      entityId: String(createdProduct._id),
      before: null,
      after: {
        slug: createdProduct.slug,
        status: createdProduct.status,
        variants: createdVariants.map((v) => ({
          sku: v.sku,
          label: v.label,
          pricePaise: v.pricePaise,
          stock: v.stock,
        })),
      },
      request,
    });

    revalidateStorefrontCatalog([createdProduct.slug]);

    return NextResponse.json(
      {
        product: {
          id: String(createdProduct._id),
          slug: createdProduct.slug,
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error(
      "POST /api/admin/products failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to create product." },
      { status: 500 }
    );
  }
}
