import React from "react";
import { useSeasonalCampaign } from "@/config/seasonalPromotions";
import { Sparkles, Check } from "lucide-react";

interface SeasonalPdpOfferProps {
  className?: string;
}

export const SeasonalPdpOffer: React.FC<SeasonalPdpOfferProps> = ({
  className = "",
}) => {
  const { campaign, isLive } = useSeasonalCampaign();

  if (!isLive || !campaign) return null;

  const isAU = campaign.market === "AU";

  return (
    <div
      role="region"
      aria-label={`${campaign.campaignName} Special Offer`}
      className={`rounded-2xl border-2 p-4 sm:p-4.5 my-3.5 transition-all select-none shadow-2xs ${
        isAU ? "animate-border-gleam-au" : "animate-border-gleam-in"
      } ${className}`}
      style={{
        backgroundColor: campaign.theme.background,
        borderColor: campaign.theme.border,
      }}
    >
      {/* Title & Badge */}
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <div className="flex items-center gap-2">
          {/* Pulsing indicator dot */}
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isAU ? "animate-gold-pulse bg-[#D8BB86]" : "animate-festive-pulse bg-[#E6BC79]"
            }`}
            aria-hidden="true"
          />
          <Sparkles
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: campaign.theme.accent }}
          />
          <span
            className="text-xs sm:text-[13px] font-mono font-bold tracking-[0.16em] uppercase"
            style={{ color: campaign.theme.primary }}
          >
            {campaign.pdpOffer.title}
          </span>
        </div>
        <span
          className="text-[10px] font-mono tracking-widest px-2.5 py-0.5 rounded-full font-bold uppercase shadow-2xs"
          style={{
            backgroundColor: campaign.theme.primary,
            color: isAU ? campaign.theme.accent : "#FFF8F0",
          }}
        >
          {isAU ? "BLACK FRIDAY EDIT" : "FESTIVE EDIT"}
        </span>
      </div>

      {/* Main Pitch */}
      <p
        className="text-[13px] sm:text-sm font-body font-semibold tracking-tight mb-2.5"
        style={{ color: campaign.theme.primary }}
      >
        {campaign.pdpOffer.description}
      </p>

      {/* Value Points */}
      <div className="space-y-1.5 pt-2 border-t border-neutral-200/70">
        {campaign.pdpOffer.bulletPoints.map((point, idx) => (
          <div key={idx} className="flex items-center gap-2 text-[11.5px] sm:text-xs font-body text-neutral-800">
            <Check
              className="w-3.5 h-3.5 shrink-0 stroke-[2.5]"
              style={{ color: isAU ? "#B8860B" : campaign.theme.primary }}
            />
            <span className="font-medium">{point}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SeasonalPdpOffer;
