import { NextRequest, NextResponse } from "next/server";
import { getServerCatalogRepository } from "@/lib/catalog/server-repository";
import { catalogFilterQuerySchema } from "@/lib/validation/catalog";

/**
 * Read-only, Zod-validated product listing endpoint backed by MongoDB Atlas.
 * No unauthenticated mutations are exposed.
 */
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const rawFilter = {
      category: params.get("category") ?? undefined,
      search: params.get("q") ?? undefined,
      sort: params.get("sort") ?? undefined,
      weightGrams: params.get("weight")
        ? Number(params.get("weight"))
        : undefined,
      minPricePaise: params.get("minPrice")
        ? Number(params.get("minPrice"))
        : undefined,
      maxPricePaise: params.get("maxPrice")
        ? Number(params.get("maxPrice"))
        : undefined,
    };

    const parsed = catalogFilterQuerySchema.safeParse(rawFilter);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const products = await getServerCatalogRepository().getProducts(
      parsed.data
    );
    return NextResponse.json({ products, count: products.length });
  } catch (err: unknown) {
    console.error(
      "GET /api/products failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load catalogue at this time." },
      { status: 500 }
    );
  }
}

export async function POST() {
  return NextResponse.json(
    { error: "Mutations require authenticated admin access." },
    { status: 405 }
  );
}
