/**
 * authFlow.ts
 *
 * Shared utilities for:
 * 1. Multi-layer auth return-to persistence (sessionStorage + localStorage + first-party cookie)
 *    so checkout redirects survive OAuth hops, Safari ITP, and mobile browser differences.
 * 2. Meta attribution preservation (_fbp, _fbc, fbclid) across external OAuth redirects.
 * 3. Embedded in-app browser detection (Instagram / Facebook / TikTok WebViews).
 */

const RETURN_TO_KEY = "scalvea_auth_return_to";
const BUYING_FLOW_KEY = "scalvea_buying_flow";
const OAUTH_PENDING_KEY = "scalvea_oauth_pending";
const META_FBP_BACKUP_KEY = "scalvea_meta_fbp";
const META_FBC_BACKUP_KEY = "scalvea_meta_fbc";
const RETURN_COOKIE_MAX_AGE_SEC = 1800; // 30 minutes
const META_COOKIE_MAX_AGE_SEC = 7776000; // 90 days (Meta specification)

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

function readCookie(name: string): string | null {
  if (!isBrowser()) return null;
  try {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string, maxAgeSeconds: number): void {
  if (!isBrowser()) return;
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie errors in restricted environments
  }
}

function deleteCookie(name: string): void {
  if (!isBrowser()) return;
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie errors
  }
}

function safeStorageGet(storage: Storage | undefined, key: string): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(storage: Storage | undefined, key: string, value: string): void {
  if (!storage) return;
  try {
    storage.setItem(key, value);
  } catch {
    // Ignore quota / private-mode storage errors
  }
}

function safeStorageRemove(storage: Storage | undefined, key: string): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Only allow safe internal relative paths (blocks open redirects, "/", and "/auth").
 */
export function sanitizeReturnTo(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (trimmed === "/" || trimmed === "/auth" || trimmed.startsWith("/auth?")) return null;
  return trimmed;
}

/**
 * Persist post-login destination across sessionStorage, localStorage, and first-party cookie.
 */
export function setAuthReturnState(returnTo: string, buyingFlow?: boolean): void {
  if (!isBrowser()) return;
  const safePath = sanitizeReturnTo(returnTo);
  if (safePath) {
    safeStorageSet(window.sessionStorage, RETURN_TO_KEY, safePath);
    safeStorageSet(window.localStorage, RETURN_TO_KEY, safePath);
    writeCookie(RETURN_TO_KEY, safePath, RETURN_COOKIE_MAX_AGE_SEC);
  }

  const isBuying = buyingFlow ?? safePath === "/checkout";
  if (isBuying) {
    safeStorageSet(window.sessionStorage, BUYING_FLOW_KEY, "true");
    safeStorageSet(window.localStorage, BUYING_FLOW_KEY, "true");
    writeCookie(BUYING_FLOW_KEY, "true", RETURN_COOKIE_MAX_AGE_SEC);
  }
}

/**
 * Mark that an external OAuth redirect was initiated (survives storage wipes via cookie).
 */
export function markOAuthPending(): void {
  if (!isBrowser()) return;
  safeStorageSet(window.sessionStorage, OAUTH_PENDING_KEY, "true");
  safeStorageSet(window.localStorage, OAUTH_PENDING_KEY, "true");
  writeCookie(OAUTH_PENDING_KEY, "true", RETURN_COOKIE_MAX_AGE_SEC);
}

export function getAuthReturnState(): {
  returnTo: string | null;
  isBuyingFlow: boolean;
  isOAuthPending: boolean;
} {
  if (!isBrowser()) {
    return { returnTo: null, isBuyingFlow: false, isOAuthPending: false };
  }

  const rawReturnTo =
    safeStorageGet(window.sessionStorage, RETURN_TO_KEY) ||
    safeStorageGet(window.localStorage, RETURN_TO_KEY) ||
    readCookie(RETURN_TO_KEY);

  const buyingFlag =
    safeStorageGet(window.sessionStorage, BUYING_FLOW_KEY) ||
    safeStorageGet(window.localStorage, BUYING_FLOW_KEY) ||
    readCookie(BUYING_FLOW_KEY);

  const oauthFlag =
    safeStorageGet(window.sessionStorage, OAUTH_PENDING_KEY) ||
    safeStorageGet(window.localStorage, OAUTH_PENDING_KEY) ||
    readCookie(OAUTH_PENDING_KEY);

  return {
    returnTo: sanitizeReturnTo(rawReturnTo),
    isBuyingFlow: buyingFlag === "true",
    isOAuthPending: oauthFlag === "true",
  };
}

