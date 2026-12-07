import { NextRequest, NextResponse } from "next/server";
import { recordAdminAudit, requireAdmin } from "@/lib/auth/admin";
import { revalidateStorefrontCatalog } from "@/lib/catalog/revalidation";
import { connectToDatabase } from "@/lib/db/mongoose";
import { verifySameOrigin } from "@/lib/security/csrf";
import { adminCategoryPayloadSchema } from "@/lib/validation/admin";
import { objectIdStringSchema } from "@/lib/validation/auth";
import { CategoryModel, ProductModel } from "@/models/index";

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
    return NextResponse.json({ error: "Invalid category ID." }, { status: 400 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = adminCategoryPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category update." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    await connectToDatabase();
    const existing = await CategoryModel.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    await CategoryModel.updateOne(
      { _id: existing._id },
      {
        $set: {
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
        },
      }
    );

    await recordAdminAudit({
      actorId: authResult.admin.id,
      action: "category.update",
      entity: "category",
      entityId: id,
      before: {
        slug: existing.slug,
        nameEn: existing.name?.en,
        visible: existing.visible,
        sortOrder: existing.sortOrder,
      },
      after: {
        slug: existing.slug,
        nameEn: data.nameEn,
        visible: data.visible,
        sortOrder: data.sortOrder,
      },
      request,
    });

    revalidateStorefrontCatalog();

    return NextResponse.json({ updated: true });
  } catch (err: unknown) {
    console.error(
      "PATCH /api/admin/categories/[id] failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to update category." },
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
    return NextResponse.json({ error: "Invalid category ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const existing = await CategoryModel.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    const linkedCount = await ProductModel.countDocuments({
      categorySlug: existing.slug,
    });
    if (linkedCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete category with ${linkedCount} assigned product(s). Hide it instead or reassign products first.`,
        },
        { status: 409 }
      );
    }

    await CategoryModel.deleteOne({ _id: existing._id });

    await recordAdminAudit({
      actorId: authResult.admin.id,
      action: "category.delete",
      entity: "category",
      entityId: id,
      before: { slug: existing.slug, nameEn: existing.name?.en },
      after: null,
      request,
    });

    revalidateStorefrontCatalog();

    return NextResponse.json({ deleted: true });
  } catch (err: unknown) {
    console.error(
      "DELETE /api/admin/categories/[id] failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to delete category." },
      { status: 500 }
    );
  }
}
