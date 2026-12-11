"use client";

import * as React from "react";
import {
  Activity,
  AlertTriangle,
  Archive,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  EyeOff,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
} from "lucide-react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AdminOrdersSection,
} from "@/components/admin/AdminOrdersSection";
import {
  AdminWhatsAppSettingsCard,
  type AdminWhatsAppConfig,
} from "@/components/admin/AdminWhatsAppSettingsCard";
import { CloudinaryUploader } from "@/components/admin/CloudinaryUploader";
import {
  type AdminCategorySummary,
  type EditableProductData,
  ProductEditorPanel,
} from "@/components/admin/ProductEditorPanel";
import { PrakritiLogo } from "@/components/brand/PrakritiLogo";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AuthenticatedAccount } from "@/lib/auth/rbac";

type AdminSectionKey =
  | "overview"
  | "products"
  | "add-product"
  | "categories"
  | "inventory"
  | "orders"
  | "customers"
  | "media"
  | "settings"
  | "logs";

interface OverviewData {
  stats: {
    totalProducts: number;
    publishedProducts: number;
    draftProducts: number;
    archivedProducts: number;
    totalCategories: number;
    visibleCategories: number;
    activeVariants: number;
    lowStockCount: number;
    outOfStockCount: number;
    customerCount: number;
    orderCount: number;
    pendingWhatsAppOrders?: number;
    confirmedOrders?: number;
    mediaCount: number;
  };
  config: {
    allowlistedCount: number;
    cloudinaryConfigured: boolean;
    whatsappEnabled?: boolean;
  };
  recentLogs: Array<{
    id: string;
    action: string;
    entity: string;
    entityId: string | null;
    at: string;
  }>;
}

interface AdminProductRow extends EditableProductData {
  id: string;
  slug: string;
  name: { en: string; te?: string | null };
  categorySlug: string;
  status: "draft" | "published" | "archived";
  featured: boolean;
  variants: Array<{
    id: string;
    label: string;
    grams: number;
    sku: string;
    pricePaise: number | null;
    stock: number | null;
    lowStockAt: number;
    isDefault: boolean;
    active: boolean;
    isDemoVariant: boolean;
  }>;
}

interface InventoryRow {
  id: string;
  productId: string;
  productSlug: string;
  productNameEn: string;
  categorySlug: string;
  productStatus: string;
  label: string;
  grams: number;
  sku: string;
  pricePaise: number | null;
  stock: number | null;
  lowStockAt: number;
  active: boolean;
  stockStatus: "unverified" | "out_of_stock" | "low_stock" | "in_stock";
}

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  emailVerified: boolean;
  authProviders: string[];
  addressCount: number;
  createdAt: string;
}

interface MediaAssetRow {
  id: string;
  publicId: string;
  url: string;
  folder: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  originalFilename: string;
  createdAt: string;
}

interface AuditLogRow {
  id: string;
  actorEmail: string;
  actorName: string;
  action: string;
  entity: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  at: string;
}

interface AdminPoliciesConfig {
  aboutEn: string | null;
  aboutTe: string | null;
  shippingEn: string | null;
  shippingTe: string | null;
  returnsEn: string | null;
  returnsTe: string | null;
  privacyEn: string | null;
  privacyTe: string | null;
  termsEn: string | null;
  termsTe: string | null;
}

interface SettingsPayload {
  announcementEnabled: boolean;
  announcementEn: string;
  announcementTe: string;
  freeShippingThresholdPaise: number | null;
  flatRatePaise: number | null;
  gstInclusive: boolean | null;
  gstRatePercent: number | null;
  fssaiNumber: string | null;
  gstin: string | null;
  registeredAddress: string | null;
  supportEmail: string | null;
  whatsappUrl: string | null;
  policies?: AdminPoliciesConfig;
  whatsappOrdering?: AdminWhatsAppConfig;
}

function formatInrRange(
  variants: Array<{ pricePaise: number | null }>
): string {
  const prices = variants
    .map((v) => v.pricePaise)
    .filter((p): p is number => typeof p === "number");
  if (prices.length === 0) return "Not set";
  const min = Math.min(...prices) / 100;
  const max = Math.max(...prices) / 100;
  return min === max ? `₹${min}` : `₹${min} – ₹${max}`;
}

function totalStockSum(variants: Array<{ stock: number | null }>): number | null {
  const nums = variants
    .map((v) => v.stock)
    .filter((s): s is number => typeof s === "number");
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0);
}

interface AdminDashboardShellProps {
  admin: AuthenticatedAccount;
  cloudinaryConfigured: boolean;
}

