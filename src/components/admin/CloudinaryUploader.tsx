"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { OptimizedImage } from "@/components/ui/OptimizedImage";

export interface EditableMediaItem {
  id: string;
  url: string | null;
  publicId?: string | null;
  slot: "pouch_front" | "bowl_loose" | "lifestyle" | "label_back" | "gallery";
  altEn: string;
  altTe: string | null;
}

interface CloudinaryUploaderProps {
  items: EditableMediaItem[];
  onChange: (next: EditableMediaItem[]) => void;
  cloudinaryConfigured: boolean;
  folder?: "products" | "categories";
  maxItems?: number;
  productNameHint?: string;
}

export function CloudinaryUploader({
  items,
  onChange,
  cloudinaryConfigured,
  folder = "products",
  maxItems = 8,
  productNameHint = "",
}: CloudinaryUploaderProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);

  const realImages = items.filter((item) => Boolean(item.url));

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);

    const files = Array.from(fileList).slice(
      0,
      Math.max(1, maxItems - realImages.length)
    );

    setUploading(true);
    try {
      const nextItems = [...realImages];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder", folder);

        const res = await fetch("/api/admin/media/upload", {
          method: "POST",
          body: formData,
        });

        const data = (await res.json()) as {
          asset?: {
            id: string;
            publicId: string;
            url: string;
          };
          error?: string;
        };

        if (!res.ok || !data.asset) {
          setUploadError(data.error ?? "Upload failed.");
          break;
        }

        nextItems.push({
          id: data.asset.publicId || data.asset.id || `img-${nextItems.length + 1}`,
          url: data.asset.url,
          publicId: data.asset.publicId,
          slot: nextItems.length === 0 ? "pouch_front" : "gallery",
          altEn: productNameHint || file.name.replace(/\.[^.]+$/, ""),
          altTe: null,
        });
      }

      onChange(nextItems);
    } catch {
      setUploadError("Network error uploading photo.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function makePrimary(idx: number) {
    if (idx === 0 || idx >= realImages.length) return;
    const copy = [...realImages];
    const [picked] = copy.splice(idx, 1);
    copy.unshift(picked);
    onChange(copy.map((item, i) => ({ ...item, slot: i === 0 ? "pouch_front" : "gallery" })));
  }

  function moveItem(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= realImages.length) return;
    const copy = [...realImages];
    const temp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = temp;
    onChange(copy.map((item, i) => ({ ...item, slot: i === 0 ? "pouch_front" : "gallery" })));
  }

  function removeItem(idx: number) {
    const next = realImages.filter((_, i) => i !== idx);
    onChange(next.map((item, i) => ({ ...item, slot: i === 0 ? "pouch_front" : "gallery" })));
  }

  return (
    <div className="space-y-3">
      {!cloudinaryConfigured && (
        <div className="rounded-[10px] border border-gold-500/60 bg-ivory-200 px-3.5 py-2.5 text-xs text-brown-900">
          Cloudinary is not configured in <code>.env.local</code> yet. Set{" "}
          <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code>, and{" "}
          <code>CLOUDINARY_API_SECRET</code> to upload photos from your phone or computer.
        </div>
      )}

      {uploadError && (
        <div className="rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-3.5 py-2.5 text-xs text-spice-700">
          {uploadError}
        </div>
      )}

      {/* Drag-and-drop & Mobile file picker zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (cloudinaryConfigured) {
            void handleFiles(e.dataTransfer.files);
          }
        }}
        className={`rounded-[12px] border-2 border-dashed p-5 text-center transition-colors ${
          dragging
            ? "border-forest-700 bg-forest-100/50"
            : "border-ivory-300 bg-ivory-200/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple={maxItems > 1}
          onChange={(e) => void handleFiles(e.target.files)}
          className="hidden"
        />

        <UploadCloud className="mx-auto h-7 w-7 text-forest-700 stroke-[1.5]" />
        <p className="mt-2 text-sm font-medium text-brown-900">
          Drag & drop product photos here, or browse from device
        </p>
        <p className="mt-1 text-xs text-brown-700">
          JPEG, PNG, WebP, or AVIF up to 8 MB · Automatically compressed & optimized via Cloudinary
        </p>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={uploading || !cloudinaryConfigured || realImages.length >= maxItems}
          onClick={() => fileInputRef.current?.click()}
          className="mt-3"
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Uploading…</span>
            </>
          ) : (
            <>
              <ImagePlus className="h-4 w-4" />
              <span>Select Photo{maxItems > 1 ? "s" : ""}</span>
            </>
          )}
        </Button>
      </div>

      {/* Preview Thumbnails + Primary / Reorder / Remove controls */}
      {realImages.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {realImages.map((img, idx) => (
            <div
              key={img.id}
              className="group relative overflow-hidden rounded-[10px] border border-ivory-300 bg-ivory-100"
            >
              <div className="relative aspect-[4/5] w-full bg-ivory-200">
                <OptimizedImage
                  src={img.url!}
                  alt={img.altEn || `Photo ${idx + 1}`}
                  fill
                  sizes="180px"
                  className="object-cover"
                />
              </div>

              {idx === 0 && (
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-forest-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ivory-100">
                  <Star className="h-2.5 w-2.5 fill-gold-500 text-gold-500" />
                  Primary
                </span>
              )}

              <div className="flex items-center justify-between gap-1 border-t border-ivory-300 bg-ivory-100 px-1.5 py-1">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move photo left"
                    className="inline-flex h-8 w-8 items-center justify-center rounded text-brown-700 hover:bg-ivory-200 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === realImages.length - 1}
                    aria-label="Move photo right"
                    className="inline-flex h-8 w-8 items-center justify-center rounded text-brown-700 hover:bg-ivory-200 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {idx !== 0 && (
                    <button
                      type="button"
                      onClick={() => makePrimary(idx)}
                      aria-label="Set as primary photo"
                      title="Make Primary"
                      className="inline-flex h-8 w-8 items-center justify-center rounded text-gold-ink hover:bg-ivory-200 cursor-pointer"
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  aria-label="Remove photo"
                  className="inline-flex h-8 w-8 items-center justify-center rounded text-spice-700 hover:bg-spice-600/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
