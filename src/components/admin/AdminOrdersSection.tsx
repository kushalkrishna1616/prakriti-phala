"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Package,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import { formatRupeesFromPaise } from "@/lib/whatsapp/order-message";

export interface AdminOrderDetail {
  id: string;
  number: string;
  orderSource: string;
  locale: string;
  status: string;
  customer: { name: string; email: string; phone: string | null } | null;
  amounts: {
    subtotalPaise: number;
    shippingPaise: number;
    deliveryConfirmed: boolean;
    taxPaise: number;
    totalPaise: number;
  };
  linesCount: number;
  lines: Array<{
    productId: string;
    variantId: string;
    nameSnapshot: { en: string; te?: string | null };
    imageUrl: string | null;
    variantLabel: string;
    sku: string;
    pricePaise: number;
    quantity: number;
    subtotalPaise: number;
  }>;
  addressSnapshot?: {
    pincode?: string;
    district?: string;
    state?: string;
    city?: string;
  } | null;
  payment: {
    provider: string;
    status: string;
    reference: string | null;
    verifiedAt: string | null;
  };
  shipment: { courier: string | null; trackingNo: string | null };
  stockDeducted: boolean;
  stockRestored: boolean;
  internalNotes: string;
  expiresAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  history: Array<{
    id: string;
    action: string;
    before: unknown;
    after: unknown;
    at: string;
  }>;
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_whatsapp: "Pending WhatsApp Confirmation",
  confirmed: "Confirmed",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  expired: "Expired",
  pending_payment: "Pending Payment",
  paid: "Paid",
  out_for_delivery: "Out for Delivery",
  refunded: "Refunded",
};

function statusBadgeVariant(status: string) {
  if (["confirmed", "processing", "packed", "shipped", "delivered", "paid"].includes(status)) {
    return "forest" as const;
  }
  if (["cancelled", "expired", "refunded"].includes(status)) {
    return "outOfStock" as const;
  }
  return "placeholder" as const;
}

