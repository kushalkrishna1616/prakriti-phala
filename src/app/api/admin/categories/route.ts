import { NextRequest, NextResponse } from "next/server";
import { recordAdminAudit, requireAdmin } from "@/lib/auth/admin";
import { revalidateStorefrontCatalog } from "@/lib/catalog/revalidation";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { adminCategoryPayloadSchema, slugifyText } from "@/lib/validation/admin";
import { CategoryModel, ProductModel } from "@/models/index";

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult.errorResponse) return authResult.errorResponse;

  try {
    await connectToDatabase();
    const [categories, counts] = await Promise.all([
      CategoryModel.find().sort({ sortOrder: 1, createdAt: 1 }).lean(),
      ProductModel.aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$categorySlug", count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(counts.map((c) => [c._id, c.count]));
    return NextResponse.json({
      categories: categories.map((cat) => ({
        id: String(cat._id),
        slug: cat.slug,
        name: cat.name,
        intro: cat.intro,
        image: cat.image ?? null,
        sortOrder: cat.sortOrder,
        visible: Boolean(cat.visible),
        productCount: countMap.get(cat.slug) ?? 0,
      })),
    });
  } catch (err: unknown) {
    console.error(
      "GET /api/admin/categories failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load categories." },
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
    const parsed = adminCategoryPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category data." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const slug = data.slug || slugifyText(data.nameEn);
    if (!slug) {
      return NextResponse.json(
        { error: "Unable to derive a valid slug from category name." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const existing = await CategoryModel.findOne({ slug }).select("_id").lean();
    if (existing) {
      return NextResponse.json(
        { error: `Category '${slug}' already exists.` },
        { status: 409 }
      );
    }

    const created = await CategoryModel.create({
      slug,
      name: {
        en: data.nameEn,
        te: data.nameTe ?? null,
        teReviewStatus: data.nameTe ? "verified" : "draft",
      },
      intro: {
        en: data.introEn,
        te: data.introTe ?? null,
        teReviewStatus: data.introTe ? "verified" : "draft",
      },
      image: data.image ?? null,
      sortOrder: data.sortOrder,
      visible: data.visible,
    });

    await recordAdminAudit({
      actorId: authResult.admin.id,
      action: "category.create",
      entity: "category",
      entityId: String(created._id),
      before: null,
      after: {
        slug: created.slug,
        nameEn: created.name.en,
        visible: created.visible,
        sortOrder: created.sortOrder,
      },
      request,
    });

    revalidateStorefrontCatalog();

    return NextResponse.json(
      { category: { id: String(created._id), slug: created.slug } },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error(
      "POST /api/admin/categories failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to create category." },
      { status: 500 }
    );
  }
}
