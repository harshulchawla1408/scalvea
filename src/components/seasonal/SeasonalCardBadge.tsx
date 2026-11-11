import React from "react";
import { useSeasonalCampaign } from "@/config/seasonalPromotions";

interface SeasonalCardBadgeProps {
  className?: string;
  variant?: "pill" | "tag";
}

export const SeasonalCardBadge: React.FC<SeasonalCardBadgeProps> = ({
  className = "",
  variant = "pill",
}) => {
  const { campaign, isLive } = useSeasonalCampaign();

  if (!isLive || !campaign) return null;

  if (variant === "tag") {
    return (
      <span
        className={`inline-block px-2 py-0.5 rounded text-[8.5px] font-mono tracking-[0.16em] uppercase font-semibold ${className}`}
        style={{
          backgroundColor: campaign.theme.badgeBg,
          color: campaign.theme.badgeText,
          border: `1px solid ${campaign.theme.accent}35`,
        }}
      >
        {campaign.editLabel}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-mono tracking-[0.16em] uppercase font-medium shadow-2xs ${className}`}
      style={{
        backgroundColor: campaign.theme.primary,
        color: campaign.theme.accent,
        border: `1px solid ${campaign.theme.accent}40`,
      }}
    >
      <span
        className="w-1 h-1 rounded-full"
        style={{ backgroundColor: campaign.theme.accent }}
      />
      <span>{campaign.editLabel}</span>
    </span>
  );
};