export function AdminOrdersSection({
  onOrdersMutated,
  onToast,
}: {
  onOrdersMutated: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [orders, setOrders] = React.useState<AdminOrderDetail[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [selectedOrder, setSelectedOrder] =
    React.useState<AdminOrderDetail | null>(null);

  // Edit modal fields
  const [editStatus, setEditStatus] = React.useState("");
  const [editShippingInr, setEditShippingInr] = React.useState("0");
  const [editDeliveryConfirmed, setEditDeliveryConfirmed] = React.useState(false);
  const [editCourier, setEditCourier] = React.useState("");
  const [editTracking, setEditTracking] = React.useState("");
  const [editPaymentStatus, setEditPaymentStatus] = React.useState("pending");
  const [editPaymentRef, setEditPaymentRef] = React.useState("");
  const [editNotes, setEditNotes] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [confirmAction, setConfirmAction] = React.useState<{
    status?: string;
    title: string;
    description: string;
    confirmLabel: string;
  } | null>(null);

  const fetchOrdersQuery = React.useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);

    const res = await fetch(`/api/admin/orders?${params.toString()}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { orders: AdminOrderDetail[] };
    return data.orders ?? [];
  }, [statusFilter, searchQuery, dateFrom, dateTo]);

  const loadOrders = React.useCallback(async () => {
    setLoading(true);
    try {
      const nextOrders = await fetchOrdersQuery();
      if (nextOrders) setOrders(nextOrders);
    } finally {
      setLoading(false);
    }
  }, [fetchOrdersQuery]);

  React.useEffect(() => {
    let active = true;
    fetchOrdersQuery()
      .then((nextOrders) => {
        if (!active) return;
        if (nextOrders) setOrders(nextOrders);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchOrdersQuery]);

  function openOrderModal(order: AdminOrderDetail) {
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditShippingInr(
      String((order.amounts.shippingPaise ?? 0) / 100)
    );
    setEditDeliveryConfirmed(Boolean(order.amounts.deliveryConfirmed));
    setEditCourier(order.shipment.courier ?? "");
    setEditTracking(order.shipment.trackingNo ?? "");
    setEditPaymentStatus(order.payment.status ?? "pending");
    setEditPaymentRef(order.payment.reference ?? "");
    setEditNotes(order.internalNotes ?? "");
    setModalError(null);
    setConfirmAction(null);
  }

  function requestOrderAction(targetStatus?: string) {
    if (!selectedOrder) return;
    const resolvedStatus = targetStatus ?? editStatus;
    const isConfirming =
      resolvedStatus === "confirmed" && !selectedOrder.stockDeducted;
    const isCancelling =
      resolvedStatus === "cancelled" && selectedOrder.status !== "cancelled";

    if (isConfirming) {
      setConfirmAction({
        status: resolvedStatus,
        title: `Confirm order ${selectedOrder.number}?`,
        description:
          "Confirming will atomically deduct ordered quantities from live MongoDB product stock.",
        confirmLabel: "Yes, Confirm & Deduct Stock",
      });
      return;
    }

    if (isCancelling) {
      setConfirmAction({
        status: resolvedStatus,
        title: `Cancel order ${selectedOrder.number}?`,
        description:
          selectedOrder.stockDeducted && !selectedOrder.stockRestored
            ? "Cancelling this confirmed order will automatically restore reserved quantities back into live inventory."
            : "This order will be marked Cancelled.",
        confirmLabel: "Yes, Cancel Order",
      });
      return;
    }

    void submitOrderPatch(targetStatus);
  }

  async function submitOrderPatch(overrideStatus?: string) {
    if (!selectedOrder) return;
    setModalError(null);
    const shippingNum = Number.parseFloat(editShippingInr || "0");
    if (!Number.isFinite(shippingNum) || shippingNum < 0) {
      setModalError("Delivery charges cannot be negative.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          status: overrideStatus ?? editStatus,
          shippingPaise: Math.round(shippingNum * 100),
          deliveryConfirmed: editDeliveryConfirmed || shippingNum > 0,
          courier: editCourier.trim() || null,
          trackingNo: editTracking.trim() || null,
          paymentStatus: editPaymentStatus,
          paymentReference: editPaymentRef.trim() || null,
          internalNotes: editNotes.trim(),
        }),
      });
      const data = (await res.json()) as { updated?: boolean; error?: string };
      if (!res.ok) {
        setModalError(data.error ?? "Unable to update order.");
        return;
      }

      setSelectedOrder(null);
      await Promise.all([loadOrders(), onOrdersMutated()]);
      onToast(`Order ${selectedOrder.number} updated.`);
    } catch {
      setModalError("Network error while updating order.");
    } finally {
      setSaving(false);
    }
  }

  const pendingCount = orders.filter((o) => o.status === "pending_whatsapp").length;
  const confirmedCount = orders.filter((o) =>
    ["confirmed", "processing", "packed", "shipped"].includes(o.status)
  ).length;
  const deliveredCount = orders.filter((o) => o.status === "delivered").length;

  return (
    <section className="space-y-6">
      <div className="border-b border-ivory-300 pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium text-brown-900">
            WhatsApp Orders & Fulfillment
          </h1>
          <p className="text-sm text-brown-700">
            Confirm incoming WhatsApp orders (deducts stock atomically), set delivery charges, track fulfillment, and verify manual payments.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={() => void loadOrders()}>
          Refresh Orders
        </Button>
      </div>

      {/* Real Order Stats Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[12px] border border-ivory-300 bg-ivory-100 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-forest-700">
            Matching Orders
          </p>
          <p className="font-display text-2xl font-semibold text-brown-900">{orders.length}</p>
        </div>
        <div className="rounded-[12px] border border-ivory-300 bg-ivory-100 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-ink">
            Pending WhatsApp
          </p>
          <p className="font-display text-2xl font-semibold text-brown-900">{pendingCount}</p>
        </div>
        <div className="rounded-[12px] border border-ivory-300 bg-ivory-100 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-forest-700">
            Confirmed / Active
          </p>
          <p className="font-display text-2xl font-semibold text-brown-900">{confirmedCount}</p>
        </div>
        <div className="rounded-[12px] border border-ivory-300 bg-ivory-100 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-forest-700">
            Delivered
          </p>
          <p className="font-display text-2xl font-semibold text-brown-900">{deliveredCount}</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brown-700" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order ID (PP-0001), product, SKU..."
            className="pl-9"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="md:col-span-3 h-12 rounded-[8px] border border-ivory-300 bg-ivory-200 px-3 text-sm text-brown-900"
        >
          <option value="all">All Statuses</option>
          <option value="pending_whatsapp">Pending WhatsApp Confirmation</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="packed">Packed</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="expired">Expired</option>
        </select>

        <Input
          type="date"
          aria-label="Filter from date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="md:col-span-2"
        />

        <Input
          type="date"
          aria-label="Filter to date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="md:col-span-2"
        />
      </div>

      {/* Orders Table / Empty State */}
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-brown-700 py-8">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading orders…</span>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-[14px] border border-ivory-300 bg-ivory-200/50 p-10 text-center space-y-2">
          <Package className="mx-auto h-8 w-8 text-forest-700 stroke-[1.5]" />
          <h2 className="font-display text-xl font-medium text-brown-900">
            No orders match this view
          </h2>
          <p className="mx-auto max-w-[52ch] text-sm text-brown-700">
            Customer WhatsApp order requests will appear here with pending confirmation status as soon as orders are submitted.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-[14px] border border-ivory-300 bg-ivory-100 p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-semibold text-brown-900">
                    {order.number}
                  </span>
                  <Badge variant={statusBadgeVariant(order.status)}>
                    {ORDER_STATUS_LABELS[order.status] ?? order.status}
                  </Badge>
                  <Badge variant="placeholder">{order.orderSource}</Badge>
                  {order.stockDeducted && !order.stockRestored && (
                    <Badge variant="forest">Stock Deducted</Badge>
                  )}
                </div>

                <p className="text-xs text-brown-700">
                  {order.customer
                    ? `${order.customer.name} (${order.customer.email})`
                    : "Guest Customer"}{" "}
                  · {order.linesCount} packet(s) · Total:{" "}
                  <strong className="text-brown-900">
                    {formatRupeesFromPaise(order.amounts.totalPaise)}
                  </strong>{" "}
                  {order.addressSnapshot?.pincode && (
                    <>
                      · PIN:{" "}
                      <strong className="text-forest-800">
                        {order.addressSnapshot.pincode}
                      </strong>{" "}
                      ({order.addressSnapshot.district || order.addressSnapshot.city},{" "}
                      {order.addressSnapshot.state})
                    </>
                  )}{" "}
                  · {new Date(order.createdAt).toLocaleString()}
                </p>

                <p className="text-xs text-brown-700 truncate">
                  {order.lines
                    .map((l) => `${l.nameSnapshot.en} (${l.variantLabel} × ${l.quantity})`)
                    .join(", ")}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="forest"
                  size="sm"
                  onClick={() => openOrderModal(order)}
                >
                  Inspect / Manage
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Order Detail & Management Modal */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Manage Order ${selectedOrder.number}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-brown-900/70 p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[16px] border border-ivory-300 bg-ivory-100 p-6 space-y-5 shadow-lift">
            <div className="flex items-start justify-between gap-4 border-b border-ivory-300 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl font-semibold text-brown-900">
                    {selectedOrder.number}
                  </h2>
                  <Badge variant={statusBadgeVariant(selectedOrder.status)}>
                    {ORDER_STATUS_LABELS[selectedOrder.status] ?? selectedOrder.status}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-brown-700">
                  Created {new Date(selectedOrder.createdAt).toLocaleString()} ·{" "}
                  {selectedOrder.customer
                    ? `${selectedOrder.customer.name} (${selectedOrder.customer.email})`
                    : "Guest Customer"}
                </p>
                {selectedOrder.addressSnapshot?.pincode && (
                  <p className="mt-1 text-xs font-medium text-forest-800">
                    Verified Delivery: {selectedOrder.addressSnapshot.pincode} —{" "}
                    {selectedOrder.addressSnapshot.district ||
                      selectedOrder.addressSnapshot.city}
                    , {selectedOrder.addressSnapshot.state}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-ivory-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[10px] border border-spice-600/35 bg-spice-600/10 px-3.5 py-2.5 text-sm text-spice-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            {/* Ordered Items with Photos */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-forest-700">
                Ordered Items (Historical Price Snapshot)
              </h3>
              <ul className="divide-y divide-ivory-300 rounded-[12px] border border-ivory-300 bg-ivory-200/40">
                {selectedOrder.lines.map((line) => (
                  <li
                    key={`${line.variantId}-${line.sku}`}
                    className="flex items-center gap-3 p-3"
                  >
                    <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-[8px] border border-ivory-300 bg-ivory-100 flex items-center justify-center text-[10px] text-brown-700">
                      {line.imageUrl ? (
                        <OptimizedImage
                          src={line.imageUrl}
                          alt={line.nameSnapshot.en}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      ) : (
                        "Photo"
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-brown-900 truncate">
                        {line.nameSnapshot.en}
                      </p>
                      <p className="text-xs text-brown-700">
                        {line.variantLabel} · SKU: <code>{line.sku}</code> ·{" "}
                        {formatRupeesFromPaise(line.pricePaise)} × {line.quantity}
                      </p>
                    </div>
                    <span className="font-semibold text-sm text-brown-900">
                      {formatRupeesFromPaise(line.subtotalPaise)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between text-xs text-brown-700 px-1">
                <span>Subtotal: {formatRupeesFromPaise(selectedOrder.amounts.subtotalPaise)}</span>
                <span>
                  Delivery:{" "}
                  {selectedOrder.amounts.deliveryConfirmed
                    ? formatRupeesFromPaise(selectedOrder.amounts.shippingPaise)
                    : "Pending"}
                </span>
                <strong className="text-brown-900">
                  Total: {formatRupeesFromPaise(selectedOrder.amounts.totalPaise)}
                </strong>
              </div>
            </div>

            {/* Quick Confirm / Cancel Atomic Stock Actions */}
            <div className="flex flex-wrap gap-2 rounded-[12px] border border-ivory-300 bg-ivory-200/50 p-3.5">
              {selectedOrder.status === "pending_whatsapp" && (
                <Button
                  type="button"
                  variant="forest"
                  size="sm"
                  disabled={saving}
                  onClick={() => requestOrderAction("confirmed")}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Confirm Order & Deduct Stock</span>
                </Button>
              )}

              {selectedOrder.status !== "cancelled" &&
                selectedOrder.status !== "delivered" && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={saving}
                    onClick={() => requestOrderAction("cancelled")}
                    className="border-spice-600 text-spice-700 hover:bg-spice-600 hover:text-ivory-100"
                  >
                    <span>
                      {selectedOrder.stockDeducted && !selectedOrder.stockRestored
                        ? "Cancel Order & Restore Stock"
                        : "Cancel Order"}
                    </span>
                  </Button>
                )}
            </div>

            {confirmAction && (
              <div
                role="alertdialog"
                aria-modal="false"
                className="rounded-[12px] border border-spice-600/40 bg-spice-600/10 p-4 space-y-2.5"
              >
                <p className="text-sm font-semibold text-brown-900">
                  {confirmAction.title}
                </p>
                <p className="text-xs text-brown-700">
                  {confirmAction.description}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={saving}
                    onClick={() => {
                      const nextStatus = confirmAction.status;
                      setConfirmAction(null);
                      void submitOrderPatch(nextStatus);
                    }}
                  >
                    {saving ? "Updating..." : confirmAction.confirmLabel}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={saving}
                    onClick={() => setConfirmAction(null)}
                  >
                    Go Back
                  </Button>
                </div>
              </div>
            )}

            {/* Full Management Form */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Order Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="flex h-11 w-full rounded-[8px] border border-ivory-300 bg-ivory-200 px-3 text-sm"
                >
                  <option value="pending_whatsapp">Pending WhatsApp Confirmation</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="processing">Processing</option>
                  <option value="packed">Packed</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="expired">Expired</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Delivery Charges (₹ INR)
                </label>
                <Input
                  type="number"
                  min={0}
                  step="1"
                  value={editShippingInr}
                  onChange={(e) => {
                    setEditShippingInr(e.target.value);
                    setEditDeliveryConfirmed(true);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Courier Partner
                </label>
                <Input
                  value={editCourier}
                  onChange={(e) => setEditCourier(e.target.value)}
                  placeholder="e.g. India Post / DTDC / Delhivery"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Tracking Number
                </label>
                <Input
                  value={editTracking}
                  onChange={(e) => setEditTracking(e.target.value)}
                  placeholder="AWB / Tracking ID"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Manual Payment Status
                </label>
                <select
                  value={editPaymentStatus}
                  onChange={(e) => setEditPaymentStatus(e.target.value)}
                  className="flex h-11 w-full rounded-[8px] border border-ivory-300 bg-ivory-200 px-3 text-sm"
                >
                  <option value="pending">Pending Verification</option>
                  <option value="verified_manual">Verified Manually (UPI/Bank)</option>
                  <option value="paid">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Payment Reference (Optional)
                </label>
                <Input
                  value={editPaymentRef}
                  onChange={(e) => setEditPaymentRef(e.target.value)}
                  placeholder="UPI UTR / Transaction Ref"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                Internal Admin Notes
              </label>
              <textarea
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full rounded-[8px] border border-ivory-300 bg-ivory-200 p-2.5 text-sm"
                placeholder="Notes visible only to authorized administrators..."
              />
            </div>

            {selectedOrder.history.length > 0 && (
              <div className="space-y-2 border-t border-ivory-300 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Order Audit History
                </p>
                <ul className="max-h-32 overflow-y-auto space-y-1 text-xs text-brown-700">
                  {selectedOrder.history.map((h) => (
                    <li key={h.id}>
                      {new Date(h.at).toLocaleString()} — <strong>{h.action}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-end gap-3 border-t border-ivory-300 pt-4">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setSelectedOrder(null)}
              >
                Close
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={saving}
                onClick={() => requestOrderAction()}
              >
                {saving ? "Saving..." : "Save Order Updates"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