export function AdminDashboardShell({
  admin,
  cloudinaryConfigured,
}: AdminDashboardShellProps) {
  const router = useRouter();
  const [section, setSection] = React.useState<AdminSectionKey>("overview");
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  // Data state
  const [overview, setOverview] = React.useState<OverviewData | null>(null);
  const [products, setProducts] = React.useState<AdminProductRow[]>([]);
  const [categories, setCategories] = React.useState<AdminCategorySummary[]>([]);
  const [editingProduct, setEditingProduct] =
    React.useState<AdminProductRow | null>(null);
  const [productQuery, setProductQuery] = React.useState("");
  const [productStatusFilter, setProductStatusFilter] = React.useState("all");

  // Confirmation modal state
  const [confirmState, setConfirmState] = React.useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = React.useState(false);

  // Category editor state
  const [editingCatId, setEditingCatId] = React.useState<string | null>(null);
  const [catNameEn, setCatNameEn] = React.useState("");
  const [catNameTe, setCatNameTe] = React.useState("");
  const [catIntroEn, setCatIntroEn] = React.useState("");
  const [catIntroTe, setCatIntroTe] = React.useState("");
  const [catImage, setCatImage] = React.useState<string | null>(null);
  const [catSortOrder, setCatSortOrder] = React.useState("0");
  const [catVisible, setCatVisible] = React.useState(true);
  const [catSaving, setCatSaving] = React.useState(false);

  // Inventory state
  const [inventoryRows, setInventoryRows] = React.useState<InventoryRow[]>([]);
  const [inventoryHistory, setInventoryHistory] = React.useState<
    Array<{
      id: string;
      action: string;
      before: { sku?: string; stock?: number | null } | null;
      after: { sku?: string; stock?: number | null; reason?: string } | null;
      at: string;
    }>
  >([]);
  const [invFilter, setInvFilter] = React.useState("all");
  const [invQuery, setInvQuery] = React.useState("");
  const [invEdits, setInvEdits] = React.useState<Record<string, string>>({});

  // Customers / Media / Settings / Logs state
  const [customers, setCustomers] = React.useState<CustomerRow[]>([]);
  const [customerQuery, setCustomerQuery] = React.useState("");

  const [mediaAssets, setMediaAssets] = React.useState<MediaAssetRow[]>([]);
  const [settings, setSettings] = React.useState<SettingsPayload | null>(null);
  const [settingsSaving, setSettingsSaving] = React.useState(false);
  const [logs, setLogs] = React.useState<AuditLogRow[]>([]);

  const showToastMsg = React.useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const fetchOverview = React.useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      setOverview((await res.json()) as OverviewData);
    }
  }, []);

  const fetchCategories = React.useCallback(async () => {
    const res = await fetch("/api/admin/categories");
    if (res.ok) {
      const data = (await res.json()) as { categories: AdminCategorySummary[] };
      setCategories(data.categories ?? []);
    }
  }, []);

  const fetchProducts = React.useCallback(async () => {
    const params = new URLSearchParams();
    if (productQuery.trim()) params.set("q", productQuery.trim());
    if (productStatusFilter !== "all") params.set("status", productStatusFilter);
    const res = await fetch(`/api/admin/products?${params.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as { products: AdminProductRow[] };
      setProducts(data.products ?? []);
    }
  }, [productQuery, productStatusFilter]);

  const fetchInventory = React.useCallback(async () => {
    const params = new URLSearchParams();
    if (invFilter !== "all") params.set("filter", invFilter);
    if (invQuery.trim()) params.set("q", invQuery.trim());
    const res = await fetch(`/api/admin/inventory?${params.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as {
        items: InventoryRow[];
        history: typeof inventoryHistory;
      };
      setInventoryRows(data.items ?? []);
      setInventoryHistory(data.history ?? []);
    }
  }, [invFilter, invQuery]);

  const fetchCustomers = React.useCallback(async () => {
    const params = new URLSearchParams();
    if (customerQuery.trim()) params.set("q", customerQuery.trim());
    const res = await fetch(`/api/admin/customers?${params.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as { customers: CustomerRow[] };
      setCustomers(data.customers ?? []);
    }
  }, [customerQuery]);

  const fetchMedia = React.useCallback(async () => {
    const res = await fetch("/api/admin/media");
    if (res.ok) {
      const data = (await res.json()) as { assets: MediaAssetRow[] };
      setMediaAssets(data.assets ?? []);
    }
  }, []);

  const fetchSettings = React.useCallback(async () => {
    const res = await fetch("/api/admin/settings");
    if (res.ok) {
      const data = (await res.json()) as { settings: SettingsPayload };
      setSettings(data.settings);
    }
  }, []);

  const fetchLogs = React.useCallback(async () => {
    const res = await fetch("/api/admin/audit-logs");
    if (res.ok) {
      const data = (await res.json()) as { logs: AuditLogRow[] };
      setLogs(data.logs ?? []);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        await Promise.all([
          fetchOverview(),
          fetchCategories(),
          ...(section === "products" ? [fetchProducts()] : []),
          ...(section === "inventory" ? [fetchInventory()] : []),
          ...(section === "customers" ? [fetchCustomers()] : []),
          ...(section === "media" ? [fetchMedia()] : []),
          ...(section === "settings" ? [fetchSettings()] : []),
          ...(section === "logs" ? [fetchLogs()] : []),
        ]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [
    section,
    fetchOverview,
    fetchCategories,
    fetchProducts,
    fetchInventory,
    fetchCustomers,
    fetchMedia,
    fetchSettings,
    fetchLogs,
  ]);

  function openSection(next: AdminSectionKey) {
    if (next !== "add-product") {
      setEditingProduct(null);
    }
    setLoading(true);
    setSection(next);
    setMobileNavOpen(false);
  }

  function startEditCategory(cat: AdminCategorySummary) {
    setEditingCatId(cat.id);
    setCatNameEn(cat.name.en);
    setCatNameTe(cat.name.te ?? "");
    setCatIntroEn(cat.intro.en);
    setCatIntroTe(cat.intro.te ?? "");
    setCatImage(cat.image ?? null);
    setCatSortOrder(String(cat.sortOrder));
    setCatVisible(cat.visible);
  }

  function resetCategoryForm() {
    setEditingCatId(null);
    setCatNameEn("");
    setCatNameTe("");
    setCatIntroEn("");
    setCatIntroTe("");
    setCatImage(null);
    setCatSortOrder(String(categories.length + 1));
    setCatVisible(true);
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setCatSaving(true);
    try {
      const res = await fetch(
        editingCatId
          ? `/api/admin/categories/${editingCatId}`
          : "/api/admin/categories",
        {
          method: editingCatId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nameEn: catNameEn.trim(),
            nameTe: catNameTe.trim() || null,
            introEn: catIntroEn.trim(),
            introTe: catIntroTe.trim() || null,
            image: catImage,
            sortOrder: Number.parseInt(catSortOrder || "0", 10) || 0,
            visible: catVisible,
          }),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToastMsg(data.error ?? "Unable to save category.");
        return;
      }
      resetCategoryForm();
      await Promise.all([fetchCategories(), fetchOverview()]);
      showToastMsg(editingCatId ? "Category updated." : "Category created.");
    } finally {
      setCatSaving(false);
    }
  }

  async function handleQuickToggleCategoryVisibility(cat: AdminCategorySummary) {
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nameEn: cat.name.en,
        nameTe: cat.name.te ?? null,
        introEn: cat.intro.en,
        introTe: cat.intro.te ?? null,
        image: cat.image ?? null,
        sortOrder: cat.sortOrder,
        visible: !cat.visible,
      }),
    });
    if (res.ok) {
      await fetchCategories();
      showToastMsg(
        !cat.visible
          ? `"${cat.name.en}" shown on storefront.`
          : `"${cat.name.en}" hidden from storefront.`
      );
    }
  }

  async function handleUpdateStock(row: InventoryRow) {
    const raw = invEdits[row.id];
    const parsed = Number.parseInt(raw ?? String(row.stock ?? 0), 10);
    if (!Number.isFinite(parsed) || parsed < 0) {
      showToastMsg("Stock quantity cannot be negative.");
      return;
    }

    const res = await fetch("/api/admin/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variantId: row.id,
        stock: parsed,
        reason: "Admin inventory adjustment",
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToastMsg(data.error ?? "Unable to adjust stock.");
      return;
    }
    showToastMsg(`Updated ${row.sku} stock to ${parsed}.`);
    await Promise.all([fetchInventory(), fetchOverview()]);
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSettingsSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = (await res.json()) as { error?: string };
      if (res.ok) {
        await fetchOverview();
        showToastMsg("Store settings & WhatsApp ordering saved.");
      } else {
        showToastMsg(data.error ?? "Unable to save settings.");
      }
    } finally {
      setSettingsSaving(false);
    }
  }

  async function handleLogout() {
    await signOut({ redirect: false });
    router.push("/admin/login");
    router.refresh();
  }

  const navItems: Array<{
    key: AdminSectionKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: "overview", label: "Dashboard overview", icon: LayoutDashboard },
    { key: "products", label: "Products", icon: ShoppingBag },
    { key: "add-product", label: "Add product", icon: Plus },
    { key: "categories", label: "Categories", icon: FolderTree },
    { key: "inventory", label: "Inventory", icon: Boxes },
    { key: "orders", label: "Orders", icon: Package },
    { key: "customers", label: "Customers", icon: Users },
    { key: "media", label: "Media library", icon: ImageIcon },
    { key: "settings", label: "Store settings", icon: Settings },
    { key: "logs", label: "Activity logs", icon: Activity },
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-forest-800 text-ivory-100">
      <div className="border-b border-ivory-100/15 px-5 py-5 space-y-2">
        <PrakritiLogo tone="ivoryOnForest" compact />
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-500">
          Admin Control Room
        </p>
      </div>

      <nav
        aria-label="Admin sidebar navigation"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.key && !(item.key === "add-product" && editingProduct);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => openSection(item.key)}
              className={`flex w-full min-h-[44px] items-center gap-3 rounded-[10px] px-3.5 text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-ivory-100 text-forest-800 font-semibold"
                  : "text-ivory-100/85 hover:bg-forest-700 hover:text-ivory-100"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0 stroke-[1.75]" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-ivory-100/15 p-4 space-y-3">
        <div className="rounded-[10px] bg-forest-700/60 px-3 py-2.5 text-xs">
          <p className="font-semibold truncate text-ivory-100">
            {admin.name || "Administrator"}
          </p>
          <p className="truncate text-ivory-200/80">{admin.email}</p>
        </div>

        <div className="flex flex-col gap-2">
          <Link
            href="/en"
            className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] border border-ivory-100/25 px-3 text-xs font-semibold text-ivory-100 hover:bg-forest-700"
          >
            View Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-spice-600 px-3 text-xs font-semibold text-ivory-100 hover:bg-spice-700 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory-100 flex flex-col lg:flex-row">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile & Tablet Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-ivory-300 bg-forest-800 px-4 py-3 text-ivory-100">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open admin menu"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-forest-700 cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="font-display text-base font-semibold">
          Prakriti Phala Admin
        </span>
        <button
          type="button"
          onClick={handleLogout}
          aria-label="Logout"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-forest-700 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </header>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[85vw] h-full shadow-lift">
            {renderSidebarContent()}
          </div>
          <button
            type="button"
            aria-label="Close admin menu"
            onClick={() => setMobileNavOpen(false)}
            className="flex-1 bg-brown-900/60"
          />
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
        {loading && !overview && (
          <div className="flex items-center gap-2 text-sm text-brown-700">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading admin workspace…</span>
          </div>
        )}

        {/* 1. DASHBOARD OVERVIEW */}
        {section === "overview" && overview && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ivory-300 pb-4">
              <div>
                <h1 className="font-display text-3xl font-medium text-brown-900">
                  Dashboard Overview
                </h1>
                <p className="text-sm text-brown-700">
                  Live MongoDB Atlas metrics — no synthetic numbers or mock revenue.
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => openSection("add-product")}
              >
                <Plus className="h-4 w-4" />
                <span>Add Product</span>
              </Button>
            </div>

            {/* Real Database Stats Cards */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
              {[
                {
                  label: "Total Products",
                  value: overview.stats.totalProducts,
                  sub: `${overview.stats.publishedProducts} published · ${overview.stats.draftProducts} draft`,
                },
                {
                  label: "Visible Categories",
                  value: overview.stats.visibleCategories,
                  sub: `${overview.stats.totalCategories} total categories`,
                },
                {
                  label: "Stock Alerts",
                  value:
                    overview.stats.lowStockCount +
                    overview.stats.outOfStockCount,
                  sub: `${overview.stats.lowStockCount} low · ${overview.stats.outOfStockCount} out of stock`,
                },
                {
                  label: "WhatsApp Orders",
                  value: overview.stats.orderCount,
                  sub: `${overview.stats.pendingWhatsAppOrders ?? 0} pending · ${overview.stats.confirmedOrders ?? 0} confirmed · ${overview.stats.customerCount} customers`,
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-[14px] border border-ivory-300 bg-ivory-100 p-4 sm:p-5 space-y-1"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-forest-700">
                    {card.label}
                  </p>
                  <p className="font-display text-3xl font-semibold text-brown-900">
                    {card.value}
                  </p>
                  <p className="text-xs text-brown-700">{card.sub}</p>
                </div>
              ))}
            </div>

            {/* Security & Integration Checklist */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/55 p-5 space-y-3">
                <div className="flex items-center gap-2 font-display text-base font-semibold text-brown-900">
                  <ShieldCheck className="h-5 w-5 text-forest-700" />
                  <span>Security & Media Status</span>
                </div>
                <ul className="space-y-1.5 text-sm text-brown-700">
                  <li>
                    Approved Admin Allowlist:{" "}
                    <strong>{overview.config.allowlistedCount} / 2</strong>{" "}
                    email(s) active
                  </li>
                  <li>
                    Cloudinary Media Uploads:{" "}
                    <strong>
                      {overview.config.cloudinaryConfigured
                        ? "Configured & Active"
                        : "Pending Cloudinary credentials"}
                    </strong>
                  </li>
                  <li>
                    WhatsApp Ordering:{" "}
                    <strong>
                      {overview.config.whatsappEnabled
                        ? "Configured & Active"
                        : "Configure number in Store Settings"}
                    </strong>
                  </li>
                  <li>
                    MFA Reminder: Ensure Multi-Factor Authentication is enabled
                    on both approved admin accounts.
                  </li>
                </ul>
              </div>

              <div className="rounded-[14px] border border-ivory-300 bg-ivory-100 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-brown-900">
                    Recent Activity Logs
                  </h2>
                  <button
                    type="button"
                    onClick={() => openSection("logs")}
                    className="text-xs font-semibold text-forest-700 hover:underline cursor-pointer"
                  >
                    View all
                  </button>
                </div>
                {overview.recentLogs.length === 0 ? (
                  <p className="text-sm text-brown-700">
                    No admin actions recorded yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-ivory-300 text-xs">
                    {overview.recentLogs.map((log) => (
                      <li
                        key={log.id}
                        className="flex items-center justify-between py-2"
                      >
                        <span className="font-medium text-brown-900">
                          {log.action} ({log.entity})
                        </span>
                        <span className="text-brown-700">
                          {new Date(log.at).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        )}

        {/* 2. PRODUCTS TABLE */}
        {section === "products" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ivory-300 pb-4">
              <div>
                <h1 className="font-display text-3xl font-medium text-brown-900">
                  Products ({products.length})
                </h1>
                <p className="text-sm text-brown-700">
                  Changes sync automatically to Homepage, Shop, Category, Search, and Product Detail pages.
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => openSection("add-product")}
              >
                <Plus className="h-4 w-4" />
                <span>Add Product</span>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brown-700" />
                <Input
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Search by product name, Telugu name, slug..."
                  className="pl-9"
                />
              </div>
              <select
                value={productStatusFilter}
                onChange={(e) => setProductStatusFilter(e.target.value)}
                className="h-12 rounded-[8px] border border-ivory-300 bg-ivory-200 px-3 text-sm text-brown-900"
              >
                <option value="all">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="overflow-x-auto rounded-[14px] border border-ivory-300 bg-ivory-100">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ivory-300 bg-ivory-200/70 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Variants</th>
                    <th className="px-4 py-3">Price (INR)</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-300">
                  {products.map((prod) => {
                    const thumb = prod.media?.find((m) => Boolean(m.url))?.url;
                    const stockTotal = totalStockSum(prod.variants);
                    return (
                      <tr key={prod.id} className="hover:bg-ivory-200/40">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="relative flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-ivory-300 bg-ivory-200 text-[10px] text-gold-ink">
                              {thumb ? (
                                <OptimizedImage
                                  src={thumb}
                                  alt={prod.name.en}
                                  fill
                                  sizes="48px"
                                  className="object-cover"
                                />
                              ) : (
                                "None"
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-brown-900 truncate">
                                {prod.name.en}
                              </p>
                              <p className="text-xs text-brown-700 truncate">
                                {prod.name.te ?? "—"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 capitalize">
                          {prod.categorySlug}
                        </td>
                        <td className="px-4 py-3">
                          {prod.variants.length} pack(s)
                        </td>
                        <td className="px-4 py-3">
                          {formatInrRange(prod.variants)}
                        </td>
                        <td className="px-4 py-3">
                          {stockTotal === null ? "Unset" : stockTotal}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              prod.status === "published"
                                ? "forest"
                                : prod.status === "archived"
                                  ? "outOfStock"
                                  : "placeholder"
                            }
                          >
                            {prod.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditingProduct(prod);
                              setSection("add-product");
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </Button>

                          {prod.status !== "archived" && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setConfirmState({
                                  title: `Archive "${prod.name.en}"?`,
                                  description:
                                    "Archiving removes this product from the live storefront while preserving all historical order snapshots cleanly.",
                                  confirmLabel: "Archive Product",
                                  onConfirm: async () => {
                                    const res = await fetch(
                                      `/api/admin/products/${prod.id}`,
                                      { method: "DELETE" }
                                    );
                                    if (res.ok) {
                                      showToastMsg(
                                        `"${prod.name.en}" archived safely.`
                                      );
                                      await Promise.all([
                                        fetchProducts(),
                                        fetchOverview(),
                                      ]);
                                    }
                                  },
                                })
                              }
                              className="text-spice-700"
                            >
                              <Archive className="h-3.5 w-3.5" />
                              <span>Archive</span>
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {products.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-sm text-brown-700"
                      >
                        No products match the current search or filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 3. ADD / EDIT PRODUCT */}
        {section === "add-product" && (
          <ProductEditorPanel
            key={editingProduct?.id ?? "new-product"}
            categories={categories}
            initialProduct={editingProduct}
            cloudinaryConfigured={cloudinaryConfigured}
            onSaved={async (msg) => {
              showToastMsg(msg);
              setEditingProduct(null);
              setSection("products");
              await Promise.all([fetchProducts(), fetchOverview()]);
            }}
            onCancel={() => {
              setEditingProduct(null);
              setSection("products");
            }}
          />
        )}

        {/* 4. CATEGORIES MANAGEMENT */}
        {section === "categories" && (
          <section className="space-y-6">
            <div className="border-b border-ivory-300 pb-4">
              <h1 className="font-display text-3xl font-medium text-brown-900">
                Dynamic Categories
              </h1>
              <p className="text-sm text-brown-700">
                Add new collections, rename labels, upload category photos, reorder, or toggle visibility. Changes update customer navigation and shop pages automatically.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleSaveCategory}
                className="lg:col-span-5 rounded-[14px] border border-ivory-300 bg-ivory-100 p-5 space-y-4 h-fit"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-brown-900">
                    {editingCatId ? "Edit Category" : "Add New Category"}
                  </h2>
                  {editingCatId && (
                    <button
                      type="button"
                      onClick={resetCategoryForm}
                      className="text-xs font-semibold text-spice-700 hover:underline cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                    Category Name (English) *
                  </label>
                  <Input
                    required
                    value={catNameEn}
                    onChange={(e) => setCatNameEn(e.target.value)}
                    placeholder="e.g. Vadiyalu & Crisps"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                    Telugu Name (Optional)
                  </label>
                  <Input
                    value={catNameTe}
                    onChange={(e) => setCatNameTe(e.target.value)}
                    placeholder="ఉదా. వడియాలు"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                    Intro Description (English) *
                  </label>
                  <Input
                    required
                    value={catIntroEn}
                    onChange={(e) => setCatIntroEn(e.target.value)}
                    placeholder="Short category introduction..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                      Display Order
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={catSortOrder}
                      onChange={(e) => setCatSortOrder(e.target.value)}
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-sm text-brown-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={catVisible}
                        onChange={(e) => setCatVisible(e.target.checked)}
                        className="h-4 w-4 accent-forest-700"
                      />
                      <span>Visible on Storefront</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
                    Category Image (Optional)
                  </p>
                  <CloudinaryUploader
                    items={
                      catImage
                        ? [
                            {
                              id: "cat-img",
                              url: catImage,
                              slot: "gallery",
                              altEn: catNameEn || "Category image",
                              altTe: null,
                            },
                          ]
                        : []
                    }
                    onChange={(next) => setCatImage(next[0]?.url ?? null)}
                    cloudinaryConfigured={cloudinaryConfigured}
                    folder="categories"
                    maxItems={1}
                    productNameHint={catNameEn}
                  />
                </div>

                <Button
                  type="submit"
                  variant="forest"
                  disabled={catSaving}
                  className="w-full"
                >
                  {catSaving
                    ? "Saving..."
                    : editingCatId
                      ? "Update Category"
                      : "Create Category"}
                </Button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                {categories.map((cat) => (
                  <article
                    key={cat.id}
                    className="rounded-[14px] border border-ivory-300 bg-ivory-100 p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[8px] border border-ivory-300 bg-ivory-200 flex items-center justify-center text-[10px] text-brown-700">
                        {cat.image ? (
                          <OptimizedImage
                            src={cat.image}
                            alt={cat.name.en}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : (
                          `#${cat.sortOrder}`
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-lg font-semibold text-brown-900">
                            {cat.name.en}
                          </h3>
                          <Badge variant={cat.visible ? "forest" : "outOfStock"}>
                            {cat.visible ? "Visible" : "Hidden"}
                          </Badge>
                        </div>
                        <p className="text-xs text-brown-700">
                          slug: <code>{cat.slug}</code> · Order: {cat.sortOrder} ·{" "}
                          {cat.productCount} product(s)
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleQuickToggleCategoryVisibility(cat)}
                      >
                        {cat.visible ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            <span>Hide</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            <span>Show</span>
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => startEditCategory(cat)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setConfirmState({
                            title: `Delete "${cat.name.en}" category?`,
                            description:
                              "Categories with assigned products cannot be deleted directly. Empty categories will be removed permanently.",
                            confirmLabel: "Delete Category",
                            onConfirm: async () => {
                              const res = await fetch(
                                `/api/admin/categories/${cat.id}`,
                                { method: "DELETE" }
                              );
                              const d = (await res.json()) as { error?: string };
                              if (!res.ok) {
                                showToastMsg(d.error ?? "Cannot delete category.");
                                return;
                              }
                              await fetchCategories();
                              showToastMsg("Category deleted.");
                            },
                          })
                        }
                        className="text-spice-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 5. INVENTORY MANAGEMENT */}
        {section === "inventory" && (
          <section className="space-y-6">
            <div className="border-b border-ivory-300 pb-4">
              <h1 className="font-display text-3xl font-medium text-brown-900">
                Inventory & Stock Control
              </h1>
              <p className="text-sm text-brown-700">
                Adjust stock per weight variant. Negative quantities are blocked and every adjustment is recorded in the audit trail.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Input
                value={invQuery}
                onChange={(e) => setInvQuery(e.target.value)}
                placeholder="Search SKU, product name, pack size..."
                className="max-w-sm"
              />
              {(
                [
                  { id: "all", label: "All SKUs" },
                  { id: "low_stock", label: "Low Stock" },
                  { id: "out_of_stock", label: "Out of Stock" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setInvFilter(f.id)}
                  className={`min-h-[40px] rounded-full px-4 text-xs font-semibold cursor-pointer ${
                    invFilter === f.id
                      ? "bg-forest-700 text-ivory-100"
                      : "border border-ivory-300 bg-ivory-200 text-brown-900"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto rounded-[14px] border border-ivory-300 bg-ivory-100">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ivory-300 bg-ivory-200/70 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                  <tr>
                    <th className="px-4 py-3">SKU & Product</th>
                    <th className="px-4 py-3">Pack Weight</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Available Stock</th>
                    <th className="px-4 py-3 text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-300">
                  {inventoryRows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-brown-900">
                          {row.productNameEn}
                        </p>
                        <p className="text-xs text-brown-700">
                          SKU: <code>{row.sku}</code>
                        </p>
                      </td>
                      <td className="px-4 py-3">{row.label}</td>
                      <td className="px-4 py-3">
                        {row.stockStatus === "out_of_stock" && (
                          <Badge variant="outOfStock">Out of Stock</Badge>
                        )}
                        {row.stockStatus === "low_stock" && (
                          <Badge variant="lowStock">Low Stock</Badge>
                        )}
                        {row.stockStatus === "in_stock" && (
                          <Badge variant="forest">In Stock</Badge>
                        )}
                        {row.stockStatus === "unverified" && (
                          <Badge variant="placeholder">Unset</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 w-40">
                        <Input
                          type="number"
                          min={0}
                          value={
                            invEdits[row.id] ??
                            (row.stock !== null ? String(row.stock) : "0")
                          }
                          onChange={(e) =>
                            setInvEdits((prev) => ({
                              ...prev,
                              [row.id]: e.target.value,
                            }))
                          }
                          className="h-10"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          variant="forest"
                          size="sm"
                          onClick={() => handleUpdateStock(row)}
                        >
                          Save Stock
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Stock Adjustment History */}
            <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/45 p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-brown-900">
                Stock Adjustment History
              </h2>
              {inventoryHistory.length === 0 ? (
                <p className="text-sm text-brown-700">
                  No stock adjustments logged yet.
                </p>
              ) : (
                <ul className="divide-y divide-ivory-300 text-xs">
                  {inventoryHistory.slice(0, 12).map((h) => (
                    <li
                      key={h.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2"
                    >
                      <span>
                        <strong>{h.after?.sku ?? h.before?.sku ?? "Variant"}</strong>:{" "}
                        {h.before?.stock ?? "null"} → {h.after?.stock ?? "null"} (
                        {h.after?.reason || h.action})
                      </span>
                      <span className="text-brown-700">
                        {new Date(h.at).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {/* 6. ORDERS MANAGEMENT */}
        {section === "orders" && (
          <AdminOrdersSection
            onOrdersMutated={fetchOverview}
            onToast={showToastMsg}
          />
        )}

        {/* 7. CUSTOMERS DIRECTORY */}
        {section === "customers" && (
          <section className="space-y-5">
            <div className="border-b border-ivory-300 pb-4">
              <h1 className="font-display text-3xl font-medium text-brown-900">
                Customers ({customers.length})
              </h1>
              <p className="text-sm text-brown-700">
                Read-only customer overview. Password hashes, reset tokens, and private credentials are never exposed.
              </p>
            </div>

            <Input
              value={customerQuery}
              onChange={(e) => setCustomerQuery(e.target.value)}
              placeholder="Search customers by name, email, or phone..."
              className="max-w-md"
            />

            <div className="overflow-x-auto rounded-[14px] border border-ivory-300 bg-ivory-100">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ivory-300 bg-ivory-200/70 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Email Status</th>
                    <th className="px-4 py-3">Addresses</th>
                    <th className="px-4 py-3">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-300">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-brown-900">{c.name}</p>
                        <p className="text-xs text-brown-700">{c.email}</p>
                      </td>
                      <td className="px-4 py-3">{c.phone ?? "—"}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={c.emailVerified ? "forest" : "placeholder"}
                        >
                          {c.emailVerified ? "Verified" : "Unverified"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">{c.addressCount} saved</td>
                      <td className="px-4 py-3 text-xs text-brown-700">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                  {customers.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-sm text-brown-700"
                      >
                        No customer accounts found yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 8. MEDIA LIBRARY */}
        {section === "media" && (
          <section className="space-y-6">
            <div className="border-b border-ivory-300 pb-4">
              <h1 className="font-display text-3xl font-medium text-brown-900">
                Cloudinary Media Library
              </h1>
              <p className="text-sm text-brown-700">
                Upload optimized images directly from phone or computer. Server-signed uploads only; API secrets stay strictly on the server.
              </p>
            </div>

            <CloudinaryUploader
              items={[]}
              onChange={() => {
                void fetchMedia();
                showToastMsg("Uploaded image to Media Library.");
              }}
              cloudinaryConfigured={cloudinaryConfigured}
              folder="products"
            />

            {mediaAssets.length === 0 ? (
              <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/50 p-10 text-center text-sm text-brown-700">
                No uploaded Cloudinary assets recorded yet.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {mediaAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="overflow-hidden rounded-[12px] border border-ivory-300 bg-ivory-100"
                  >
                    <div className="relative aspect-[4/5] bg-ivory-200">
                      <OptimizedImage
                        src={asset.url}
                        alt={asset.originalFilename || asset.publicId}
                        fill
                        sizes="(max-width: 640px) 48vw, 24vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="p-3 space-y-2 text-xs">
                      <p className="truncate font-medium text-brown-900">
                        {asset.originalFilename || asset.publicId}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(asset.url);
                            showToastMsg("Image URL copied.");
                          }}
                          className="font-semibold text-forest-700 hover:underline cursor-pointer"
                        >
                          Copy URL
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: "Delete uploaded photo?",
                              description:
                                "This removes the image from Cloudinary and the media library. Existing products referencing this URL should be updated first.",
                              confirmLabel: "Delete Asset",
                              onConfirm: async () => {
                                const res = await fetch(
                                  `/api/admin/media/${asset.id}`,
                                  { method: "DELETE" }
                                );
                                if (res.ok) {
                                  await fetchMedia();
                                  showToastMsg("Media asset deleted.");
                                }
                              },
                            })
                          }
                          className="text-spice-700 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 9. STORE SETTINGS */}
        {section === "settings" && settings && (
          <section className="space-y-6 max-w-3xl">
            <div className="border-b border-ivory-300 pb-4">
              <h1 className="font-display text-3xl font-medium text-brown-900">
                Store Settings
              </h1>
              <p className="text-sm text-brown-700">
                Configure storefront announcement banner, WhatsApp ordering, business information, and policy pages.
              </p>
            </div>

            <form
              onSubmit={handleSaveSettings}
              className="rounded-[14px] border border-ivory-300 bg-ivory-100 p-6 space-y-5"
            >
              <label className="inline-flex items-center gap-2 text-sm font-medium text-brown-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.announcementEnabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcementEnabled: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-forest-700"
                />
                <span>Show top storefront announcement bar</span>
              </label>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Announcement Text (English)
                </label>
                <Input
                  required
                  value={settings.announcementEn}
                  onChange={(e) =>
                    setSettings({ ...settings, announcementEn: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Announcement Text (Telugu)
                </label>
                <Input
                  required
                  value={settings.announcementTe}
                  onChange={(e) =>
                    setSettings({ ...settings, announcementTe: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                    Support Email (Optional)
                  </label>
                  <Input
                    value={settings.supportEmail ?? ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        supportEmail: e.target.value || null,
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                    FSSAI Lic. No. (Only if held)
                  </label>
                  <Input
                    value={settings.fssaiNumber ?? ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        fssaiNumber: e.target.value || null,
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                    GSTIN (Only if registered)
                  </label>
                  <Input
                    value={settings.gstin ?? ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        gstin: e.target.value || null,
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                    Public WhatsApp / Contact URL (Optional)
                  </label>
                  <Input
                    value={settings.whatsappUrl ?? ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        whatsappUrl: e.target.value || null,
                      })
                    }
                    placeholder="https://wa.me/..."
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Registered Business Address (Leave blank if pending launch)
                </label>
                <textarea
                  rows={2}
                  value={settings.registeredAddress ?? ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      registeredAddress: e.target.value || null,
                    })
                  }
                  className="w-full rounded-[8px] border border-ivory-300 bg-ivory-200 p-2.5 text-sm"
                />
              </div>

              {settings.policies && (
                <div className="border-t border-ivory-300 pt-5 space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-brown-900">
                      Editable Store Pages & Policies
                    </h2>
                    <p className="text-xs text-brown-700">
                      Optional custom policy text shown on About Us, Shipping, Returns & Refunds, Privacy, and Terms pages. Leave blank until finalized and approved.
                    </p>
                  </div>

                  {(
                    [
                      ["About Us", "aboutEn", "aboutTe"],
                      ["Shipping Policy", "shippingEn", "shippingTe"],
                      ["Return & Refund Policy", "returnsEn", "returnsTe"],
                      ["Privacy Policy", "privacyEn", "privacyTe"],
                      ["Terms & Conditions", "termsEn", "termsTe"],
                    ] as const
                  ).map(([label, enKey, teKey]) => (
                    <div key={enKey} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                          {label} (English)
                        </label>
                        <textarea
                          rows={3}
                          value={settings.policies?.[enKey] ?? ""}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              policies: {
                                ...settings.policies!,
                                [enKey]: e.target.value || null,
                              },
                            })
                          }
                          className="w-full rounded-[8px] border border-ivory-300 bg-ivory-200 p-2.5 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                          {label} (Telugu)
                        </label>
                        <textarea
                          rows={3}
                          value={settings.policies?.[teKey] ?? ""}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              policies: {
                                ...settings.policies!,
                                [teKey]: e.target.value || null,
                              },
                            })
                          }
                          className="w-full rounded-[8px] border border-ivory-300 bg-ivory-200 p-2.5 text-sm"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Button type="submit" variant="forest" disabled={settingsSaving}>
                {settingsSaving ? "Saving..." : "Save Store Settings"}
              </Button>
            </form>

            {settings.whatsappOrdering && (
              <form onSubmit={handleSaveSettings} className="space-y-4">
                <AdminWhatsAppSettingsCard
                  value={settings.whatsappOrdering}
                  onChange={(nextWa) =>
                    setSettings({ ...settings, whatsappOrdering: nextWa })
                  }
                />
                <Button type="submit" variant="primary" disabled={settingsSaving}>
                  {settingsSaving ? "Saving..." : "Save WhatsApp Configuration"}
                </Button>
              </form>
            )}
          </section>
        )}

        {/* 10. ACTIVITY LOGS */}
        {section === "logs" && (
          <section className="space-y-5">
            <div className="border-b border-ivory-300 pb-4">
              <h1 className="font-display text-3xl font-medium text-brown-900">
                Admin Activity & Audit Logs
              </h1>
              <p className="text-sm text-brown-700">
                Immutable trail tracking which administrator modified products, prices, stock, categories, or settings with before/after values.
              </p>
            </div>

            <div className="space-y-3">
              {logs.map((log) => (
                <article
                  key={log.id}
                  className="rounded-[12px] border border-ivory-300 bg-ivory-100 p-4 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ClipboardList className="h-4 w-4 text-forest-700" />
                      <span className="font-semibold text-sm text-brown-900">
                        {log.action}
                      </span>
                      <Badge variant="placeholder">{log.entity}</Badge>
                    </div>
                    <span className="text-brown-700">
                      {log.actorEmail} · {new Date(log.at).toLocaleString()}
                    </span>
                  </div>

                  {Boolean(log.before || log.after) && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
                      <pre className="overflow-x-auto rounded bg-ivory-200 p-2.5 text-[11px] text-brown-900">
                        Before: {JSON.stringify(log.before, null, 2)}
                      </pre>
                      <pre className="overflow-x-auto rounded bg-forest-100/60 p-2.5 text-[11px] text-forest-800">
                        After: {JSON.stringify(log.after, null, 2)}
                      </pre>
                    </div>
                  )}
                </article>
              ))}
              {logs.length === 0 && (
                <p className="text-sm text-brown-700">
                  No activity logs recorded yet.
                </p>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Confirmation Dialog */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-brown-900/70 p-4"
        >
          <div className="w-full max-w-md rounded-[16px] border border-ivory-300 bg-ivory-100 p-6 space-y-4 shadow-lift">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-spice-600" />
              <div className="space-y-1.5">
                <h2 className="font-display text-lg font-semibold text-brown-900">
                  {confirmState.title}
                </h2>
                <p className="text-sm text-brown-700">
                  {confirmState.description}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={confirmBusy}
                onClick={() => setConfirmState(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmState.onConfirm();
                    setConfirmState(null);
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
              >
                {confirmBusy ? "Processing..." : confirmState.confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Live Feedback Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full border border-gold-500/40 bg-brown-900 px-5 py-3 text-sm font-medium text-ivory-100 shadow-lift"
        >
          <CheckCircle2 className="h-4 w-4 text-gold-500" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
