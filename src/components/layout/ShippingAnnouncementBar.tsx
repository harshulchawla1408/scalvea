import React from "react";
import { useCountry } from "@/contexts/CountryContext";
import { useSeasonalCampaign } from "@/config/seasonalPromotions";
import { Truck, Sparkles } from "lucide-react";

interface ShippingAnnouncementBarProps {
  className?: string;
  variant?: "header" | "inline";
}

export const ShippingAnnouncementBar: React.FC<ShippingAnnouncementBarProps> = ({
  className = "",
  variant = "header",
}) => {
  const { selectedCountry } = useCountry();
  const { campaign, isLive } = useSeasonalCampaign();
  const isIndia = selectedCountry === "india";

  const flagUrl = isIndia ? "/flags/in.png" : "/flags/au.png";
  const flagAlt = isIndia ? "India" : "Australia";

  const standardMessage = isIndia
    ? "Free Delivery Across India"
    : "Free Australia-Wide Shipping on Orders A$60+";

  // Base positioning: relative in flow, or sticky/absolute when requested
  const isHeader = variant === "header";

  if (!isLive || !campaign) {
    // Standard Non-Sale Bar
    return (
      <div
        className={`bg-black text-white border-t border-neutral-800/80 py-2.5 px-3 text-center select-none shadow-xs overflow-hidden min-h-[40px] flex items-center justify-center transition-colors duration-300 ${
          isHeader ? "relative z-30" : ""
        } ${className}`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-center text-xs sm:text-[13px] font-medium tracking-wide">
          <div className="text-neutral-200 flex items-center justify-center gap-2">
            <Truck className="size-3.5 sm:size-4 text-white shrink-0 stroke-[1.75]" />
            <span className="font-semibold text-white tracking-normal">{standardMessage}</span>
            <img
              src={flagUrl}
              alt={flagAlt}
              width="16"
              height="12"
              className="w-3.5 sm:w-4 h-auto rounded-[2px] shadow-xs ml-1 inline-block shrink-0"
            />
          </div>
        </div>
      </div>
    );
  }

  // Active Seasonal Sale Announcement Bar
  const isAU = campaign.market === "AU";
  const accentColor = campaign.theme.accent;

  return (
    <div
      role="banner"
      aria-label={`${campaign.campaignName} Live Announcement`}
      className={`relative select-none overflow-hidden transition-colors duration-300 flex items-center justify-center shadow-xs border-y ${
        isAU
          ? "bg-[#151515] border-[#2B2519] text-[#FAF8F5]"
          : "bg-[#671F33] border-[#82273F] text-[#FFF8F0]"
      } min-h-[44px] md:min-h-[46px] lg:min-h-[48px] py-2 px-3 sm:px-4 ${
        isHeader ? "relative z-30" : ""
      } ${className}`}
    >
      {/* 1. Subtle Animated Shimmer Passing Across (Every 7s) */}
      <div className="animate-promo-shimmer" aria-hidden="true" />

      {/* 2. Content Row */}
      <div className="relative z-10 max-w-7xl mx-auto flex items-center justify-center">
        <div className="flex items-center justify-center gap-2">
          {/* Pulsing Gold Indicator Dot */}
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isAU ? "animate-gold-pulse bg-[#D8BB86]" : "animate-festive-pulse bg-[#E6BC79]"
            }`}
            aria-hidden="true"
          />

          {/* Sparkles Icon (Desktop only for extra luxury touch) */}
          <Sparkles
            className="hidden md:inline-block size-3.5 shrink-0"
            style={{ color: accentColor }}
            strokeWidth={2}
            aria-hidden="true"
          />

          {/* Desktop Single-Line Segmented Text (13-14px) */}
          {isAU ? (
            <div className="hidden sm:inline-flex items-center gap-1.5 md:gap-2 text-[12.5px] sm:text-[13px] md:text-[13.5px] lg:text-[14px] font-semibold tracking-[0.06em] uppercase">
              <span className="text-[#FAF8F5]">BLACK FRIDAY IS LIVE</span>
              <span className="text-[#D8BB86]/50">·</span>
              <span className="text-[#D8BB86] font-bold">2 FOR A$69</span>
              <span className="text-[#D8BB86]/50">·</span>
              <span className="text-[#D8BB86] font-bold">3 FOR A$100</span>
              <span className="text-[#D8BB86]/50">·</span>
              <span className="text-[#D8BB86] font-bold">FREE DELIVERY</span>
            </div>
          ) : (
            <div className="hidden sm:inline-flex items-center gap-1.5 md:gap-2 text-[12.5px] sm:text-[13px] md:text-[13.5px] lg:text-[14px] font-semibold tracking-[0.06em] uppercase">
              <span className="text-[#FFF8F0]">FESTIVE SALE IS LIVE</span>
              <span className="text-[#E6BC79]/50">·</span>
              <span className="text-[#E6BC79] font-bold">20% OFF</span>
              <span className="text-[#E6BC79]/50">·</span>
              <span className="text-[#E6BC79] font-bold">BUY 2 GET 1 FREE</span>
              <span className="text-[#E6BC79]/50">·</span>
              <span className="text-[#E6BC79] font-bold">FREE DELIVERY</span>
            </div>
          )}

          {/* Mobile Clean-Wrapped Segmented Text (No clipping, completely readable) */}
          {isAU ? (
            <div className="inline-flex sm:hidden flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-[11px] xs:text-[11.5px] font-semibold tracking-[0.04em] uppercase text-center leading-snug">
              <span className="text-[#FAF8F5]">BLACK FRIDAY IS LIVE</span>
              <span className="text-[#D8BB86]/50">·</span>
              <span className="text-[#D8BB86] font-bold">2 FOR A$69</span>
              <span className="text-[#D8BB86]/50">·</span>
              <span className="text-[#D8BB86] font-bold">3 FOR A$100</span>
              <span className="text-[#D8BB86]/50">·</span>
              <span className="text-[#D8BB86] font-bold">FREE DELIVERY</span>
            </div>
          ) : (
            <div className="inline-flex sm:hidden flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-[11px] xs:text-[11.5px] font-semibold tracking-[0.04em] uppercase text-center leading-snug">
              <span className="text-[#FFF8F0]">FESTIVE SALE IS LIVE</span>
              <span className="text-[#E6BC79]/50">·</span>
              <span className="text-[#E6BC79] font-bold">20% OFF</span>
              <span className="text-[#E6BC79]/50">·</span>
              <span className="text-[#E6BC79] font-bold">BUY 2 GET 1 FREE</span>
              <span className="text-[#E6BC79]/50">·</span>
              <span className="text-[#E6BC79] font-bold">FREE DELIVERY</span>
            </div>
          )}

          {/* Market Flag with explicit dimensions */}
          <img
            src={flagUrl}
            alt={flagAlt}
            width="16"
            height="12"
            className="w-3.5 sm:w-4 h-auto rounded-[2px] shadow-xs ml-0.5 inline-block shrink-0"
          />
        </div>
      </div>
    </div>
  );
};

export default ShippingAnnouncementBar;
