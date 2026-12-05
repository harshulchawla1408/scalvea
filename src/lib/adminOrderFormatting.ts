import type React from "react";
import { toast } from "@/hooks/use-toast";

export interface ExtractedOrderContact {
  fullName: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  formattedAddress: string;
  formattedSummary: string;
}

function parseAddressJson(raw: unknown): Record<string, string> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof raw === "object" ? (raw as Record<string, string>) : {};
}

function strVal(val: unknown): string {
  return typeof val === "string" ? val : "";
}

/**
 * Extracts normalized Customer Name, Email, Phone, and Shipping Address
 * with fallback to shipping_address JSON fields.
 */
export function extractOrderContactAndAddress(order: Record<string, unknown>): ExtractedOrderContact {
  const addr = parseAddressJson(order?.shipping_address);
  const countryRaw = strVal(order?.country);
  const isIndia =
    countryRaw.toLowerCase() === "india" || order?.currency === "INR";

  const firstLast = `${strVal(order?.customer_first_name)} ${strVal(order?.customer_last_name)}`.trim();
  const jsonFirstLast = `${addr.firstName || addr.first_name || ""} ${addr.lastName || addr.last_name || ""}`.trim();
  const fullName =
    firstLast ||
    strVal(order?.customer_name).trim() ||
    jsonFirstLast ||
    "—";

  const email = (strVal(order?.customer_email) || addr.email || "").trim();
  const phone = (strVal(order?.customer_phone) || addr.phone || "").trim();

  const line1 = (
    strVal(order?.shipping_address_line1) ||
    addr.address_line1 ||
    addr.address ||
    addr.line1 ||
    ""
  ).trim();
  const line2 = (
    strVal(order?.shipping_address_line2) ||
    addr.address_line2 ||
    addr.line2 ||
    ""
  ).trim();
  const city = (strVal(order?.shipping_city) || addr.city || addr.town || strVal(order?.city) || "").trim();
  const state = (strVal(order?.shipping_state) || addr.state || addr.province || strVal(order?.state) || "").trim();
  const postcode = (strVal(order?.shipping_postcode) || addr.postcode || addr.pincode || "").trim();
  const country = (
    strVal(order?.shipping_country) ||
    addr.country ||
    (isIndia ? "India" : "Australia")
  ).trim();

  const streetPart = [line1, line2].filter(Boolean).join(", ");
  const cityStatePost = [
    [city, state].filter(Boolean).join(", "),
    postcode,
  ]
    .filter(Boolean)
    .join(" ");

  const formattedAddress = [streetPart, cityStatePost, country]
    .filter(Boolean)
    .join(", ");

  const formattedSummary = [
    `Name: ${fullName}`,
    email ? `Email: ${email}` : null,
    phone ? `Phone: ${phone}` : null,
    formattedAddress ? `Address: ${formattedAddress}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    fullName,
    email,
    phone,
    line1,
    line2,
    city,
    state,
    postcode,
    country,
    formattedAddress,
    formattedSummary,
  };
}

/**
 * Forces browser Ctrl+C / right-click Copy inside admin customer/address blocks
 * to write pure plain text without HTML font-family / size / color tags.
 */
export function handlePlainTextCopy(e: React.ClipboardEvent<HTMLElement>): void {
  if (typeof window === "undefined") return;
  const selected = window.getSelection()?.toString();
  if (!selected) return;
  e.clipboardData.setData("text/plain", selected);
  e.preventDefault();
}

/**
 * Copies a string as pure plain text to the clipboard and notifies the admin.
 */
export async function copyPlainText(value: string, label: string): Promise<void> {
  if (!value) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
    } else {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    toast({ title: `Copied ${label}`, description: value });
  } catch {
    toast({
      title: "Copy failed",
      description: "Please select the text and press Ctrl+C.",
      variant: "destructive",
    });
  }
}

