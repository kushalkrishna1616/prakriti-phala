"use client";

import * as React from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  CloudinaryUploader,
  type EditableMediaItem,
} from "@/components/admin/CloudinaryUploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface AdminCategorySummary {
  id: string;
  slug: string;
  name: { en: string; te?: string | null };
  intro: { en: string; te?: string | null };
  image?: string | null;
  sortOrder: number;
  visible: boolean;
  productCount: number;
}

export interface AdminVariantDraft {
  id?: string;
  label: string;
  grams: string;
  sku: string;
  priceInr: string;
  stock: string;
  lowStockAt: string;
  isDefault: boolean;
  active: boolean;
  isDemoVariant: boolean;
}

export interface EditableProductData {
  id?: string;
  slug?: string;
  name?: { en: string; te?: string | null };
  categorySlug?: string;
  status?: "draft" | "published" | "archived";
  featured?: boolean;
  sortOrder?: number;
  tags?: string[];
  aliases?: string[];
  media?: Array<{
    id: string;
    url: string | null;
    publicId?: string | null;
    slot?: "pouch_front" | "bowl_loose" | "lifestyle" | "label_back" | "gallery";
    alt?: { en?: string; te?: string | null };
  }>;
  variants?: Array<{
    id?: string;
    label: string;
    grams: number;
    sku: string;
    pricePaise: number | null;
    stock: number | null;
    lowStockAt?: number;
    isDefault?: boolean;
    active?: boolean;
    isDemoVariant?: boolean;
  }>;
  content?: {
    description?: { en?: string; te?: string | null } | null;
    ingredients?: { en?: string; te?: string | null } | null;
    suggestedUse?: { en?: string; te?: string | null } | null;
    storage?: { en?: string; te?: string | null } | null;
    shelfLife?: { en?: string; te?: string | null } | null;
    allergens?: { en?: string; te?: string | null } | null;
  };
  compliance?: {
    intendedUse?: string | null;
    reviewed?: boolean;
    licenceRef?: string | null;
  };
}

function emptyVariant(idx: number): AdminVariantDraft {
  return {
    label: idx === 0 ? "100g" : "",
    grams: idx === 0 ? "100" : "",
    sku: "",
    priceInr: "",
    stock: "0",
    lowStockAt: "5",
    isDefault: idx === 0,
    active: true,
    isDemoVariant: false,
  };
}

interface ProductEditorPanelProps {
  categories: AdminCategorySummary[];
  initialProduct?: EditableProductData | null;
  cloudinaryConfigured: boolean;
  onSaved: (message: string) => void;
  onCancel?: () => void;
}

