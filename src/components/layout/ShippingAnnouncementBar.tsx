import React, { useEffect, useMemo, useState } from "react";
import { useCountry } from "@/contexts/CountryContext";
import { useSeasonalCampaign } from "@/config/seasonalPromotions";
import { Truck, Sparkles } from "lucide-react";

interface ShippingAnnouncementBarProps {
  className?: string;
  variant?: "header" | "inline";
}

interface TextSegment {
  text: string;
  className: string;
}

const TYPING_SPEED_MS = 38;
const PAUSE_AFTER_TYPED_MS = 3800;

export const ShippingAnnouncementBar: React.FC<ShippingAnnouncementBarProps> = ({
  className = "",
  variant = "header",
}) => {
  const { selectedCountry } = useCountry();
  const { campaign, isLive } = useSeasonalCampaign();
  const isIndia = selectedCountry === "india";

  const flagUrl = isIndia ? "/flags/in.png" : "/flags/au.png";
  const flagAlt = isIndia ? "India" : "Australia";
  const isHeader = variant === "header";
  const isSeasonalLive = Boolean(isLive && campaign);
  const isAU = isSeasonalLive ? campaign!.market === "AU" : !isIndia;

  const segments: TextSegment[] = useMemo(() => {
    if (!isSeasonalLive) {
      return [
        {
          text: isIndia
            ? "Free Delivery Across India"
            : "Free Australia-Wide Shipping on Orders A$60+",
          className: "font-semibold text-white tracking-normal",
        },
      ];
    }

    if (isAU) {
      return [
        { text: "BLACK FRIDAY IS LIVE", className: "text-[#FAF8F5]" },
        { text: " · ", className: "text-[#D8BB86]/50" },
        { text: "2 FOR A$69", className: "text-[#D8BB86] font-bold" },
        { text: " · ", className: "text-[#D8BB86]/50" },
        { text: "3 FOR A$100", className: "text-[#D8BB86] font-bold" },
        { text: " · ", className: "text-[#D8BB86]/50" },
        { text: "FREE DELIVERY", className: "text-[#D8BB86] font-bold" },
      ];
    }

    return [
      { text: "FESTIVE SALE IS LIVE", className: "text-[#FFF8F0]" },
      { text: " · ", className: "text-[#E6BC79]/50" },
      { text: "20% OFF", className: "text-[#E6BC79] font-bold" },
      { text: " · ", className: "text-[#E6BC79]/50" },
      { text: "BUY 2 GET 1 FREE", className: "text-[#E6BC79] font-bold" },
      { text: " · ", className: "text-[#E6BC79]/50" },
      { text: "FREE DELIVERY", className: "text-[#E6BC79] font-bold" },
    ];
  }, [isSeasonalLive, isAU, isIndia]);

  const fullText = useMemo(() => segments.map((s) => s.text).join(""), [segments]);
  const totalChars = fullText.length;

  // Initialize to fullText.length so SSR renders the complete message with zero CLS
  const [visibleChars, setVisibleChars] = useState<number>(totalChars);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisibleChars(totalChars);
      return;
    }

    let isCancelled = false;
    let charTimer: ReturnType<typeof setTimeout> | null = null;
    let loopTimer: ReturnType<typeof setTimeout> | null = null;

    const runCycle = () => {
      if (isCancelled) return;
      let count = 0;
      setVisibleChars(0);

      const step = () => {
        if (isCancelled) return;
        count += 1;
        setVisibleChars(count);
        if (count < totalChars) {
          charTimer = setTimeout(step, TYPING_SPEED_MS);
        } else {
          loopTimer = setTimeout(runCycle, PAUSE_AFTER_TYPED_MS);
        }
      };

      charTimer = setTimeout(step, 180);
    };

    runCycle();

    return () => {
      isCancelled = true;
      if (charTimer) clearTimeout(charTimer);
      if (loopTimer) clearTimeout(loopTimer);
    };
  }, [totalChars, fullText]);

  const renderTypedSegments = (limit: number) => {
    let remaining = limit;
    return segments.map((seg, idx) => {
      if (remaining <= 0) return null;
      const slice = seg.text.slice(0, remaining);
      remaining -= slice.length;
      return (
        <span key={idx} className={seg.className}>
          {slice}
        </span>
      );
    });
  };

  const renderFullSegments = () =>
    segments.map((seg, idx) => (
      <span key={idx} className={seg.className}>
        {seg.text}
      </span>
    ));

  if (!isSeasonalLive) {
    return (
      <div
        role="region"
        aria-label="Shipping announcement"
        className={`bg-black text-white border-t border-neutral-800/80 py-2 px-3 text-center select-none shadow-xs overflow-hidden min-h-[40px] flex items-center justify-center transition-colors duration-300 ${
          isHeader ? "relative z-30" : ""
        } ${className}`}
      >
        <div className="max-w-7xl w-full mx-auto flex items-center justify-center text-[11px] sm:text-[13px] font-medium tracking-wide">
          <div className="text-neutral-200 flex items-center justify-center gap-1.5 sm:gap-2">
            <Truck className="size-3.5 sm:size-4 text-white shrink-0 stroke-[1.75]" />
            <div className="relative inline-flex items-center justify-center text-center leading-snug">
              {/* Invisible sizer locks exact height across desktop/mobile so typing causes zero CLS */}
              <span className="invisible pointer-events-none" aria-hidden="true">
                {renderFullSegments()}
              </span>
              <span className="sr-only">{fullText}</span>
              <span
                className="absolute inset-0 flex items-center justify-center text-center"
                aria-hidden="true"
              >
                <span>
                  {renderTypedSegments(visibleChars)}
                  <span
                    className="inline-block w-[1.5px] h-[0.95em] bg-white/80 align-middle ml-0.5 animate-typing-caret"
                    aria-hidden="true"
                  />
                </span>
              </span>
            </div>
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
  }

  const accentColor = campaign!.theme.accent;

  return (
    <div
      role="banner"
      aria-label={`${campaign!.campaignName} Live Announcement`}
      className={`relative select-none overflow-hidden transition-colors duration-300 flex items-center justify-center shadow-xs border-y ${
        isAU
          ? "bg-[#151515] border-[#2B2519] text-[#FAF8F5]"
          : "bg-[#671F33] border-[#82273F] text-[#FFF8F0]"
      } min-h-[42px] sm:min-h-[44px] lg:min-h-[46px] py-1.5 sm:py-2 px-2.5 sm:px-4 ${
        isHeader ? "relative z-30" : ""
      } ${className}`}
    >
      {/* 1. Subtle Animated Shimmer Passing Across (Every 7s) */}
      <div className="animate-promo-shimmer" aria-hidden="true" />

      {/* 2. Content Row */}
      <div className="relative z-10 max-w-7xl w-full mx-auto flex items-center justify-center">
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 max-w-full">
          {/* Pulsing Gold Indicator Dot */}
          <span
            className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0 ${
              isAU ? "animate-gold-pulse bg-[#D8BB86]" : "animate-festive-pulse bg-[#E6BC79]"
            }`}
            aria-hidden="true"
          />

          {/* Sparkles Icon */}
          <Sparkles
            className="inline-block size-3 sm:size-3.5 shrink-0"
            style={{ color: accentColor }}
            strokeWidth={2}
            aria-hidden="true"
          />

          {/* Responsive Typing Text Container (zero CLS via invisible sizer) */}
          <div className="relative inline-flex items-center justify-center text-[10.5px] xs:text-[11px] sm:text-[13px] md:text-[13.5px] lg:text-[14px] font-semibold tracking-[0.03em] sm:tracking-[0.06em] uppercase text-center leading-snug">
            <span className="invisible pointer-events-none" aria-hidden="true">
              {renderFullSegments()}
            </span>
            <span className="sr-only">{fullText}</span>
            <span
              className="absolute inset-0 flex items-center justify-center text-center"
              aria-hidden="true"
            >
              <span>
                {renderTypedSegments(visibleChars)}
                <span
                  className={`inline-block w-[1.5px] h-[0.95em] align-middle ml-0.5 animate-typing-caret ${
                    isAU ? "bg-[#D8BB86]" : "bg-[#E6BC79]"
                  }`}
                />
              </span>
            </span>
          </div>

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
