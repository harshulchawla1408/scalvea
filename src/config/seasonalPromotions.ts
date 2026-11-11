/**
 * seasonalPromotions.ts
 *
 * Centralized, reversible seasonal promotion configuration for Scalvea.
 * Supports:
 *   - Australia: Luxury Black Friday Sale (#151515, #D8BB86, #F8F6F2)
 *   - India: Premium Festive Season Sale (#671F33, #E6BC79, #FFF8F0)
 *
 * Strict country separation ensures Australian users only see Black Friday promotions
 * and Indian users only see Festive Season promotions.
 *
 * Reversibility: Setting `isActive: false` or letting the end date pass
 * instantly restores the default brand presentation with zero code removal.
 */

import { useMemo } from "react";
import { useCountry } from "@/contexts/CountryContext";

export interface SeasonalCampaignTheme {
  primary: string;       // Main theme color
  accent: string;        // Accent / gold color
  background: string;    // Warm background tint
  cardBg: string;        // Card background
  border: string;        // Subtle accent border
  badgeBg: string;       // Badge background
  badgeText: string;     // Badge text color
  pillBg: string;        // Announcement pill bg
  pillText: string;      // Announcement pill text
}

export interface SeasonalCampaign {
  id: "AU_BLACK_FRIDAY" | "IN_FESTIVE_SALE";
  market: "AU" | "IN";
  campaignName: string;
  campaignHeading: string;
  supportingCopy: string;
  announcementText: string;
  badgeText: string;
  editLabel: string;
  theme: SeasonalCampaignTheme;
  pdpOffer: {
    title: string;
    description: string;
    bulletPoints: string[];
  };
  shopBadge: string;
  bundleHighlight: {
    heading: string;
    subheading: string;
    badge: string;
  };
  cartOfferText: string;
  startDate: string; // ISO-8601
  endDate: string;   // ISO-8601
  isActive: boolean;
}

// ─── Centralized Campaigns Definition ─────────────────────────────────────────

export const SEASONAL_CAMPAIGNS: Record<"AU" | "IN", SeasonalCampaign> = {
  AU: {
    id: "AU_BLACK_FRIDAY",
    market: "AU",
    campaignName: "Black Friday Sale",
    campaignHeading: "BLACK FRIDAY IS LIVE",
    supportingCopy: "Your Scalp Care Essentials. Better Value.",
    announcementText: "BLACK FRIDAY IS LIVE · 2 FOR A$69 · 3 FOR A$100 · FREE DELIVERY",
    badgeText: "BLACK FRIDAY IS LIVE",
    editLabel: "BLACK FRIDAY EDIT",
    shopBadge: "BLACK FRIDAY",
    theme: {
      primary: "#151515",     // Matte Black
      accent: "#D8BB86",      // Champagne Gold
      background: "#F8F6F2",  // Warm Ivory
      cardBg: "#FFFFFF",
      border: "#EADCC3",      // Soft Champagne Gold Border
      badgeBg: "#151515",
      badgeText: "#D8BB86",
      pillBg: "#1E1E1E",
      pillText: "#FAF6F0",
    },
    pdpOffer: {
      title: "BLACK FRIDAY OFFER",
      description: "A$34.50 per serum · 2 for A$69 · 3 for A$100",
      bulletPoints: [
        "Single Serum: A$34.50 (Regular A$40.00 — Save A$5.50)",
        "Buy 2 Serums: A$69.00 + Free Australian Delivery",
        "Buy 3 Serums: Flat A$100.00 + Free Australian Delivery",
      ],
    },
    bundleHighlight: {
      heading: "Black Friday Routine Bundles",
      subheading: "Save up to A$20 with our 3-serum ritual. Includes complimentary Australian delivery.",
      badge: "LIMITED-TIME OFFER",
    },
    cartOfferText: "Black Friday Value: Add 2 for A$69 or 3 for A$100 with Free Delivery.",
    startDate: "2026-11-01T00:00:00Z",
    endDate: "2026-12-05T23:59:59Z",
    isActive: true, // Set to false to disable campaign instantly
  },
  IN: {
    id: "IN_FESTIVE_SALE",
    market: "IN",
    campaignName: "Festive Season Sale",
    campaignHeading: "FESTIVE SEASON SALE IS LIVE",
    supportingCopy: "A Little More Care. A Lot More Celebration.",
    announcementText: "FESTIVE SALE IS LIVE · 20% OFF · BUY 2 GET 1 FREE · FREE DELIVERY",
    badgeText: "FESTIVE SEASON SALE IS LIVE",
    editLabel: "FESTIVE EDIT",
    shopBadge: "FESTIVE EDIT",
    theme: {
      primary: "#671F33",     // Deep Burgundy
      accent: "#E6BC79",      // Antique Gold
      background: "#FFF8F0",  // Warm Cream
      cardBg: "#FFFFFF",
      border: "#EED7B8",      // Soft Antique Gold Border
      badgeBg: "#671F33",
      badgeText: "#FDF1DF",
      pillBg: "#501726",
      pillText: "#FFF8F0",
    },
    pdpOffer: {
      title: "FESTIVE SPECIAL",
      description: "20% OFF · Buy 2, Get 1 Scalp-5 FREE",
      bulletPoints: [
        "20% OFF any eligible serum",
        "Buy 2 Serums, Get 1 Scalp-5 Anti-Dandruff Serum FREE (Save ₹899)",
        "Complimentary Express Delivery on all orders across India",
      ],
    },
    bundleHighlight: {
      heading: "Festive Scalp Ritual",
      subheading: "Buy any 2 serums and receive a complimentary Scalp-5 Serum (₹899 value) + Free Delivery.",
      badge: "BUY 2, GET 1 FREE",
    },
    cartOfferText: "Festive Benefit: 20% OFF, or Buy 2 Get 1 Scalp-5 FREE with Free Delivery.",
    startDate: "2026-11-01T00:00:00Z",
    endDate: "2026-12-05T23:59:59Z",
    isActive: true, // Set to false to disable campaign instantly
  },
};

/**
 * Checks whether a campaign is currently live based on active status and date window.
 */
export function isCampaignActive(campaign: SeasonalCampaign): boolean {
  if (!campaign.isActive) return false;
  const now = Date.now();
  const start = new Date(campaign.startDate).getTime();
  const end = new Date(campaign.endDate).getTime();
  return now >= start && now <= end;
}

/**
 * Hook to retrieve the current market's active seasonal campaign.
 * Automatically aligns with CountryContext (`selectedCountry`).
 */
export function useSeasonalCampaign(): {
  campaign: SeasonalCampaign | null;
  isLive: boolean;
  market: "AU" | "IN";
} {
  const { selectedCountry } = useCountry();
  const market: "AU" | "IN" = selectedCountry === "india" ? "IN" : "AU";

  const { campaign, isLive } = useMemo(() => {
    const candidate = SEASONAL_CAMPAIGNS[market];
    const live = candidate ? isCampaignActive(candidate) : false;
    return {
      campaign: live ? candidate : null,
      isLive: live,
    };
  }, [market]);

  return { campaign, isLive, market };
}

