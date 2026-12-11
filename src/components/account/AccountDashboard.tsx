"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Heart,
  Loader2,
  LogOut,
  MailCheck,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { WhatsAppGlyph } from "@/components/commerce/WhatsAppOrderButton";
import { PriceDisplay } from "@/components/product/PriceDisplay";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import type { AuthenticatedAccount } from "@/lib/auth/rbac";
import { Link } from "@/lib/i18n/navigation";
import { formatRupeesFromPaise } from "@/lib/whatsapp/order-message";

interface CustomerOrderItem {
  id: string;
  number: string;
  orderSource: string;
  status: string;
  deliveryLocation?: {
    pincode: string;
    district: string;
    state: string;
  } | null;
  amounts: {
    subtotalPaise: number;
    shippingPaise: number;
    deliveryConfirmed: boolean;
    totalPaise: number;
  };
  lines: Array<{
    nameSnapshot: { en: string; te?: string | null };
    imageUrl: string | null;
    variantLabel: string;
    quantity: number;
    pricePaise: number;
    subtotalPaise: number;
  }>;
  shipment: { courier: string | null; trackingNo: string | null };
  whatsappUrl: string | null;
  createdAt: string;
}

const CUSTOMER_STATUS_LABELS: Record<string, string> = {
  pending_whatsapp: "Pending WhatsApp Confirmation",
  confirmed: "Confirmed",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  expired: "Expired",
};

type SavedAddress = AuthenticatedAccount["addresses"][number];

