/**
 * meta-capi.ts
 *
 * Server-side Meta Conversions API (CAPI) helper for Scalvea.
 * Pixel ID: 1990336078340761
 *
 * Implements Meta Graph API v21.0 event dispatch with SHA-256 data normalization
 * and exact deduplication against browser-side Meta Pixel events via unified `event_id`.
 *
 * NEVER exposed to the browser. Runs exclusively inside Supabase Edge Functions.
 */

export const META_PIXEL_ID =
  Deno.env.get("META_PIXEL_ID") || "1990336078340761";

/**
 * SHA-256 hash helper using Web Crypto API (Deno standard)
 */
export async function sha256(str: string): Promise<string> {
  const normalized = str.trim().toLowerCase();
  const msgUint8 = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export interface CapiUserData {
  email?: string | null;
  phone?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  city?: string | null;
  state?: string | null;
  postcode?: string | null;
  country?: string | null;
  clientIp?: string | null;
  clientUserAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
}

export interface CapiCustomData {
  currency?: string;
  value?: number;
  content_type?: string;
  content_ids?: string[];
  contents?: Array<{
    id: string;
    quantity: number;
    item_price: number;
  }>;
  num_items?: number;
  order_id?: string;
}

export interface CapiEventPayload {
  eventName: "Purchase" | "InitiateCheckout" | "AddToCart" | "ViewContent" | "PageView";
  eventId: string; // Exact match with browser eventID: `purchase_${order.id}`
  eventSourceUrl?: string;
  userData: CapiUserData;
  customData?: CapiCustomData;
  testEventCode?: string | null;
}

/**
 * Check if an order is an authorized internal test order ($0, TEST coupon, etc.)
 * Test orders must NEVER be reported to Meta Ads Manager.
 */
export function isTestOrder(order: {
  total_amount?: number | null;
  coupon_code?: string | null;
  is_test?: boolean | string | null;
  notes?: string | null;
  admin_notes?: string | null;
  data_quality_flags?: string[] | null;
}): boolean {
  const total = Number(order.total_amount ?? 0);
  if (total <= 0) return true;

  const coupon = (order.coupon_code || "").trim().toUpperCase();
  if (coupon === "TEST100" || coupon === "ASHI100" || coupon.startsWith("TEST")) {
    return true;
  }

  if (order.is_test === true || order.is_test === "true") return true;
  if (order.notes && order.notes.includes("TEST")) return true;
  if (order.admin_notes && order.admin_notes.includes("test")) return true;
  if (Array.isArray(order.data_quality_flags) && order.data_quality_flags.includes("TEST_ORDER")) {
    return true;
  }

  return false;
}

/**
 * Send an event to the Meta Conversions API via Graph API v21.0
 */
export async function sendMetaCapiEvent(payload: CapiEventPayload): Promise<{
  success: boolean;
  data?: any;
  error?: string;
  skipped?: boolean;
}> {
  try {
    const accessToken =
      Deno.env.get("META_CONVERSIONS_API_ACCESS_TOKEN") ||
      Deno.env.get("META_ACCESS_TOKEN");

    if (!accessToken) {
      console.warn(
        "[Meta CAPI] No META_CONVERSIONS_API_ACCESS_TOKEN configured in Supabase Secrets. Skipping CAPI dispatch."
      );
      return { success: false, skipped: true, error: "Missing META_CONVERSIONS_API_ACCESS_TOKEN" };
    }

    // Build hashed user_data object adhering to Meta specifications
    const userDataObj: Record<string, any> = {};

    if (payload.userData.email) {
      userDataObj.em = [await sha256(payload.userData.email)];
    }

    if (payload.userData.phone) {
      // Keep only digits for phone hashing
      const cleanPhone = payload.userData.phone.replace(/[^\d]/g, "");
      if (cleanPhone) {
        userDataObj.ph = [await sha256(cleanPhone)];
      }
    }

    if (payload.userData.firstName) {
      userDataObj.fn = [await sha256(payload.userData.firstName)];
    }

    if (payload.userData.lastName) {
      userDataObj.ln = [await sha256(payload.userData.lastName)];
    }

    if (payload.userData.city) {
      // Standardize city: lowercase, alphanumeric
      userDataObj.ct = [await sha256(payload.userData.city.replace(/[^a-zA-Z0-9\s]/g, ""))];
    }

    if (payload.userData.state) {
      userDataObj.st = [await sha256(payload.userData.state.slice(0, 2).toLowerCase())];
    }

    if (payload.userData.postcode) {
      userDataObj.zp = [await sha256(payload.userData.postcode)];
    }

    if (payload.userData.country) {
      // 2-letter ISO country code
      userDataObj.country = [await sha256(payload.userData.country.slice(0, 2).toLowerCase())];
    }

    // Unhashed fields for Meta matching
    if (payload.userData.clientIp) {
      userDataObj.client_ip_address = payload.userData.clientIp;
    }
    if (payload.userData.clientUserAgent) {
      userDataObj.client_user_agent = payload.userData.clientUserAgent;
    }
    if (payload.userData.fbp) {
      userDataObj.fbp = payload.userData.fbp;
    }
    if (payload.userData.fbc) {
      userDataObj.fbc = payload.userData.fbc;
    }

    const eventTime = Math.floor(Date.now() / 1000);

    const eventObject: Record<string, any> = {
      event_name: payload.eventName,
      event_time: eventTime,
      event_id: payload.eventId,
      event_source_url: payload.eventSourceUrl || "https://scalvea.com",
      action_source: "website",
      user_data: userDataObj,
      custom_data: payload.customData || {},
    };

    const requestBody: Record<string, any> = {
      data: [eventObject],
    };

    // Support Meta Test Events tool in Events Manager if configured
    const testCode = payload.testEventCode || Deno.env.get("META_TEST_EVENT_CODE");
    if (testCode) {
      requestBody.test_event_code = testCode;
    }

    const pixelId = META_PIXEL_ID;
    const url = `https://graph.facebook.com/v21.0/${pixelId}/events?access_token=${accessToken}`;

    console.log(
      `[Meta CAPI] Dispatching ${payload.eventName} with event_id=${payload.eventId} to pixel ${pixelId}...`
    );

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    const resJson = await res.json();

    if (!res.ok) {
      console.error("[Meta CAPI] Error response from Meta Graph API:", resJson);
      return { success: false, error: JSON.stringify(resJson) };
    }

    console.log(
      `[Meta CAPI] ✅ Event ${payload.eventName} (${payload.eventId}) accepted by Meta. Events received:`,
      resJson.events_received
    );

    return { success: true, data: resJson };
  } catch (err: any) {
    console.error("[Meta CAPI] Exception during event dispatch:", err.message);
    return { success: false, error: err.message };
  }
}