export function ProductEditorPanel({
  categories,
  initialProduct,
  cloudinaryConfigured,
  onSaved,
  onCancel,
}: ProductEditorPanelProps) {
  const isEditing = Boolean(initialProduct?.id);

  const [nameEn, setNameEn] = React.useState(initialProduct?.name?.en ?? "");
  const [nameTe, setNameTe] = React.useState(initialProduct?.name?.te ?? "");
  const [slug, setSlug] = React.useState(initialProduct?.slug ?? "");
  const [categorySlug, setCategorySlug] = React.useState(
    initialProduct?.categorySlug || categories[0]?.slug || "podulu"
  );
  const [media, setMedia] = React.useState<EditableMediaItem[]>(() =>
    (initialProduct?.media ?? [])
      .filter((m) => Boolean(m.url))
      .map((m) => ({
        id: m.id,
        url: m.url,
        publicId: m.publicId ?? null,
        slot: m.slot ?? "gallery",
        altEn: m.alt?.en ?? "",
        altTe: m.alt?.te ?? null,
      }))
  );

  const [variants, setVariants] = React.useState<AdminVariantDraft[]>(() =>
    initialProduct?.variants && initialProduct.variants.length > 0
      ? initialProduct.variants.map((v, i) => ({
          id: v.id,
          label: v.label,
          grams: String(v.grams),
          sku: v.sku,
          priceInr:
            typeof v.pricePaise === "number"
              ? (v.pricePaise / 100).toFixed(2).replace(/\.00$/, "")
              : "",
          stock: typeof v.stock === "number" ? String(v.stock) : "0",
          lowStockAt: String(v.lowStockAt ?? 5),
          isDefault: Boolean(v.isDefault ?? i === 0),
          active: v.active !== false,
          isDemoVariant: Boolean(v.isDemoVariant),
        }))
      : [emptyVariant(0)]
  );

  // Collapsible additional & compliance fields
  const [showAdditional, setShowAdditional] = React.useState(false);
  const [status, setStatus] = React.useState<"draft" | "published" | "archived">(
    initialProduct?.status ?? "draft"
  );
  const [featured, setFeatured] = React.useState(
    Boolean(initialProduct?.featured)
  );
  const [tagsRaw, setTagsRaw] = React.useState(
    (initialProduct?.tags ?? []).join(", ")
  );
  const [descriptionEn, setDescriptionEn] = React.useState(
    initialProduct?.content?.description?.en ?? ""
  );
  const [descriptionTe, setDescriptionTe] = React.useState(
    initialProduct?.content?.description?.te ?? ""
  );
  const [ingredientsEn, setIngredientsEn] = React.useState(
    initialProduct?.content?.ingredients?.en ?? ""
  );
  const [allergensEn, setAllergensEn] = React.useState(
    initialProduct?.content?.allergens?.en ?? ""
  );
  const [intendedUse, setIntendedUse] = React.useState(
    initialProduct?.compliance?.intendedUse ?? ""
  );
  const [storageEn, setStorageEn] = React.useState(
    initialProduct?.content?.storage?.en ?? ""
  );
  const [shelfLifeEn, setShelfLifeEn] = React.useState(
    initialProduct?.content?.shelfLife?.en ?? ""
  );
  const [licenceRef, setLicenceRef] = React.useState(
    initialProduct?.compliance?.licenceRef ?? ""
  );
  const [complianceReviewed, setComplianceReviewed] = React.useState(
    Boolean(initialProduct?.compliance?.reviewed)
  );

  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function updateVariant(idx: number, patch: Partial<AdminVariantDraft>) {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (patch.isDefault && i !== idx) {
          return { ...v, isDefault: false };
        }
        return i === idx ? { ...v, ...patch } : v;
      })
    );
  }

  function addVariantPreset(label: string, grams: string) {
    setVariants((prev) => [
      ...prev,
      {
        label,
        grams,
        sku: "",
        priceInr: "",
        stock: "0",
        lowStockAt: "5",
        isDefault: false,
        active: true,
        isDemoVariant: false,
      },
    ]);
  }

  function addVariantRow() {
    setVariants((prev) => [...prev, emptyVariant(prev.length)]);
  }

  function removeVariantRow(idx: number) {
    setVariants((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((_, i) => i !== idx);
      if (!filtered.some((v) => v.isDefault)) {
        filtered[0] = { ...filtered[0], isDefault: true };
      }
      return filtered;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!nameEn.trim() || !nameTe.trim()) {
      setError("Both English name and Telugu name are required.");
      return;
    }

    const parsedVariants = variants.map((v) => {
      const gramsNum = Number.parseInt(v.grams, 10);
      const inrNum = Number.parseFloat(v.priceInr);
      const stockNum = Number.parseInt(v.stock, 10);
      const lowNum = Number.parseInt(v.lowStockAt || "5", 10);

      return {
        ...(v.id ? { id: v.id } : {}),
        label: v.label.trim(),
        grams: Number.isFinite(gramsNum) ? gramsNum : 0,
        sku: v.sku.trim().toUpperCase(),
        pricePaise: Number.isFinite(inrNum) ? Math.round(inrNum * 100) : null,
        comparePaise: null,
        stock: Number.isFinite(stockNum) ? stockNum : null,
        lowStockAt: Number.isFinite(lowNum) ? lowNum : 5,
        isDefault: v.isDefault,
        active: v.active,
        isDemoVariant: v.isDemoVariant,
      };
    });

    const invalidVariant = parsedVariants.find(
      (v) =>
        !v.label ||
        v.grams < 1 ||
        !v.sku ||
        v.pricePaise === null ||
        v.pricePaise < 0 ||
        v.stock === null ||
        v.stock < 0
    );
    if (invalidVariant) {
      setError(
        "Every variant must have Weight label, Grams (>=1), SKU, non-negative Selling Price in INR, and Stock (>=0)."
      );
      return;
    }

    const skuSet = new Set<string>();
    for (const v of parsedVariants) {
      if (skuSet.has(v.sku)) {
        setError(`Duplicate variant SKU "${v.sku}" detected. Each pack weight must have a unique SKU.`);
        return;
      }
      skuSet.add(v.sku);
    }

    if (status === "published") {
      const missing: string[] = [];
      if (!media.some((m) => Boolean(m.url))) missing.push("at least 1 uploaded product photo");
      if (!descriptionEn.trim()) missing.push("English product description");
      if (!ingredientsEn.trim()) missing.push("verified ingredients list");
      if (!intendedUse.trim()) missing.push("intended culinary use");
      if (!storageEn.trim()) missing.push("storage instructions");
      if (!shelfLifeEn.trim()) missing.push("shelf life duration");
      if (!complianceReviewed) missing.push("Compliance & Details Verified checkbox");

      if (missing.length > 0) {
        setShowAdditional(true);
        setError(
          `Before publishing live to customers, please complete: ${missing.join(", ")}. Or keep Status as Draft to save your work in progress.`
        );
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        nameEn: nameEn.trim(),
        nameTe: nameTe.trim(),
        ...(slug.trim() ? { slug: slug.trim().toLowerCase() } : {}),
        categorySlug,
        status,
        featured,
        sortOrder: initialProduct?.sortOrder ?? 0,
        tags: tagsRaw
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        aliases: initialProduct?.aliases ?? [],
        media: media.map((m) => ({
          id: m.id,
          url: m.url,
          publicId: m.publicId ?? null,
          slot: m.slot,
          altEn: m.altEn || nameEn.trim(),
          altTe: m.altTe ?? nameTe.trim(),
        })),
        variants: parsedVariants,
        descriptionEn: descriptionEn.trim() || null,
        descriptionTe: descriptionTe.trim() || null,
        ingredientsEn: ingredientsEn.trim() || null,
        ingredientsTe: null,
        suggestedUseEn: null,
        suggestedUseTe: null,
        storageEn: storageEn.trim() || null,
        storageTe: null,
        shelfLifeEn: shelfLifeEn.trim() || null,
        shelfLifeTe: null,
        allergensEn: allergensEn.trim() || null,
        allergensTe: null,
        intendedUse: intendedUse.trim() || null,
        licenceRef: licenceRef.trim() || null,
        complianceReviewed,
      };

      const res = await fetch(
        isEditing
          ? `/api/admin/products/${initialProduct!.id}`
          : "/api/admin/products",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to save product.");
        return;
      }

      onSaved(
        isEditing
          ? `"${nameEn.trim()}" updated and synced to storefront.`
          : `"${nameEn.trim()}" created cleanly.`
      );
    } catch {
      setError("Network error saving product.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ivory-300 pb-4">
        <div>
          <h2 className="font-display text-2xl font-medium text-brown-900">
            {isEditing ? `Edit Product: ${initialProduct?.name?.en}` : "Add New Product"}
          </h2>
          <p className="text-sm text-brown-700">
            Store prices in INR (stored safely as integer paise). Unverified items remain Draft until compliance fields are verified.
          </p>
        </div>
        {onCancel && (
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-4 py-3 text-sm text-spice-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Required Core Fields */}
      <div className="rounded-[14px] border border-ivory-300 bg-ivory-100 p-5 sm:p-6 space-y-5">
        <h3 className="font-display text-lg font-semibold text-brown-900">
          Essential Product Details
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <label
              htmlFor="prod-name-en"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              Product Name (English) *
            </label>
            <Input
              id="prod-name-en"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g. Munaga Podi"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="prod-name-te"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              Telugu Name (తెలుగు పేరు) *
            </label>
            <Input
              id="prod-name-te"
              required
              value={nameTe}
              onChange={(e) => setNameTe(e.target.value)}
              placeholder="ఉదా. మునగ పొడి"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="prod-category"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              Category *
            </label>
            <select
              id="prod-category"
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="flex h-12 w-full rounded-[8px] border border-ivory-300 bg-ivory-200 px-3.5 text-base text-brown-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-ink"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name.en} {cat.name.te ? `(${cat.name.te})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Product Photos (Cloudinary) */}
        <div className="space-y-2 pt-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
            Product Photos (Primary + Gallery)
          </p>
          <CloudinaryUploader
            items={media}
            onChange={setMedia}
            cloudinaryConfigured={cloudinaryConfigured}
            folder="products"
            productNameHint={nameEn}
          />
        </div>
      </div>

      {/* Multi-Variant Pricing, Weight & Stock Builder */}
      <div className="rounded-[14px] border border-ivory-300 bg-ivory-100 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-brown-900">
              Weight Variants, Pricing (INR) & Stock *
            </h3>
            <p className="text-xs text-brown-700">
              Add custom pack sizes (e.g. 100g, 250g, 500g, 1kg) with individual selling prices and packet stock.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => addVariantPreset("100g", "100")}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>100g</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => addVariantPreset("250g", "250")}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>250g</span>
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={addVariantRow}>
              <Plus className="h-4 w-4" />
              <span>Custom Weight</span>
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          {variants.map((v, idx) => (
            <div
              key={v.id ?? `new-${idx}`}
              className="rounded-[12px] border border-ivory-300 bg-ivory-200/55 p-4 space-y-3"
            >
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                    Weight Label *
                  </label>
                  <Input
                    required
                    value={v.label}
                    onChange={(e) => updateVariant(idx, { label: e.target.value })}
                    placeholder="e.g. 100g"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                    Grams *
                  </label>
                  <Input
                    type="number"
                    min={1}
                    required
                    value={v.grams}
                    onChange={(e) => updateVariant(idx, { grams: e.target.value })}
                    placeholder="100"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                    Price (₹ INR) *
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min={0}
                    required
                    value={v.priceInr}
                    onChange={(e) => updateVariant(idx, { priceInr: e.target.value })}
                    placeholder="e.g. 180"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                    Stock Qty *
                  </label>
                  <Input
                    type="number"
                    min={0}
                    required
                    value={v.stock}
                    onChange={(e) => updateVariant(idx, { stock: e.target.value })}
                    placeholder="50"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                    SKU *
                  </label>
                  <Input
                    required
                    value={v.sku}
                    onChange={(e) =>
                      updateVariant(idx, { sku: e.target.value.toUpperCase() })
                    }
                    placeholder="PP-MNG-100G"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="defaultVariantRadio"
                      checked={v.isDefault}
                      onChange={() => updateVariant(idx, { isDefault: true })}
                      className="accent-forest-700"
                    />
                    <span>Default pack</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={v.active}
                      onChange={(e) => updateVariant(idx, { active: e.target.checked })}
                      className="accent-forest-700"
                    />
                    <span>Available for sale</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-brown-700">
                    <input
                      type="checkbox"
                      checked={v.isDemoVariant}
                      onChange={(e) =>
                        updateVariant(idx, { isDemoVariant: e.target.checked })
                      }
                      className="accent-gold-ink"
                    />
                    <span>Internal test pack (hidden from store)</span>
                  </label>
                </div>

                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeVariantRow(idx)}
                    className="inline-flex items-center gap-1 text-spice-700 hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove variant</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Collapsible Additional & Compliance Section */}
      <div className="rounded-[14px] border border-ivory-300 bg-ivory-100 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdditional((prev) => !prev)}
          aria-expanded={showAdditional}
          className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-ivory-200/60 cursor-pointer"
        >
          <div>
            <p className="font-display text-base font-semibold text-brown-900">
              Additional Product Details, Publishing & Compliance
            </p>
            <p className="text-xs text-brown-700">
              Description, ingredients, allergens, storage, shelf life, featured toggle & publication status
            </p>
          </div>
          {showAdditional ? (
            <ChevronUp className="h-5 w-5 text-brown-700" />
          ) : (
            <ChevronDown className="h-5 w-5 text-brown-700" />
          )}
        </button>

        {showAdditional && (
          <div className="border-t border-ivory-300 p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                  Description (English)
                </label>
                <textarea
                  rows={3}
                  value={descriptionEn}
                  onChange={(e) => setDescriptionEn(e.target.value)}
                  className="w-full rounded-[8px] border border-ivory-300 bg-ivory-200 p-3 text-sm text-brown-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-ink"
                  placeholder="Verified brand description..."
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                  Description (Telugu)
                </label>
                <textarea
                  rows={3}
                  value={descriptionTe}
                  onChange={(e) => setDescriptionTe(e.target.value)}
                  className="w-full rounded-[8px] border border-ivory-300 bg-ivory-200 p-3 text-sm text-brown-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-ink"
                  placeholder="ధృవీకరించిన తెలుగు వివరణ..."
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                  Ingredients (Verified Label)
                </label>
                <Input
                  value={ingredientsEn}
                  onChange={(e) => setIngredientsEn(e.target.value)}
                  placeholder="Exact verified ingredients from pack label"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                  Allergens
                </label>
                <Input
                  value={allergensEn}
                  onChange={(e) => setAllergensEn(e.target.value)}
                  placeholder="e.g. Contains sesame (Nuvvulu)"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                  Intended Culinary Use
                </label>
                <Input
                  value={intendedUse}
                  onChange={(e) => setIntendedUse(e.target.value)}
                  placeholder="e.g. Culinary spice condiment"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                  Storage Instructions
                </label>
                <Input
                  value={storageEn}
                  onChange={(e) => setStorageEn(e.target.value)}
                  placeholder="Store in cool, dry airtight container"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                  Shelf Life
                </label>
                <Input
                  value={shelfLifeEn}
                  onChange={(e) => setShelfLifeEn(e.target.value)}
                  placeholder="e.g. 6 months from packaging"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                  URL Slug (Optional)
                </label>
                <Input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="auto-generated-from-name"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                  Licence Ref / FSSAI (Optional)
                </label>
                <Input
                  value={licenceRef}
                  onChange={(e) => setLicenceRef(e.target.value)}
                  placeholder="Only if held & verified"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
                  Search Tags (Comma-separated)
                </label>
                <Input
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  placeholder="traditional, podi, kitchen"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Publication & Feature Bar */}
      <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/60 p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-5">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-brown-900 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 accent-forest-700"
              />
              <span>Feature on Homepage</span>
            </label>

            <label className="inline-flex items-center gap-2 text-sm font-medium text-brown-900 cursor-pointer">
              <input
                type="checkbox"
                checked={complianceReviewed}
                onChange={(e) => setComplianceReviewed(e.target.checked)}
                className="h-4 w-4 accent-forest-700"
              />
              <span>Compliance & Details Verified</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <label
              htmlFor="prod-status"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
            >
              Status:
            </label>
            <select
              id="prod-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "draft" | "published" | "archived")
              }
              className="h-10 rounded-[8px] border border-ivory-300 bg-ivory-100 px-3 text-sm font-medium text-brown-900"
            >
              <option value="draft">Draft (Hidden from Public Storefront)</option>
              <option value="published">Published (Live on Storefront)</option>
              <option value="archived">Archived (Hidden; Order History Intact)</option>
            </select>
          </div>
        </div>

        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving…</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>{isEditing ? "Save Changes" : "Create Product"}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