interface AddressFormState {
  id: string | null;
  label: string;
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

function emptyAddressForm(defaultName = "", defaultPhone = ""): AddressFormState {
  return {
    id: null,
    label: "Home",
    name: defaultName,
    phone: defaultPhone,
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
    isDefault: false,
  };
}

interface AccountDashboardProps {
  initialAccount: AuthenticatedAccount;
  emailConfigured: boolean;
}

export function AccountDashboard({
  initialAccount,
  emailConfigured,
}: AccountDashboardProps) {
  const locale = useLocale() as "en" | "te";
  const router = useRouter();
  const t = useTranslations("account");
  const {
    cartCount,
    wishlistCount,
    demoSubtotalPaise,
    setCartOpen,
    setWishlistOpen,
    logoutAccount,
    showToast,
  } = useStorePreview();

  const [account, setAccount] = React.useState<AuthenticatedAccount>(initialAccount);
  const [activeTab, setActiveTab] = React.useState<"overview" | "addresses" | "orders">(
    "overview"
  );

  // Profile form state
  const [profileName, setProfileName] = React.useState(initialAccount.name);
  const [profilePhone, setProfilePhone] = React.useState(initialAccount.phone ?? "");
  const [profileSaving, setProfileSaving] = React.useState(false);
  const [profileMsg, setProfileMsg] = React.useState<string | null>(null);
  const [profileErr, setProfileErr] = React.useState<string | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");
  const [passwordSaving, setPasswordSaving] = React.useState(false);
  const [passwordMsg, setPasswordMsg] = React.useState<string | null>(null);
  const [passwordErr, setPasswordErr] = React.useState<string | null>(null);

  // Resend verification state
  const [resendingVerify, setResendingVerify] = React.useState(false);
  const [verifyMsg, setVerifyMsg] = React.useState<string | null>(null);

  // Address CRUD state
  const [addresses, setAddresses] = React.useState<SavedAddress[]>(
    initialAccount.addresses
  );
  const [showAddressForm, setShowAddressForm] = React.useState(false);
  const [addressForm, setAddressForm] = React.useState<AddressFormState>(() =>
    emptyAddressForm(initialAccount.name, initialAccount.phone ?? "")
  );
  const [addressSaving, setAddressSaving] = React.useState(false);
  const [addressErr, setAddressErr] = React.useState<string | null>(null);

  const [signingOut, setSigningOut] = React.useState(false);
  const [customerOrders, setCustomerOrders] = React.useState<CustomerOrderItem[]>([]);
  const [ordersLoaded, setOrdersLoaded] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/account/orders")
      .then((res) => (res.ok ? res.json() : { orders: [] }))
      .then((data: { orders?: CustomerOrderItem[] }) => {
        if (!active) return;
        setCustomerOrders(data.orders ?? []);
        setOrdersLoaded(true);
      })
      .catch(() => {
        if (active) setOrdersLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const memberSinceText = React.useMemo(() => {
    if (!account.createdAt) return "—";
    try {
      return new Intl.DateTimeFormat(locale === "te" ? "te-IN" : "en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(new Date(account.createdAt));
    } catch {
      return account.createdAt.slice(0, 10);
    }
  }, [account.createdAt, locale]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setProfileSaving(true);

    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileName.trim(),
          phone: profilePhone.trim(),
        }),
      });
      const data = (await res.json()) as {
        user?: AuthenticatedAccount;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setProfileErr(data.error ?? "Unable to save profile.");
        return;
      }
      setAccount(data.user);
      setProfileMsg(t("profileSaved"));
      showToast(t("profileSaved"));
      router.refresh();
    } catch {
      setProfileErr("Network error while saving profile.");
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    setPasswordErr(null);

    if (newPassword !== confirmNewPassword) {
      setPasswordErr("New passwords do not match.");
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: account.hasPassword ? currentPassword : "",
          newPassword,
        }),
      });
      const data = (await res.json()) as { updated?: boolean; error?: string };
      if (!res.ok || !data.updated) {
        setPasswordErr(data.error ?? "Unable to update password.");
        return;
      }
      setAccount((prev) => ({ ...prev, hasPassword: true }));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordMsg(t("passwordUpdated"));
      showToast(t("passwordUpdated"));
    } catch {
      setPasswordErr("Network error while updating password.");
    } finally {
      setPasswordSaving(false);
    }
  }

  async function handleResendVerification() {
    setVerifyMsg(null);
    setResendingVerify(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      const data = (await res.json()) as {
        sent?: boolean;
        alreadyVerified?: boolean;
        error?: string;
      };
      if (data.alreadyVerified) {
        setAccount((prev) => ({ ...prev, emailVerified: new Date() }));
        return;
      }
      if (!res.ok) {
        setVerifyMsg(
          data.error ??
            "Transactional email is not configured in .env.local yet."
        );
        return;
      }
      setVerifyMsg("Verification email sent. Please check your inbox.");
    } catch {
      setVerifyMsg("Unable to send verification email right now.");
    } finally {
      setResendingVerify(false);
    }
  }

  function startAddAddress() {
    setAddressErr(null);
    setAddressForm(emptyAddressForm(account.name, account.phone ?? ""));
    setShowAddressForm(true);
  }

  function startEditAddress(addr: SavedAddress) {
    setAddressErr(null);
    setAddressForm({ ...addr });
    setShowAddressForm(true);
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    setAddressErr(null);
    setAddressSaving(true);

    const payload = {
      label: addressForm.label.trim() || "Home",
      name: addressForm.name.trim(),
      phone: addressForm.phone.trim(),
      line1: addressForm.line1.trim(),
      line2: addressForm.line2.trim(),
      city: addressForm.city.trim(),
      state: addressForm.state.trim(),
      pincode: addressForm.pincode.trim(),
      isDefault: addressForm.isDefault,
    };

    try {
      const isEdit = Boolean(addressForm.id);
      const res = await fetch(
        isEdit
          ? `/api/account/addresses/${addressForm.id}`
          : "/api/account/addresses",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as {
        addresses?: SavedAddress[];
        error?: string;
      };
      if (!res.ok || !data.addresses) {
        setAddressErr(data.error ?? "Unable to save address.");
        return;
      }
      setAddresses(data.addresses);
      setShowAddressForm(false);
      showToast("Delivery address saved.");
    } catch {
      setAddressErr("Network error while saving address.");
    } finally {
      setAddressSaving(false);
    }
  }

  async function handleSetDefaultAddress(addressId: string) {
    try {
      const res = await fetch(`/api/account/addresses/${addressId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDefault: true }),
      });
      const data = (await res.json()) as {
        addresses?: SavedAddress[];
        error?: string;
      };
      if (res.ok && data.addresses) {
        setAddresses(data.addresses);
        showToast("Default delivery address updated.");
      }
    } catch {
      showToast("Unable to update default address.");
    }
  }

  async function handleDeleteAddress(addressId: string) {
    try {
      const res = await fetch(`/api/account/addresses/${addressId}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as {
        addresses?: SavedAddress[];
        error?: string;
      };
      if (res.ok && data.addresses) {
        setAddresses(data.addresses);
        showToast("Address removed.");
      }
    } catch {
      showToast("Unable to delete address.");
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    await logoutAccount();
    router.push(`/${locale}`);
    router.refresh();
  }

  return (
    <div className="bg-ivory-100 py-10 sm:py-14">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 xl:px-12 space-y-8">
        {/* Account Header Banner */}
        <header className="rounded-[18px] bg-forest-800 px-6 py-7 sm:px-8 text-ivory-100 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between shadow-lift">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-500">
              {t("eyebrow")}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-medium text-ivory-100">
              {account.name || t("title")}
            </h1>
            <div className="flex flex-wrap items-center gap-2.5 text-sm text-ivory-200/85">
              <span>{account.email}</span>
              <span>·</span>
              <span>
                {t("memberSince")} {memberSinceText}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge variant="placeholderDark" className="border-gold-500/70">
                <UserCheck className="h-3.5 w-3.5" />
                {account.role}
              </Badge>
              {account.emailVerified ? (
                <Badge variant="forest">
                  <MailCheck className="h-3.5 w-3.5" />
                  {t("verifiedBadge")}
                </Badge>
              ) : (
                <Badge variant="placeholderDark">{t("unverifiedBadge")}</Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!account.emailVerified && emailConfigured && (
              <Button
                type="button"
                variant="secondaryLight"
                size="sm"
                disabled={resendingVerify}
                onClick={handleResendVerification}
              >
                {resendingVerify ? t("resending") : t("resendVerification")}
              </Button>
            )}
            <Button
              type="button"
              variant="primary"
              disabled={signingOut}
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4 stroke-[1.75]" />
              <span>{signingOut ? t("signingOut") : t("logout")}</span>
            </Button>
          </div>
        </header>

        {verifyMsg && (
          <div className="rounded-[12px] border border-gold-500/60 bg-ivory-200 px-4 py-3 text-sm text-brown-900">
            {verifyMsg}
          </div>
        )}

        {/* Quick Persistent Shopping Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/65 p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-forest-100 text-forest-700">
                <Heart className="h-5 w-5 stroke-[1.75]" />
              </div>
              <div>
                <p className="font-display text-base font-semibold text-brown-900">
                  {t("wishlistSummary")}
                </p>
                <p className="text-sm text-brown-700">
                  {t("itemsCount", { count: wishlistCount })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setWishlistOpen(true)}
              >
                {t("openWishlist")}
              </Button>
            </div>
          </div>

          <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/65 p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-spice-600/15 text-spice-700">
                <ShoppingBag className="h-5 w-5 stroke-[1.75]" />
              </div>
              <div>
                <p className="font-display text-base font-semibold text-brown-900">
                  {t("cartSummary")}
                </p>
                <div className="flex items-center gap-2 text-sm text-brown-700">
                  <span>{t("itemsCount", { count: cartCount })}</span>
                  {cartCount > 0 && (
                    <>
                      <span>·</span>
                      <PriceDisplay amountPaise={demoSubtotalPaise} size="sm" />
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setCartOpen(true)}
              >
                {t("openCart")}
              </Button>
            </div>
          </div>
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Account sections"
          className="flex flex-wrap gap-2 border-b border-ivory-300 pb-4"
        >
          {(["overview", "addresses", "orders"] as const).map((tabKey) => {
            const label =
              tabKey === "overview"
                ? t("overviewTab")
                : tabKey === "addresses"
                ? `${t("addressesTab")} (${addresses.length})`
                : t("ordersTab");
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tabKey)}
                className={`min-h-[44px] rounded-full px-5 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-forest-700 text-ivory-100"
                    : "border border-ivory-300 bg-ivory-200/70 text-brown-900 hover:bg-ivory-200"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Overview Tab: Profile & Password */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Personal Details */}
            <section className="rounded-[16px] border border-ivory-300 bg-ivory-100 p-6 space-y-5">
              <h2 className="font-display text-xl font-semibold text-brown-900">
                {t("profileHeading")}
              </h2>

              {profileErr && (
                <div className="flex items-start gap-2 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-3.5 py-2.5 text-sm text-spice-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{profileErr}</span>
                </div>
              )}

              {profileMsg && (
                <div className="flex items-start gap-2 rounded-[10px] border border-forest-700/30 bg-forest-100/70 px-3.5 py-2.5 text-sm text-forest-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                  <span>{profileMsg}</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="account-email"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                  >
                    Email
                  </label>
                  <Input
                    id="account-email"
                    type="email"
                    value={account.email}
                    disabled
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="account-name"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                  >
                    Full Name
                  </label>
                  <Input
                    id="account-name"
                    required
                    minLength={2}
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    disabled={profileSaving}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="account-phone"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                  >
                    Mobile Number
                  </label>
                  <Input
                    id="account-phone"
                    type="tel"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    placeholder="10-digit Indian mobile number"
                    disabled={profileSaving}
                  />
                </div>

                <Button type="submit" variant="forest" disabled={profileSaving}>
                  {profileSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{t("saving")}</span>
                    </>
                  ) : (
                    t("saveProfile")
                  )}
                </Button>
              </form>
            </section>

            {/* Change / Set Password */}
            <section className="rounded-[16px] border border-ivory-300 bg-ivory-100 p-6 space-y-5">
              <h2 className="font-display text-xl font-semibold text-brown-900">
                {account.hasPassword
                  ? t("passwordHeading")
                  : t("setPasswordHeading")}
              </h2>

              {!account.hasPassword && (
                <p className="rounded-[10px] border border-ivory-300 bg-ivory-200/70 px-3.5 py-2.5 text-xs text-brown-700">
                  {t("oauthOnlyNote")}
                </p>
              )}

              {passwordErr && (
                <div className="flex items-start gap-2 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-3.5 py-2.5 text-sm text-spice-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{passwordErr}</span>
                </div>
              )}

              {passwordMsg && (
                <div className="flex items-start gap-2 rounded-[10px] border border-forest-700/30 bg-forest-100/70 px-3.5 py-2.5 text-sm text-forest-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                  <span>{passwordMsg}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-4">
                {account.hasPassword && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="current-password"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                    >
                      {t("currentPasswordLabel")}
                    </label>
                    <PasswordInput
                      id="current-password"
                      autoComplete="current-password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      disabled={passwordSaving}
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="new-password"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                  >
                    {t("newPasswordLabel")}
                  </label>
                  <PasswordInput
                    id="new-password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={passwordSaving}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="confirm-new-password"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                  >
                    {t("confirmNewPasswordLabel")}
                  </label>
                  <PasswordInput
                    id="confirm-new-password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    disabled={passwordSaving}
                  />
                </div>

                <Button
                  type="submit"
                  variant="secondary"
                  disabled={passwordSaving}
                >
                  {passwordSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{t("saving")}</span>
                    </>
                  ) : (
                    t("updatePasswordBtn")
                  )}
                </Button>
              </form>
            </section>
          </div>
        )}

        {/* Saved Delivery Addresses Tab */}
        {activeTab === "addresses" && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-medium text-brown-900">
                {t("addressesHeading")}
              </h2>
              {!showAddressForm && (
                <Button type="button" variant="forest" onClick={startAddAddress}>
                  <Plus className="h-4 w-4" />
                  <span>{t("addAddress")}</span>
                </Button>
              )}
            </div>

            {showAddressForm && (
              <form
                onSubmit={handleSaveAddress}
                className="rounded-[16px] border border-ivory-300 bg-ivory-200/60 p-6 space-y-4"
              >
                {addressErr && (
                  <div className="flex items-start gap-2 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-3.5 py-2.5 text-sm text-spice-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{addressErr}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="addr-label"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                    >
                      {t("labelField")}
                    </label>
                    <Input
                      id="addr-label"
                      required
                      value={addressForm.label}
                      onChange={(e) =>
                        setAddressForm((s) => ({ ...s, label: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="addr-name"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                    >
                      {t("recipientName")}
                    </label>
                    <Input
                      id="addr-name"
                      required
                      value={addressForm.name}
                      onChange={(e) =>
                        setAddressForm((s) => ({ ...s, name: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="addr-phone"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                    >
                      {t("recipientPhone")}
                    </label>
                    <Input
                      id="addr-phone"
                      type="tel"
                      required
                      value={addressForm.phone}
                      onChange={(e) =>
                        setAddressForm((s) => ({ ...s, phone: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="addr-line1"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                    >
                      {t("line1")}
                    </label>
                    <Input
                      id="addr-line1"
                      required
                      value={addressForm.line1}
                      onChange={(e) =>
                        setAddressForm((s) => ({ ...s, line1: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="addr-line2"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                    >
                      {t("line2")}
                    </label>
                    <Input
                      id="addr-line2"
                      value={addressForm.line2}
                      onChange={(e) =>
                        setAddressForm((s) => ({ ...s, line2: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="addr-city"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                    >
                      {t("city")}
                    </label>
                    <Input
                      id="addr-city"
                      required
                      value={addressForm.city}
                      onChange={(e) =>
                        setAddressForm((s) => ({ ...s, city: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="addr-state"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                    >
                      {t("state")}
                    </label>
                    <Input
                      id="addr-state"
                      required
                      value={addressForm.state}
                      onChange={(e) =>
                        setAddressForm((s) => ({ ...s, state: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="addr-pincode"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-forest-700"
                    >
                      {t("pincode")}
                    </label>
                    <Input
                      id="addr-pincode"
                      required
                      inputMode="numeric"
                      maxLength={6}
                      value={addressForm.pincode}
                      onChange={(e) =>
                        setAddressForm((s) => ({
                          ...s,
                          pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                        }))
                      }
                    />
                  </div>
                </div>

                <label className="inline-flex min-h-[44px] items-center gap-2.5 text-sm text-brown-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addressForm.isDefault}
                    onChange={(e) =>
                      setAddressForm((s) => ({
                        ...s,
                        isDefault: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-ivory-300 accent-forest-700"
                  />
                  <span>{t("setDefaultCheck")}</span>
                </label>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button type="submit" variant="primary" disabled={addressSaving}>
                    {addressSaving ? t("saving") : t("saveAddress")}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowAddressForm(false)}
                  >
                    {t("cancel")}
                  </Button>
                </div>
              </form>
            )}

            {addresses.length === 0 ? (
              <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/50 p-10 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-gold-500 bg-ivory-100 text-forest-700">
                  <MapPin className="h-5 w-5 stroke-[1.5]" />
                </div>
                <p className="text-sm text-brown-700">{t("addressesEmpty")}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {addresses.map((addr) => (
                  <article
                    key={addr.id}
                    className="rounded-[14px] border border-ivory-300 bg-ivory-100 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base font-semibold text-brown-900">
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <Badge variant="forest">{t("defaultBadge")}</Badge>
                        )}
                      </div>
                      <p className="text-sm font-medium text-brown-900">
                        {addr.name} · {addr.phone}
                      </p>
                      <p className="text-sm text-brown-700">
                        {addr.line1}
                        {addr.line2 ? `, ${addr.line2}` : ""}
                      </p>
                      <p className="text-sm text-brown-700">
                        {addr.city}, {addr.state} — {addr.pincode}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-ivory-300 pt-3">
                      {!addr.isDefault && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => handleSetDefaultAddress(addr.id)}
                        >
                          {t("makeDefault")}
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => startEditAddress(addr)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>{t("edit")}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="text-spice-700 hover:text-spice-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{t("delete")}</span>
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* My Orders Tab */}
        {activeTab === "orders" && (
          <section className="space-y-4">
            {!ordersLoaded ? (
              <div className="flex items-center gap-2 py-8 text-sm text-brown-700">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading your orders…</span>
              </div>
            ) : customerOrders.length === 0 ? (
              <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/50 p-10 text-center space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-gold-500 bg-ivory-100 text-forest-700">
                  <Package className="h-6 w-6 stroke-[1.5]" />
                </div>
                <h2 className="font-display text-xl font-medium text-brown-900">
                  {t("ordersEmptyTitle")}
                </h2>
                <p className="mx-auto max-w-[52ch] text-sm text-brown-700">
                  {locale === "te"
                    ? "మీరు WhatsApp ద్వారా ఆర్డర్ చేసిన తర్వాత మీ ఆర్డర్ వివరాలు మరియు స్థితి ఇక్కడ కనిపిస్తాయి."
                    : "Once you place an order via WhatsApp from your cart, your order ID and fulfillment updates appear right here."}
                </p>
                <div className="pt-1 flex flex-wrap justify-center gap-3">
                  <Button asChild variant="primary">
                    <Link href="/cart">{t("openCart")}</Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link href="/shop">Explore Catalogue</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {customerOrders.map((order) => (
                  <article
                    key={order.id}
                    className="rounded-[14px] border border-ivory-300 bg-ivory-100 p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ivory-300 pb-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-lg font-semibold text-brown-900">
                            {order.number}
                          </span>
                          <Badge
                            variant={
                              ["confirmed", "processing", "packed", "shipped", "delivered"].includes(
                                order.status
                              )
                                ? "forest"
                                : "placeholder"
                            }
                          >
                            {CUSTOMER_STATUS_LABELS[order.status] ?? order.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-brown-700">
                          {new Date(order.createdAt).toLocaleString(
                            locale === "te" ? "te-IN" : "en-IN"
                          )}
                          {order.deliveryLocation?.pincode && (
                            <>
                              {" · "}PIN {order.deliveryLocation.pincode} (
                              {order.deliveryLocation.district},{" "}
                              {order.deliveryLocation.state})
                            </>
                          )}
                        </p>
                      </div>

                      {order.whatsappUrl && (
                        <Button
                          asChild
                          variant="secondary"
                          size="sm"
                          className="border-[#167A45] text-[#167A45] hover:bg-[#167A45] hover:text-ivory-100"
                        >
                          <a
                            href={order.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <WhatsAppGlyph className="h-4 w-4" />
                            <span>
                              {locale === "te"
                                ? "WhatsApp లో సంప్రదించండి"
                                : "Contact via WhatsApp"}
                            </span>
                          </a>
                        </Button>
                      )}
                    </div>

                    <ul className="divide-y divide-ivory-300">
                      {order.lines.map((line, idx) => (
                        <li
                          key={`${order.id}-${idx}`}
                          className="flex items-center justify-between gap-3 py-2.5 text-sm"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-[6px] border border-ivory-300 bg-ivory-200 flex items-center justify-center text-[10px] text-brown-700">
                              {line.imageUrl ? (
                                <OptimizedImage
                                  src={line.imageUrl}
                                  alt={line.nameSnapshot.en}
                                  fill
                                  sizes="48px"
                                  className="object-cover"
                                />
                              ) : (
                                "Photo"
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-brown-900 truncate">
                                {locale === "te" && line.nameSnapshot.te
                                  ? line.nameSnapshot.te
                                  : line.nameSnapshot.en}
                              </p>
                              <p className="text-xs text-brown-700">
                                {line.variantLabel} · Qty: {line.quantity}
                              </p>
                            </div>
                          </div>
                          <span className="font-semibold text-brown-900">
                            {formatRupeesFromPaise(line.subtotalPaise)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ivory-300 pt-3 text-xs text-brown-700">
                      <div>
                        {order.shipment.trackingNo ? (
                          <span>
                            {order.shipment.courier ?? "Courier"} · Tracking:{" "}
                            <strong className="text-brown-900">
                              {order.shipment.trackingNo}
                            </strong>
                          </span>
                        ) : (
                          <span>
                            Delivery charges:{" "}
                            {order.amounts.deliveryConfirmed
                              ? formatRupeesFromPaise(order.amounts.shippingPaise)
                              : "To be confirmed"}
                          </span>
                        )}
                      </div>
                      <span className="text-sm font-semibold text-brown-900">
                        Total: {formatRupeesFromPaise(order.amounts.totalPaise)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
