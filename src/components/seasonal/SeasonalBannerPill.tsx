import React from "react";
import { useSeasonalCampaign } from "@/config/seasonalPromotions";

interface SeasonalBannerPillProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export const SeasonalBannerPill: React.FC<SeasonalBannerPillProps> = ({
  className = "",
  size = "md",
}) => {
  const { campaign, isLive } = useSeasonalCampaign();

  if (!isLive || !campaign) return null;

  const isAU = campaign.market === "AU";

  // Sizing boosted by 20–30%: 12–13px font with refined letter spacing & generous padding
  const sizeClasses = {
    sm: "px-3.5 py-1 sm:px-4 sm:py-1.5 text-[11px] sm:text-[12px] tracking-[0.12em]",
    md: "px-4 py-1.5 sm:px-5 sm:py-2 text-[12px] sm:text-[13px] tracking-[0.14em]",
    lg: "px-5 py-2 sm:px-6 sm:py-2.5 text-[12.5px] sm:text-[13.5px] tracking-[0.15em]",
  }[size];

  return (
    <div
      role="status"
      aria-label={`${campaign.badgeText} Promotion`}
      className={`inline-flex items-center gap-2.5 rounded-full font-mono uppercase font-bold select-none transition-all duration-300 shadow-xs animate-fade-rise ${
        isAU ? "animate-border-gleam-au" : "animate-border-gleam-in"
      } ${sizeClasses} ${className}`}
      style={{
        backgroundColor: campaign.theme.primary,
        color: isAU ? campaign.theme.accent : "#FFF8F0",
      }}
    >
      {/* Glowing Pulsing Gold Indicator */}
      <span
        className={`w-2 h-2 rounded-full shrink-0 ${
          isAU ? "animate-gold-pulse bg-[#D8BB86]" : "animate-festive-pulse bg-[#E6BC79]"
        }`}
        aria-hidden="true"
      />

      {/* Pill Text */}
      <span className="leading-none pt-px">{campaign.badgeText}</span>
    </div>
  );
};

export default SeasonalBannerPill;