export function clearAuthReturnState(): void {
  if (!isBrowser()) return;
  safeStorageRemove(window.sessionStorage, RETURN_TO_KEY);
  safeStorageRemove(window.localStorage, RETURN_TO_KEY);
  safeStorageRemove(window.sessionStorage, BUYING_FLOW_KEY);
  safeStorageRemove(window.localStorage, BUYING_FLOW_KEY);
  safeStorageRemove(window.sessionStorage, OAUTH_PENDING_KEY);
  safeStorageRemove(window.localStorage, OAUTH_PENDING_KEY);
  deleteCookie(RETURN_TO_KEY);
  deleteCookie(BUYING_FLOW_KEY);
  deleteCookie(OAUTH_PENDING_KEY);
}

/**
 * Capture fbclid -> _fbc immediately (even before deferred fbevents.js loads)
 * and back up _fbp / _fbc in localStorage so Meta CAPI attribution survives OAuth hops.
 */
export function preserveMetaAttribution(): void {
  if (!isBrowser()) return;

  try {
    const params = new URLSearchParams(window.location.search);
    const fbclid = params.get("fbclid");
    const existingFbc = readCookie("_fbc");

    if (fbclid && !existingFbc) {
      const fbcValue = `fb.1.${Date.now()}.${fbclid}`;
      writeCookie("_fbc", fbcValue, META_COOKIE_MAX_AGE_SEC);
      safeStorageSet(window.localStorage, META_FBC_BACKUP_KEY, fbcValue);
    } else if (existingFbc) {
      safeStorageSet(window.localStorage, META_FBC_BACKUP_KEY, existingFbc);
    }

    const existingFbp = readCookie("_fbp");
    if (existingFbp) {
      safeStorageSet(window.localStorage, META_FBP_BACKUP_KEY, existingFbp);
    }
  } catch {
    // Attribution preservation must never interrupt user flow
  }
}

/**
 * Restore _fbp / _fbc cookies from backup if missing after an external redirect.
 */
export function restoreMetaAttribution(): void {
  if (!isBrowser()) return;
  try {
    preserveMetaAttribution();

    if (!readCookie("_fbc")) {
      const backupFbc = safeStorageGet(window.localStorage, META_FBC_BACKUP_KEY);
      if (backupFbc) writeCookie("_fbc", backupFbc, META_COOKIE_MAX_AGE_SEC);
    }

    if (!readCookie("_fbp")) {
      const backupFbp = safeStorageGet(window.localStorage, META_FBP_BACKUP_KEY);
      if (backupFbp) writeCookie("_fbp", backupFbp, META_COOKIE_MAX_AGE_SEC);
    }
  } catch {
    // Ignore errors
  }
}

export function getPreservedMetaCookie(name: "_fbp" | "_fbc"): string | null {
  if (!isBrowser()) return null;
  const fromCookie = readCookie(name);
  if (fromCookie) return fromCookie;

  const backupKey = name === "_fbp" ? META_FBP_BACKUP_KEY : META_FBC_BACKUP_KEY;
  const fromStorage = safeStorageGet(window.localStorage, backupKey);
  if (fromStorage) {
    writeCookie(name, fromStorage, META_COOKIE_MAX_AGE_SEC);
    return fromStorage;
  }
  return null;
}

/**
 * Detect embedded social / ad in-app browsers (Instagram, Facebook, TikTok, etc.)
 * where Google OAuth WebView blocks login (403 disallowed_useragent) or opens an
 * external browser with isolated localStorage/cookies.
 */
export function detectInAppBrowser(): { isInAppBrowser: boolean; appName: string | null } {
  if (!isBrowser()) return { isInAppBrowser: false, appName: null };
  const ua = navigator.userAgent || "";

  if (/Instagram/i.test(ua)) return { isInAppBrowser: true, appName: "Instagram" };
  if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return { isInAppBrowser: true, appName: "Facebook" };
  if (/TikTok|BytedanceWebview|musical_ly/i.test(ua)) return { isInAppBrowser: true, appName: "TikTok" };
  if (/Line\//i.test(ua)) return { isInAppBrowser: true, appName: "Line" };
  if (/Snapchat/i.test(ua)) return { isInAppBrowser: true, appName: "Snapchat" };
  if (/Pinterest/i.test(ua)) return { isInAppBrowser: true, appName: "Pinterest" };

  return { isInAppBrowser: false, appName: null };
}

