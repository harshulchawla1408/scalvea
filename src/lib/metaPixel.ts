/**
 * metaPixel.ts
 *
 * Centralized Meta Pixel (client-side browser) tracking utility for Scalvea.
 *
 * The Pixel is initialized once in index.html (fbq('init', ...) + first PageView).
 * This file provides typed helper functions for all standard browser events:
 * - trackPageView
 * - trackViewContent
 * - trackAddToCart
 * - trackInitiateCheckout
 * - trackPurchase
 *
 * All functions are wrapped in try/catch — pixel failures never interrupt checkout.
 *
 * Pixel ID: 1990336078340761 (also available as import.meta.env.VITE_META_PIXEL_ID)
 */

export const META_PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID || "1990336078340761";

// ─── Global fbq type declaration ─────────────────────────────────────────────
declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

// ─── Cookie extraction helper for Meta 1st-party attribution cookies (_fbp, _fbc) ────────
export function getMetaCookie(name: "_fbp" | "_fbc"): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

// ─── Internal safe caller ─────────────────────────────────────────────────────
function _fbq(...args: unknown[]): void {
  try {
    if (typeof window !== "undefined" && typeof window.fbq === "function") {
      window.fbq(...args);
    }
  } catch {
    // Pixel errors must never interrupt the user flow
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PixelProduct {
  id: string;
  name: string;
  price: number;    // current market price (INR or AUD)
  currency: string; // "INR" | "AUD"
}

export interface PixelCartItem {
  productId: string;
  name: string;
  price: number;    // current market price
  quantity: number;
}

export interface PixelOrderItem {
  product_id: string;
  product_name: string;
  price: number;
  quantity: number;
}

export interface PixelOrder {
  id: string;           // Local DB UUID
  order_number?: string;
  total_amount: number;
  currency: string;     // "INR" | "AUD"
  coupon_code?: string | null;
  meta_purchase_tracked_at?: string | null;
  order_items?: PixelOrderItem[];
}

// ─── PageView ─────────────────────────────────────────────────────────────────
/**
 * Track a page view. Called by MetaPixelRouteTracker on each SPA route change.
 * The very first PageView on hard load is already fired by index.html.
 */
export function trackPageView(): void {
  _fbq("track", "PageView");
}

// ─── ViewContent ──────────────────────────────────────────────────────────────
/**
 * Fire when a customer views an individual product detail page.
 * NOT fired for product cards in listing pages.
 */
export function trackViewContent(product: PixelProduct): void {
  _fbq("track", "ViewContent", {
    content_ids: [product.id],
    content_type: "product",
    content_name: product.name,
    value: product.price,
    currency: product.currency,
  });
}

// ─── AddToCart ────────────────────────────────────────────────────────────────
/**
 * Fire after a product is successfully added to the cart.
 * Called only after addItem() completes (synchronous local-state update).
 */
export function trackAddToCart(product: PixelProduct, quantity: number): void {
  _fbq("track", "AddToCart", {
    content_ids: [product.id],
    content_type: "product",
    content_name: product.name,
    value: product.price * quantity,
    currency: product.currency,
    contents: [
      {
        id: product.id,
        quantity,
        item_price: product.price,
      },
    ],
  });
}

// ─── InitiateCheckout ─────────────────────────────────────────────────────────
/**
 * Fire when checkout is actually initiated — after the session/token is
 * created and the user is about to be redirected to the payment provider.
 *
 * NOT fired when the user navigates to /checkout or views the cart.
 * NOT fired simply because a checkout button was clicked.
 */
export function trackInitiateCheckout(
  items: PixelCartItem[],
  total: number,
  currency: string
): void {
  const numItems = items.reduce((sum, i) => sum + i.quantity, 0);

  _fbq(
    "track",
    "InitiateCheckout",
    {
      content_ids: items.map((i) => i.productId),
      content_type: "product",
      value: total,
      currency,
      num_items: numItems,
      contents: items.map((i) => ({
        id: i.productId,
        quantity: i.quantity,
        item_price: i.price,
      })),
    }
  );
}

// ─── Purchase ─────────────────────────────────────────────────────────────────
/**
 * Fire ONLY after a real, confirmed, paid order is loaded from Supabase.
 *
 * DEDUPLICATION (Three-tier defense):
 *   1. Deterministic eventID `purchase_${order.id}` matching server-side CAPI
 *      allows Meta's deduplication engine to collapse browser and server events into exactly one.
 *   2. Client-side storage guard (sessionStorage + localStorage) prevents re-firing
 *      if customer refreshes or reopens the success link from an email receipt.
 *   3. Database idempotency check (meta_purchase_tracked_at) prevents historical orders
 *      from being re-tracked if revisited long after checkout.
 *
 * Returns true if the event was fired, false if skipped (already tracked or test order).
 */
export function trackPurchase(order: PixelOrder): boolean {
  if (!order?.id) return false;

  // Exclude test orders ($0 total, TEST coupon, test flags) from revenue & Meta Purchase reporting
  const isTest =
    Number(order.total_amount || 0) <= 0 ||
    order.coupon_code === "TEST100" ||
    order.coupon_code === "ASHI100" ||
    (order as any).coupon_code?.toUpperCase()?.startsWith("TEST") ||
    Boolean((order as any).is_test) ||
    Boolean((order as any).notes?.includes("TEST")) ||
    (Number((order as any).discount_amount || 0) > 0 && Number((order as any).discount_amount) >= Number((order as any).subtotal || 0)) ||
    (Array.isArray((order as any).data_quality_flags) && (order as any).data_quality_flags.includes("TEST_ORDER"));

  if (isTest) {
    console.log("[MetaPixel] Test order excluded from Purchase tracking:", order.id);
    return false;
  }

  const dedupeKey = `px_purchase_${order.id}`;

  // Check browser storage (sessionStorage + localStorage for cross-tab / revisit resilience)
  if (typeof window !== "undefined") {
    try {
      if (sessionStorage.getItem(dedupeKey) || localStorage.getItem(dedupeKey)) {
        console.log("[MetaPixel] Purchase already tracked in storage for order:", order.id);
        return false;
      }
    } catch {
      // Storage may be restricted in private browsing mode
    }
  }

  // Check if order was already confirmed and tracked historically in database
  if (order.meta_purchase_tracked_at) {
    const trackedTime = new Date(order.meta_purchase_tracked_at).getTime();
    if (!isNaN(trackedTime) && Date.now() - trackedTime > 1000 * 60 * 10) {
      console.log("[MetaPixel] Order was tracked previously in DB (>10m ago). Skipping revisit tracking:", order.id);
      return false;
    }
  }

  const eventId = `purchase_${order.id}`;
  const items: PixelOrderItem[] = order.order_items ?? [];
  const numItems = items.reduce((sum, i) => sum + (i.quantity ?? 1), 0);

  _fbq(
    "track",
    "Purchase",
    {
      content_ids: items.map((i) => i.product_id),
      content_type: "product",
      value: order.total_amount,
      currency: order.currency,
      num_items: numItems,
      contents: items.map((i) => ({
        id: i.product_id,
        quantity: i.quantity ?? 1,
        item_price: i.price ?? 0,
      })),
    },
    {
      // Deterministic eventID matching server-side Meta CAPI event_id
      eventID: eventId,
    }
  );

  console.log(`[MetaPixel] ✅ Purchase event fired with eventID: ${eventId}`);

  // Mark as tracked in both sessionStorage and localStorage
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(dedupeKey, "1");
      localStorage.setItem(dedupeKey, "1");
    } catch {
      // Storage access blocked in strict privacy mode
    }
  }

  return true;
}
