import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useCart } from "@/contexts/CartContext";
import { useCountry } from "@/contexts/CountryContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useSEO } from "@/hooks/useSEO";
import { useProducts } from "@/hooks/useProducts";
import {
  Lock,
  ShieldCheck,
  Truck,
  Package,
  Zap,
  Gift,
  Plus,
  Star,
  BadgePercent,
  ShoppingBag,
  Sparkles,
  Check,
  ChevronRight,
  ArrowLeft,
  Edit2,
} from "lucide-react";
import { trackInitiateCheckout, getMetaCookie } from "@/lib/metaPixel";
import { trackGtmBeginCheckout } from "@/lib/gtm";
import { useSeasonalCampaign } from "@/config/seasonalPromotions";
import prod1 from "@/assets/prod1.webp";
import prod2 from "@/assets/prod2.webp";
import paytmSvg from "@/assets/paytm.svg";
import bhimSvg from "@/assets/bhim.svg";
import phonepeSvg from "@/assets/phonepe.svg";
import rupaySvg from "@/assets/rupay.svg";
import visaSvg from "@/assets/visa.svg";
import cardSvg from "@/assets/card.svg";
import codSvg from "@/assets/cod.svg";
import applepaySlug from "@/assets/applepay.svg";

// ─── Constants ────────────────────────────────────────────────────────────────

const AUSTRALIA_STATES = [
  "New South Wales (NSW)",
  "Victoria (VIC)",
  "Queensland (QLD)",
  "Western Australia (WA)",
  "South Australia (SA)",
  "Tasmania (TAS)",
  "Australian Capital Territory (ACT)",
  "Northern Territory (NT)",
];

// Scalp-5 static config — update productId once confirmed in DB
const SCALP5_CONFIG = {
  productId: "scalp-5-anti-dandruff",
  name: "Scalp-5 Anti-Dandruff Hair Serum",
  price_inr: 899,
  price_aud: 34.50,
  price_usd: 0,
  image: prod2,
};

// Follicle 8 Hair Growth Serum static config for recommendations
const FOLLICLE8_CONFIG = {
  productId: "1",
  name: "Follicle 8 Hair Growth Serum",
  price_inr: 999,
  price_aud: 34.50,
  price_usd: 0,
  image: prod1,
};

// Always resolve official packaging assets for Follicle 8 and Scalp-5
const getItemImage = (item: { productId?: string; name?: string; image?: string }) => {
  const name = (item.name || "").toLowerCase();
  const id = (item.productId || "").toLowerCase();
  if (id.includes("scalp") || name.includes("scalp") || name.includes("dandruff")) {
    return prod2;
  }
  if (id === "1" || id.includes("follicle") || name.includes("follicle") || name.includes("growth")) {
    return prod1;
  }
  return item.image || prod1;
};

// Product ID sets for bidirectional recommendations
const FOLLICLE8_PRODUCT_IDS = ["1"];
const SCALP5_PRODUCT_IDS = ["scalp-5-anti-dandruff"];

// ─── Sub-components ──────────────────────────────────────────────────────────

/** India — Festive Season Special Offer cards (Pure UI showcase; discounts managed by Shiprocket checkout) */
const IndiaOfferCards = ({ 
  onAddSerum, 
  onAddScalp5, 
  totalItems, 
  hasScalp5,
}: { 
  onAddSerum: () => void; 
  onAddScalp5: () => void; 
  totalItems: number; 
  hasScalp5: boolean; 
}) => {
  const isQualified = totalItems >= 3 && hasScalp5;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#671F33]">
          Festive Season Special Offers
        </p>
        <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          Applied at Shiprocket checkout
        </span>
      </div>

      {/* 1. 20% OFF Card */}
      <div className="relative overflow-hidden rounded-xl border-2 border-[#E6BC79]/60 bg-gradient-to-r from-[#FFF8F0] to-[#FAF3EA] transition-all p-4">
        <div className="absolute top-0 left-0 w-1 h-full rounded-l-xl bg-[#671F33]" />
        <div className="pl-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center bg-[#F4E5D0]">
              <BadgePercent className="w-5 h-5 text-[#671F33]" strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-mono text-base font-extrabold text-[#671F33] tracking-widest">20% OFF</span>
                <span className="text-xs font-bold text-neutral-900 uppercase tracking-wide">— ALL SERUMS</span>
              </div>
              <p className="text-[11px] text-neutral-600 font-light mt-0.5">
                Eligible festive discount calculated automatically during Shiprocket checkout.
              </p>
            </div>
          </div>
          <span className="text-[9px] font-extrabold tracking-wider bg-[#671F33] text-white px-2 py-1 rounded-full uppercase">
            ACTIVE
          </span>
        </div>
      </div>

      {/* 2. BUY 2 GET 1 SCALP-5 SERUM FREE Card */}
      <div
        className={`relative overflow-hidden rounded-xl border-2 transition-all p-4 ${
          isQualified
            ? "border-emerald-500/80 bg-gradient-to-r from-[#eef9f1] to-[#f5fbf7]"
            : "border-[#E6BC79]/60 bg-gradient-to-r from-[#FFF8F0] to-[#FAF3EA]"
        }`}
      >
        <div
          className="absolute top-0 left-0 w-1 h-full rounded-l-xl"
          style={{ backgroundColor: isQualified ? "#10b981" : "#671F33" }}
        />
        <div className="pl-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
                isQualified ? "bg-emerald-600 text-white" : "bg-[#F4E5D0] text-[#671F33]"
              }`}
            >
              <Gift className="w-5 h-5" strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1 flex-wrap">
                <span className="text-xs font-extrabold text-neutral-900 uppercase tracking-wide">
                  Buy 2 Get 1 Scalp-5 Serum Free
                </span>
                {isQualified && (
                  <span className="text-[9px] font-extrabold tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full uppercase">
                    QUALIFIED
                  </span>
                )}
              </div>
              <p className="text-[11px] text-neutral-600 mt-0.5 font-light">
                Add any 3 Scalvea serums (incl. Scalp-5) — get 1 Scalp-5 FREE (Save ₹899).
              </p>
              {isQualified ? (
                <p className="text-[11px] text-emerald-700 mt-1 font-medium flex items-center gap-1">
                  ✓ 1 Scalp-5 FREE (-₹899) applied to your order
                </p>
              ) : totalItems >= 3 && !hasScalp5 ? (
                <p className="text-[11px] text-amber-800 mt-1 font-medium">
                  Add Scalp-5 Anti Dandruff Serum to unlock your FREE gift
                </p>
              ) : (
                <p className="text-[11px] text-emerald-700 mt-1 font-medium">
                  {totalItems === 2
                    ? "Add 1 more serum to unlock your FREE Scalp-5"
                    : `Add ${Math.max(1, 3 - totalItems)} more serums to unlock your FREE Scalp-5`}
                </p>
              )}
            </div>
          </div>
          {!isQualified && (
            <button
              type="button"
              onClick={totalItems >= 3 && !hasScalp5 ? onAddScalp5 : (!hasScalp5 ? onAddScalp5 : onAddSerum)}
              className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#671F33] text-white text-[11px] font-bold uppercase tracking-wider hover:bg-[#501726] transition-colors active:scale-[0.98]"
            >
              <Plus className="w-3 h-3" /> {!hasScalp5 ? "Add Scalp-5 to Qualify" : "Add Another Serum"}
            </button>
          )}
        </div>
      </div>

      <p className="text-[10px] text-neutral-500 font-light text-center tracking-widest uppercase">
        Festive offers managed & verified automatically via Shiprocket checkout.
      </p>
    </div>
  );
};

/** India — Partial COD visual badge */
const PartialCodBadge = () => (
  <div className="rounded-xl border border-[#e0e0e0] bg-white p-4">
    <div className="flex items-center gap-3">
      <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-[#f5f5f5] flex items-center justify-center">
        <Package className="w-4.5 h-4.5 text-foreground" strokeWidth={1.8} />
      </div>
      <div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold tracking-[0.08em] uppercase text-foreground">
            Partial COD Available
          </span>
          <span className="px-1.5 py-0.5 text-[9px] font-bold tracking-wider bg-foreground text-background rounded uppercase">
            TRUSTED
          </span>
        </div>
        <p className="text-[11px] text-muted-foreground font-light mt-0.5">
          Pay <span className="font-semibold text-foreground">₹249 now</span> · Pay the remaining amount on delivery
        </p>
      </div>
    </div>
  </div>
);

/** India — Payment method visual trust strip using real SVG assets */
const INDIA_PAYMENT_METHODS = [
  { src: paytmSvg,  alt: "Paytm",    label: "Paytm" },
  { src: bhimSvg,   alt: "BHIM UPI", label: "BHIM UPI" },
  { src: phonepeSvg,alt: "PhonePe",  label: "PhonePe" },
  { src: visaSvg,   alt: "Visa",     label: "Visa" },
  { src: rupaySvg,  alt: "RuPay",    label: "RuPay" },
  { src: cardSvg,   alt: "Cards",    label: "Cards / EMI" },
  { src: codSvg,    alt: "COD",      label: "COD" },
] as const;

const IndiaPaymentTrustStrip = () => (
  <div className="rounded-xl border border-[#e8e8e8] bg-white p-4">
    <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-muted-foreground mb-3">
      We Accept
    </p>
    {/* GPay inline since we don't have a separate asset */}
    <div className="flex flex-wrap items-center gap-2">
      {/* GPay — inline SVG wordmark (no asset available) */}
      <div className="h-8 px-2.5 flex items-center justify-center rounded-lg border border-[#eaeaea] bg-[#fafafa] text-[12px] font-black text-[#1a73e8] tracking-tight select-none">
        G<span className="text-[#ea4335]">P</span><span className="text-[#fbbc05]">a</span><span className="text-[#34a853]">y</span>
      </div>
      {INDIA_PAYMENT_METHODS.map(({ src, alt, label }) => (
        <div
          key={alt}
          title={label}
          className="h-8 w-12 flex items-center justify-center rounded-lg border border-[#eaeaea] bg-[#fafafa] overflow-hidden p-1"
        >
          <img src={src} alt={alt} className="max-h-full max-w-full object-contain" />
        </div>
      ))}
    </div>
    <p className="text-[10px] text-muted-foreground/70 font-light mt-3 tracking-wide">
      Payments processed securely via Shiprocket
    </p>
  </div>
);

/** Shared — Trust indicators (country-aware) */
const TrustIndicators = ({ isIndia }: { isIndia: boolean }) => {
  const items = isIndia
    ? [
        { icon: <ShieldCheck className="w-3.5 h-3.5" />, label: "Secure Payments" },
        { icon: <Truck className="w-3.5 h-3.5" />, label: "Fast Delivery" },
        { icon: <Zap className="w-3.5 h-3.5" />, label: "Easy Checkout" },
        { icon: <Package className="w-3.5 h-3.5" />, label: "Order Protection" },
      ]
    : [
        { icon: <ShieldCheck className="w-3.5 h-3.5" />, label: "Secure Payment" },
        { icon: <Truck className="w-3.5 h-3.5" />, label: "Australia-Wide Delivery" },
        { icon: <Package className="w-3.5 h-3.5" />, label: "Carefully Packed" },
        { icon: <Zap className="w-3.5 h-3.5" />, label: "Easy Checkout" },
      ];

  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-[#ebebeb] bg-white text-[11px] font-medium text-foreground"
        >
          <span className="text-emerald-600 flex-shrink-0">{item.icon}</span>
          {item.label}
        </div>
      ))}
    </div>
  );
};

/** Shared — product recommendation card */
const ProductRecommendationCard = ({
  image,
  name,
  subtitle,
  price,
  label,
  onAdd,
}: {
  image: string;
  name: string;
  subtitle: string;
  price: string;
  label: string;
  onAdd: () => void;
}) => (
  <div className="mt-4 rounded-xl border border-[#e4d5c4] bg-gradient-to-r from-[#fdf9f5] to-[#fefbf7] p-4">
    <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#a07840] mb-3 flex items-center gap-1.5">
      <Star className="w-3 h-3" />
      {label}
    </p>
    <div className="flex gap-3 items-center">
      <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#e8ddd0] flex-shrink-0 bg-[#f5f0eb]">
        <img src={image} alt={name} className="w-full h-full object-cover" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-semibold text-foreground leading-snug">{name}</p>
        <p className="text-[10px] text-muted-foreground font-light mt-0.5">{subtitle}</p>
        <p className="text-sm font-bold text-foreground mt-1">{price}</p>
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="flex-shrink-0 flex items-center gap-1 px-3 py-2 rounded-lg bg-foreground text-background text-[11px] font-semibold tracking-[0.06em] uppercase transition-all hover:bg-foreground/85 active:scale-95"
      >
        <Plus className="w-3 h-3" />
        Add
      </button>
    </div>
  </div>
);

/** Australia — actionable bundle deal cards */
const AustraliaOfferCards = ({
  totalItems,
  onAddOne,
}: {
  totalItems: number;
  onAddOne: () => void;
}) => {
  const needForBundle2 = Math.max(0, 2 - totalItems);
  const needForBundle3 = Math.max(0, 3 - totalItems);
  const hasBuy2 = totalItems >= 2;
  const hasBuy3 = totalItems >= 3;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-neutral-900">
          Black Friday Bundle Deals
        </p>
        <span className="text-[9px] font-mono tracking-wider font-semibold text-[#D8BB86] bg-[#151515] px-2 py-0.5 rounded-full uppercase border border-[#D8BB86]/30">
          Black Friday Edit
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {/* BUY 2 */}
        <div
          className={`relative rounded-xl border-2 p-4 text-center transition-all ${
            hasBuy2
              ? "border-emerald-500 bg-gradient-to-br from-[#f0faf5] to-[#f6fcf8]"
              : "border-[#EADCC3] bg-[#FAF8F5]"
          }`}
        >
          {hasBuy2 && (
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="text-[9px] font-extrabold tracking-widest bg-emerald-600 text-white px-2 py-0.5 rounded-full uppercase">
                ✓ UNLOCKED
              </span>
            </div>
          )}
          <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#151515] mb-1">BUY 2</p>
          <p className="text-[26px] font-extrabold text-neutral-900 leading-none tracking-tight">A$69</p>
          <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200">
            <Truck className="w-3 h-3 text-emerald-600" />
            <span className="text-[10px] font-bold text-emerald-700">Free Delivery</span>
          </div>
          {!hasBuy2 && needForBundle2 > 0 && (
            <button
              type="button"
              onClick={onAddOne}
              className="mt-2.5 w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#151515] text-[#D8BB86] text-[10px] font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors active:scale-[0.98] border border-[#D8BB86]/30"
            >
              <Plus className="w-2.5 h-2.5" /> Add {needForBundle2} more
            </button>
          )}
        </div>

        {/* BUY 3 — BEST VALUE */}
        <div
          className={`relative rounded-xl border-2 p-4 text-center transition-all ${
            hasBuy3
              ? "border-emerald-500 bg-gradient-to-br from-[#f0faf5] to-[#f6fcf8]"
              : "border-[#D8BB86] bg-gradient-to-br from-[#FAF8F5] to-[#F4EFE6]"
          }`}
        >
          {hasBuy3 ? (
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="text-[9px] font-extrabold tracking-widest bg-emerald-600 text-white px-2 py-0.5 rounded-full uppercase">
                ✓ UNLOCKED
              </span>
            </div>
          ) : (
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="text-[9px] font-extrabold tracking-widest bg-[#151515] text-[#D8BB86] px-2.5 py-0.5 rounded-full uppercase border border-[#D8BB86]/40">
                BEST VALUE
              </span>
            </div>
          )}
          <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#151515] mb-1">BUY 3</p>
          <p className="text-[26px] font-extrabold text-neutral-900 leading-none tracking-tight">A$100</p>
          <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200">
            <Truck className="w-3 h-3 text-emerald-600" />
            <span className="text-[10px] font-bold text-emerald-700">Free Delivery</span>
          </div>
          {!hasBuy3 && needForBundle3 > 0 && (
            <button
              type="button"
              onClick={onAddOne}
              className="mt-2.5 w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#151515] text-[#D8BB86] text-[10px] font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors active:scale-[0.98] border border-[#D8BB86]/30"
            >
              <Plus className="w-2.5 h-2.5" /> Add {needForBundle3} more
            </button>
          )}
        </div>
      </div>
      <p className="text-[10px] text-neutral-500 font-light text-center tracking-widest uppercase">
        {hasBuy3
          ? "✓ Flat A$100 Black Friday bundle applied + Free Delivery"
          : hasBuy2
          ? "✓ Buy 2 deal active (A$69) — add 1 more for Buy 3 (A$100)!"
          : "Single serum A$34.50 (regular A$40) · Add 2+ for bundle pricing & free delivery"}
      </p>
    </div>
  );
};

// ─── Main Checkout Component ──────────────────────────────────────────────────

const Checkout = () => {
  useSEO({
    title: "Checkout",
    description: "Securely complete your purchase on Scalvea.",
    noindex: true,
  });

  const { items, total, rawTotal, bundleDiscount, addItem } = useCart();
  const { settings, currencyCode, market } = useCountry();
  const { user, loading: authLoading, isAdmin } = useAuth();
  const { products } = useProducts();
  const navigate = useNavigate();

  // Dynamic products and prices fetched from DB
  const dbScalp5 = products.find(
    (p) => p.slug?.includes("scalp") || p.name.toLowerCase().includes("scalp")
  );
  const dbFollicle8 = products.find(
    (p) => p.slug?.includes("follicle") || p.name.toLowerCase().includes("follicle")
  );

  const scalp5PriceInr = dbScalp5?.price_inr ?? 899;
  const scalp5PriceAud = dbScalp5?.price_aud ?? 34.50;
  const follicle8PriceInr = dbFollicle8?.price_inr ?? 999;
  const follicle8PriceAud = dbFollicle8?.price_aud ?? 34.50;
  const isIndia = settings?.country?.toLowerCase() === "india";

  useEffect(() => {
    if (!authLoading && !user && !isIndia) {
      try {
        sessionStorage.setItem("scalvea_buying_flow", "true");
        localStorage.setItem("scalvea_buying_flow", "true");
        sessionStorage.setItem("scalvea_auth_return_to", "/checkout");
        localStorage.setItem("scalvea_auth_return_to", "/checkout");
      } catch (_) {}
      navigate("/auth?returnTo=/checkout", { replace: true });
    }
  }, [authLoading, user, isIndia, navigate]);

  // If user lands on checkout after login but cart is empty, redirect to /cart
  useEffect(() => {
    if (!authLoading && user && items.length === 0) {
      navigate("/cart", { replace: true });
    }
  }, [authLoading, user, items.length, navigate]);

  // ── Coupon state & calculations ──
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount_percentage: number;
    discount_amount?: number;
    free_shipping?: boolean;
  } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isFreeTestShippingSelected, setIsFreeTestShippingSelected] = useState(true);

  // 1. Raw Subtotal before bundle or promo discounts
  const rawSubtotal = rawTotal;

  // 2. Bundle Savings
  const bundleSavings = bundleDiscount;

  // 3. Bundled Subtotal (subtotal after bundle deal)
  const bundledSubtotal = total;

  // 4. Coupon Discount (applied on top of bundled subtotal, never exceeds bundled subtotal)
  const is100PercentCoupon = appliedCoupon?.discount_percentage === 100 || appliedCoupon?.code === "ASHI100" || appliedCoupon?.code?.toUpperCase().startsWith("TEST");

  const couponDiscount = appliedCoupon
    ? (is100PercentCoupon
        ? bundledSubtotal
        : appliedCoupon.discount_amount && Number(appliedCoupon.discount_amount) > 0
        ? Math.min(bundledSubtotal, Number(appliedCoupon.discount_amount))
        : Math.round(bundledSubtotal * (Number(appliedCoupon.discount_percentage) / 100) * 100) / 100)
    : 0;

  // Backward compatibility alias
  const discountAmount = couponDiscount;

  // 5. Subtotal after all discounts
  const subtotalAfterDiscount = Math.max(0, bundledSubtotal - couponDiscount);

  // 6. Tax (GST is included in AU products, tax rate applied for IN if applicable)
  const taxRate = isIndia ? (settings?.tax_percentage || 0) / 100 : 0;
  const taxAmount = isIndia ? subtotalAfterDiscount * taxRate : 0;

  // 7. Shipping (AU threshold: A$60+ on subtotal after discount = Free, Standard: A$9.50)
  // For 100% test coupons (e.g. ASHI100), shipping is ALWAYS $0 by default so the test total is A$0.00
  const isCouponFreeShipping = Boolean(appliedCoupon?.free_shipping) || is100PercentCoupon;
  const showAdminTestShippingOption = Boolean(isAdmin) && is100PercentCoupon;

  let shippingAmount = 0;
  if (isIndia) {
    shippingAmount = 0;
  } else if (showAdminTestShippingOption) {
    shippingAmount = isFreeTestShippingSelected ? 0 : 9.50;
  } else if (isCouponFreeShipping) {
    shippingAmount = 0;
  } else if (subtotalAfterDiscount >= 60) {
    shippingAmount = 0;
  } else {
    shippingAmount = 9.50;
  }

  // 8. Grand Total (Final Total)
  const grandTotal = Math.max(0, subtotalAfterDiscount + taxAmount + shippingAmount);

  // GTM GA4: begin_checkout
  const beginCheckoutTracked = useRef(false);
  useEffect(() => {
    if (items.length > 0 && !beginCheckoutTracked.current) {
      beginCheckoutTracked.current = true;
      trackGtmBeginCheckout({
        items,
        total: grandTotal,
        currency: currencyCode,
        coupon: appliedCoupon?.code,
      });
    }
  }, [items, grandTotal, currencyCode, appliedCoupon?.code]);

  const [form, setForm] = useState({
    email: user?.email || "",
    firstName: "",
    lastName: "",
    address: "",
    address_line2: "",
    city: "",
    state: AUSTRALIA_STATES[0],
    postcode: "",
    phone: "",
  });

  const [paymentMethod, setPaymentMethod] = useState<string>("stripe");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      state: isIndia ? "" : AUSTRALIA_STATES[0],
    }));
    setPaymentMethod(isIndia ? "shiprocket" : "stripe");
  }, [isIndia]);

  useEffect(() => {
    if (user?.email) {
      setForm((prev) => ({ ...prev, email: prev.email || user.email || "" }));
    }
  }, [user?.email]);

  const formatVal = (val: number) => {
    if (isIndia) {
      return `₹${Math.round(val).toLocaleString("en-IN")}`;
    }
    return `A$${val.toFixed(2)}`;
  };

  // ── Authoritative Coupon Verification & Handlers ──
  const applyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride || couponCode).trim().toUpperCase();
    if (!code) {
      setCouponFeedback({ type: "error", message: "Please enter a coupon code." });
      return;
    }
    setApplyingCoupon(true);
    setCouponFeedback(null);
    try {
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .eq("code", code)
        .eq("is_active", true)
        .maybeSingle();

      if (error || !data) {
        setCouponFeedback({ type: "error", message: `Coupon "${code}" is invalid or does not exist.` });
        toast({ title: "Invalid coupon", description: `Coupon "${code}" is invalid.`, variant: "destructive" });
        return;
      }

      // Country check
      if (data.country) {
        const countryLower = data.country.toLowerCase();
        if (isIndia && countryLower !== "india") {
          setCouponFeedback({ type: "error", message: `Coupon "${code}" is valid for Australia only.` });
          toast({ title: "Invalid country", description: `This coupon is not valid in India.`, variant: "destructive" });
          return;
        }
        if (!isIndia && countryLower !== "australia") {
          setCouponFeedback({ type: "error", message: `Coupon "${code}" is valid for India only.` });
          toast({ title: "Invalid country", description: `This coupon is not valid in Australia.`, variant: "destructive" });
          return;
        }
      }

      // Expiry check
      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        setCouponFeedback({ type: "error", message: `Coupon "${code}" has expired.` });
        toast({ title: "Coupon expired", description: `This coupon is no longer active.`, variant: "destructive" });
        return;
      }

      // Usage limit check
      if (data.max_usage && (data.usage_count || 0) >= data.max_usage) {
        setCouponFeedback({ type: "error", message: `Coupon "${code}" usage limit reached.` });
        toast({ title: "Coupon limit reached", description: `Maximum usage limit reached for this coupon.`, variant: "destructive" });
        return;
      }

      // Minimum spend check (if min_spend is configured)
      if (data.min_spend && bundledSubtotal < Number(data.min_spend)) {
        setCouponFeedback({
          type: "error",
          message: `Minimum order spend of ${formatVal(Number(data.min_spend))} required for "${code}".`,
        });
        toast({
          title: "Minimum spend required",
          description: `Spend at least ${formatVal(Number(data.min_spend))} to apply this coupon.`,
          variant: "destructive",
        });
        return;
      }

      const pct = Number(data.discount_percentage) || 0;
      const is100Pct = pct === 100 || data.code === "ASHI100" || data.code?.toUpperCase().startsWith("TEST");
      const grantsFreeShipping = Boolean(data.free_shipping) || is100Pct;

      setAppliedCoupon({
        code: data.code,
        discount_percentage: is100Pct ? 100 : pct,
        discount_amount: data.discount_amount ? Number(data.discount_amount) : undefined,
        free_shipping: grantsFreeShipping,
      });

      const successMsg = is100Pct
        ? `100% OFF coupon "${data.code}" applied! Free delivery authorized for test order.`
        : data.discount_amount
        ? `Coupon "${data.code}" applied! ${formatVal(Number(data.discount_amount))} off.`
        : `Coupon "${data.code}" applied! ${pct}% off.`;

      setCouponFeedback({ type: "success", message: successMsg });
      toast({ title: `Coupon ${data.code} applied!`, description: successMsg });
    } catch (err: any) {
      setCouponFeedback({ type: "error", message: err.message || "Failed to validate coupon." });
      toast({ title: "Error applying coupon", description: err.message, variant: "destructive" });
    } finally {
      setApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponFeedback(null);
    toast({ title: "Coupon removed" });
  };

  // ── Add Scalp-5 to cart ──
  const handleAddScalp5 = () => {
    addItem({
      productId: dbScalp5?.id || SCALP5_CONFIG.productId,
      name: dbScalp5?.name || SCALP5_CONFIG.name,
      image: prod2,
      price_inr: scalp5PriceInr,
      price_aud: scalp5PriceAud,
      price_usd: SCALP5_CONFIG.price_usd,
    });
    toast({ title: "Scalp-5 added to your order!" });
  };

  // ── Add Follicle 8 to cart ──
  const handleAddFollicle8 = () => {
    addItem({
      productId: dbFollicle8?.id || FOLLICLE8_CONFIG.productId,
      name: dbFollicle8?.name || FOLLICLE8_CONFIG.name,
      image: prod1,
      price_inr: follicle8PriceInr,
      price_aud: follicle8PriceAud,
      price_usd: FOLLICLE8_CONFIG.price_usd,
    });
    toast({ title: "Follicle 8 added to your order!" });
  };

  // ── Add a generic serum (for AU bundle upsell) ──
  const handleAddAuSerum = () => {
    // Add whichever serum is NOT already in cart, or add Scalp-5 if both present
    const hasF8 = items.some((i) => FOLLICLE8_PRODUCT_IDS.includes(i.productId));
    if (!hasF8) {
      handleAddFollicle8();
    } else {
      handleAddScalp5();
    }
  };

  // Total serum count for AU bundle & offer qualification logic
  const totalItemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  // ── Recommendation logic (bidirectional) ──
  const hasFollicle8 = items.some(
    (i) =>
      FOLLICLE8_PRODUCT_IDS.includes(i.productId) ||
      i.productId.toLowerCase().includes("follicle") ||
      i.name.toLowerCase().includes("follicle")
  );
  const hasScalp5Already = items.some(
    (i) =>
      SCALP5_PRODUCT_IDS.includes(i.productId) ||
      i.productId.toLowerCase().includes("scalp-5") ||
      i.name.toLowerCase().includes("scalp")
  );
  // Show Scalp-5 rec if user has Follicle 8 only (1 bottle) and not already qualified for 2+ serums
  const showScalp5Rec = hasFollicle8 && !hasScalp5Already && totalItemCount < 2;
  // Show Follicle 8 rec if user has Scalp-5 only (1 bottle) and not already qualified for 2+ serums
  const showFollicle8Rec = hasScalp5Already && !hasFollicle8 && totalItemCount < 2;

  // ─── Shiprocket Checkout ──────────────────────────────────────────────────
  const handleShiprocketCheckout = async (e?: React.MouseEvent<HTMLButtonElement>) => {
    const capturedNativeEvent: Event | null = (e?.nativeEvent as Event) || null;
    e?.preventDefault();

    if (!user && !isIndia) {
      toast({ title: "Please sign in", description: "You need an account to complete checkout.", variant: "destructive" });
      try {
        sessionStorage.setItem("scalvea_buying_flow", "true");
        localStorage.setItem("scalvea_buying_flow", "true");
        sessionStorage.setItem("scalvea_auth_return_to", "/checkout");
        localStorage.setItem("scalvea_auth_return_to", "/checkout");
      } catch (_) {}
      navigate("/auth?returnTo=/checkout");
      return;
    }

    setPlacing(true);

    try {
      const checkoutPayload = {
        items: items.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image,
        })),
        couponCode: appliedCoupon?.code || null,
        discountAmount: discountAmount > 0 ? discountAmount : null,
        email: form.email || user?.email || "",
        phone: form.phone,
        firstName: form.firstName,
        lastName: form.lastName,
        address: form.address,
        city: form.city,
        state: form.state,
        postcode: form.postcode,
        subtotal: subtotalAfterDiscount,
        shippingAmount: shippingAmount,
        taxAmount: taxAmount,
        grandTotal: grandTotal,
        userId: user?.id || null,
      };

      // Cache snapshot for instant callback order confirmation
      try {
        sessionStorage.setItem("scalvea_pending_india_checkout", JSON.stringify(checkoutPayload));
        localStorage.setItem("scalvea_pending_india_checkout", JSON.stringify(checkoutPayload));
      } catch (_) {}

      const { data, error } = await supabase.functions.invoke("create-shiprocket-checkout-token", {
        body: checkoutPayload,
      });

      if (error || !data || !data.token) {
        throw new Error(error?.message || data?.error || "Failed to create checkout token");
      }

      const token = data.token;
      trackInitiateCheckout(items, grandTotal, currencyCode);

      const { launchShiprocketCheckout } = await import("@/lib/shiprocketCheckout");
      const fallbackUrl = window.location.origin + "/checkout";
      launchShiprocketCheckout(capturedNativeEvent, token, fallbackUrl);
    } catch (err: any) {
      console.error("Shiprocket checkout error:", err);
      toast({ title: "Checkout Error", description: err.message, variant: "destructive" });
    } finally {
      setPlacing(false);
    }
  };

  // ─── Stripe Checkout ─────────────────────────────────────────────────────
  const startStripeCheckout = async () => {
    try {
      for (const item of items) {
        const { data: prod, error: prodError } = await supabase
          .from("products")
          .select("id, name, inventory_quantity_australia")
          .eq("id", item.productId)
          .single();

        if (prodError || !prod) {
          toast({ title: "Product unavailable", description: `${item.name} could not be verified.`, variant: "destructive" });
          setPlacing(false);
          return;
        }

        const currentStock = prod.inventory_quantity_australia ?? 0;
        if (item.quantity > currentStock) {
          toast({
            title: "Insufficient Stock",
            description: `Only ${currentStock} units of ${item.name} are available for shipping in ${settings?.country}. Please adjust your cart.`,
            variant: "destructive",
          });
          setPlacing(false);
          return;
        }
      }

      const { data, error } = await supabase.functions.invoke("create-stripe-session", {
        body: {
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
          email: form.email || user?.email || "",
          phone: form.phone,
          firstName: form.firstName,
          lastName: form.lastName,
          address: form.address,
          address_line2: form.address_line2 || "",
          city: form.city,
          state: form.state,
          postcode: form.postcode,
          coupon_code: appliedCoupon?.code || null,
          shipping_type: (shippingAmount === 0 || isCouponFreeShipping) ? "free_test" : "standard",
          fbp: getMetaCookie("_fbp"),
          fbc: getMetaCookie("_fbc"),
        },
      });

      if (error || !data || !data.sessionId) {
        throw new Error(error?.message || "Failed to create Stripe Checkout Session");
      }

      const sessionId = data.sessionId;
      const checkoutUrl = data.checkoutUrl;
      trackInitiateCheckout(items, grandTotal, currencyCode);

      const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
      if (!stripePublishableKey) {
        console.warn("VITE_STRIPE_PUBLISHABLE_KEY is not configured. Redirecting directly using session URL.");
        window.location.href = checkoutUrl;
        return;
      }

      if (checkoutUrl) {
        window.location.href = checkoutUrl;
        return;
      }

      const { loadStripe } = await import("@stripe/stripe-js");
      const stripe = await loadStripe(stripePublishableKey);
      if (stripe && typeof (stripe as any).redirectToCheckout === "function") {
        const { error: redirectError } = await (stripe as any).redirectToCheckout({ sessionId });
        if (redirectError) throw redirectError;
      } else {
        window.location.href = checkoutUrl;
      }
    } catch (err: any) {
      console.error("Stripe Checkout error:", err);
      toast({ title: "Payment redirection failed", description: err.message, variant: "destructive" });
    } finally {
      setPlacing(false);
    }
  };

  const [auStep, setAuStep] = useState<1 | 2 | 3>(1);

  // ─── Australia Step 1 Validation & Proceed to Step 2 ───
  const validateAndProceedToReview = (e?: React.MouseEvent | React.FormEvent) => {
    e?.preventDefault();
    if (!user) {
      toast({ title: "Please sign in", description: "You need an account to complete checkout.", variant: "destructive" });
      try {
        sessionStorage.setItem("scalvea_buying_flow", "true");
        localStorage.setItem("scalvea_buying_flow", "true");
        sessionStorage.setItem("scalvea_auth_return_to", "/checkout");
        localStorage.setItem("scalvea_auth_return_to", "/checkout");
      } catch (_) {}
      navigate("/auth?returnTo=/checkout");
      return;
    }

    if (!form.firstName.trim() || !form.lastName.trim() || !form.address.trim() || !form.city.trim() || !form.state.trim() || !form.postcode.trim() || !form.phone.trim()) {
      toast({ title: "Missing details", description: "Please fill in all required shipping fields.", variant: "destructive" });
      return;
    }

    if (!/^\d{4}$/.test(form.postcode.trim())) {
      toast({ title: "Invalid postcode", description: "Please enter a valid 4-digit Australian postcode.", variant: "destructive" });
      return;
    }

    const phoneDigits = form.phone.replace(/\D/g, "");
    if (phoneDigits.length < 8) {
      toast({ title: "Invalid phone number", description: "Please enter a valid phone number (at least 8 digits).", variant: "destructive" });
      return;
    }

    setAuStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const proceedToPayment = () => {
    setAuStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePaySecurely = async (e?: React.MouseEvent | React.FormEvent) => {
    e?.preventDefault();
    if (!user) {
      toast({ title: "Please sign in", description: "You need an account to complete checkout.", variant: "destructive" });
      try {
        sessionStorage.setItem("scalvea_buying_flow", "true");
        localStorage.setItem("scalvea_buying_flow", "true");
        sessionStorage.setItem("scalvea_auth_return_to", "/checkout");
        localStorage.setItem("scalvea_auth_return_to", "/checkout");
      } catch (_) {}
      navigate("/auth?returnTo=/checkout");
      return;
    }
    setPlacing(true);
    await startStripeCheckout();
  };

  // ─── Form Submit ─────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isIndia) {
      handleShiprocketCheckout(e as unknown as React.MouseEvent<HTMLButtonElement>);
      return;
    }

    // Australia flow based on active step
    if (auStep === 1) {
      validateAndProceedToReview(e);
    } else if (auStep === 2) {
      proceedToPayment();
    } else {
      await handlePaySecurely(e);
    }
  };

  if (authLoading || (!user && !isIndia)) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center py-32">
          <div className="animate-spin w-8 h-8 border-2 border-foreground border-t-transparent rounded-full" />
        </div>
        <Footer />
      </div>
    );
  }

  // ─── Empty cart state ─────────────────────────────────────────────────────
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="text-center py-32 space-y-4">
          <p className="text-sm text-muted-foreground">Your bag is empty</p>
          <Button asChild variant="outline" className="text-sm font-medium tracking-[0.08em] uppercase h-11 px-6">
            <Link to="/shop">Continue Shopping</Link>
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f8f8]">
      <Header />
      <main className="px-4 sm:px-6 lg:px-12 pt-6 pb-28 lg:py-14 max-w-7xl mx-auto">

        {/* Page header */}
        <div className="mb-6 lg:mb-8">
          <h1 className="text-xl font-light tracking-[0.06em] text-foreground">Checkout</h1>
          <div className="flex items-center gap-2 mt-2">
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Lock className="w-3 h-3" />
              <span className="tracking-[0.05em] uppercase">Secure & Encrypted</span>
            </div>
            <span className="text-muted-foreground">·</span>
            <Link
              to="/cart"
              className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2 tracking-[0.03em]"
              aria-label="View shopping bag"
            >
              <ShoppingBag className="w-3 h-3" />
              View cart
            </Link>
          </div>
        </div>

        {/* Australia 3-Step Stepper Header */}
        {!isIndia && (
          <div className="mb-6 lg:mb-8 bg-white rounded-2xl border border-[#e8e8e8] shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-3.5 sm:p-4 max-w-3xl mx-auto">
            <div className="flex items-center justify-between max-w-xl mx-auto">
              {/* Step 1 Indicator */}
              <button
                type="button"
                onClick={() => setAuStep(1)}
                className={`flex items-center gap-2 transition-all ${
                  auStep === 1 ? "opacity-100 scale-100" : "opacity-75 hover:opacity-100 cursor-pointer"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    auStep > 1
                      ? "bg-emerald-600 text-white"
                      : auStep === 1
                      ? "bg-foreground text-background shadow-xs"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {auStep > 1 ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : "1"}
                </div>
                <span
                  className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider ${
                    auStep === 1 ? "text-foreground font-extrabold" : auStep > 1 ? "text-emerald-700" : "text-muted-foreground"
                  }`}
                >
                  Details
                </span>
              </button>

              <div className={`flex-1 h-[2px] mx-2 sm:mx-4 rounded transition-colors ${auStep > 1 ? "bg-emerald-600" : "bg-[#ebebeb]"}`} />

              {/* Step 2 Indicator */}
              <button
                type="button"
                disabled={auStep < 2}
                onClick={() => auStep > 1 && setAuStep(2)}
                className={`flex items-center gap-2 transition-all ${
                  auStep === 2
                    ? "opacity-100 scale-100"
                    : auStep > 2
                    ? "opacity-75 hover:opacity-100 cursor-pointer"
                    : "opacity-40 cursor-not-allowed"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    auStep > 2
                      ? "bg-emerald-600 text-white"
                      : auStep === 2
                      ? "bg-foreground text-background shadow-xs"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {auStep > 2 ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : "2"}
                </div>
                <span
                  className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider ${
                    auStep === 2 ? "text-foreground font-extrabold" : auStep > 2 ? "text-emerald-700" : "text-muted-foreground"
                  }`}
                >
                  Review
                </span>
              </button>

              <div className={`flex-1 h-[2px] mx-2 sm:mx-4 rounded transition-colors ${auStep > 2 ? "bg-emerald-600" : "bg-[#ebebeb]"}`} />

              {/* Step 3 Indicator */}
              <div
                className={`flex items-center gap-2 transition-all ${
                  auStep === 3 ? "opacity-100" : "opacity-40"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    auStep === 3
                      ? "bg-foreground text-background shadow-xs"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  3
                </div>
                <span
                  className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider ${
                    auStep === 3 ? "text-foreground font-extrabold" : "text-muted-foreground"
                  }`}
                >
                  Payment
                </span>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {isIndia ? (
            /* INDIA CHECKOUT LAYOUT (Two-column with Shiprocket flow) */
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6 lg:gap-10 items-start">
              {/* LEFT — Info / Form */}
              <div className="order-2 lg:order-1 space-y-5">
                {/* India Secure checkout header */}
                <div className="bg-white rounded-2xl border border-[#e8e8e8] shadow-[0_2px_16px_rgba(0,0,0,0.04)] p-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-foreground/5 flex items-center justify-center flex-shrink-0">
                      <ShieldCheck className="w-5 h-5 text-foreground" strokeWidth={1.8} />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold tracking-[0.06em] text-foreground">Secure Checkout</h2>
                      <p className="text-[11px] text-muted-foreground font-light mt-0.5">
                        Complete your order with your preferred payment method.
                      </p>
                    </div>
                  </div>
                </div>

              </div>

              {/* RIGHT — India Order summary & CTA */}
              <div className="order-1 lg:order-2 lg:sticky lg:top-28 lg:h-fit space-y-5">
                {/* Order items card */}
                <div className="bg-white rounded-2xl border border-[#e8e8e8] shadow-[0_2px_16px_rgba(0,0,0,0.04)] overflow-hidden">
                  <div className="px-5 pt-5 pb-3 border-b border-[#f0f0f0]">
                    <h2 className="text-[11px] font-bold tracking-[0.14em] uppercase text-foreground">
                      Order Summary
                    </h2>
                  </div>

                  {/* Items list */}
                  <div className="px-5 py-4 space-y-4 max-h-[260px] overflow-y-auto scrollbar-none">
                    {items.map((item) => {
                      const isFreeScalp5 = isIndia && totalItemCount >= 3 && hasScalp5Already && (
                        (item.name || "").toLowerCase().includes("scalp") ||
                        (item.productId || "").toLowerCase().includes("scalp") ||
                        (item.name || "").toLowerCase().includes("dandruff")
                      );

                      return (
                        <div key={item.productId} className="flex gap-3.5 items-center">
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#f5f5f5] border border-[#ebebeb] flex-shrink-0 relative">
                            <img src={getItemImage(item)} alt={item.name} className="w-full h-full object-cover" />
                            <span className="absolute -top-1.5 -right-1.5 bg-foreground text-background text-[9px] w-5 h-5 flex items-center justify-center font-bold rounded-full">
                              {item.quantity}
                            </span>
                            {isFreeScalp5 && (
                              <span className="absolute bottom-1 left-1 bg-emerald-600 text-white text-[7px] font-bold tracking-wider px-1 py-0.5 rounded shadow-xs uppercase">
                                FREE
                              </span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs font-semibold text-foreground leading-snug truncate">{item.name}</p>
                              {isFreeScalp5 && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded uppercase tracking-wider">
                                  <Gift className="w-2.5 h-2.5 text-emerald-600" /> Free Gift
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground font-mono mt-0.5">
                              {isFreeScalp5 && item.quantity === 1 ? (
                                <span className="text-emerald-700 font-bold">🎁 FREE</span>
                              ) : isFreeScalp5 && item.quantity > 1 ? (
                                <span>
                                  <span className="text-emerald-700 font-bold">1 × FREE</span> + {item.quantity - 1} × {formatVal(item.price)}
                                </span>
                              ) : (
                                formatVal(item.price * item.quantity)
                              )}
                            </p>
                            <p className="text-[9px] text-emerald-600 font-light mt-0.5 tracking-wide">
                              Inclusive of all taxes
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Recommendations */}
                  {showScalp5Rec && (
                    <div className="px-4 pb-4">
                      <ProductRecommendationCard
                        image={SCALP5_CONFIG.image}
                        name={SCALP5_CONFIG.name}
                        subtitle="Complete your routine with anti-dandruff care."
                        price={`₹${scalp5PriceInr.toLocaleString("en-IN")}`}
                        label="Complete Your Scalp Care"
                        onAdd={handleAddScalp5}
                      />
                    </div>
                  )}
                  {showFollicle8Rec && (
                    <div className="px-4 pb-4">
                      <ProductRecommendationCard
                        image={FOLLICLE8_CONFIG.image}
                        name={FOLLICLE8_CONFIG.name}
                        subtitle="Add hair growth serum to complete your routine."
                        price={`₹${follicle8PriceInr.toLocaleString("en-IN")}`}
                        label="Pair It With Hair Growth"
                        onAdd={handleAddFollicle8}
                      />
                    </div>
                  )}

                  {/* Price breakdown */}
                  <div className="px-5 py-4 border-t border-[#f0f0f0] space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground font-light">Subtotal</span>
                      <span className="font-mono font-medium">{formatVal(bundleDiscount > 0 ? rawTotal : total)}</span>
                    </div>
                    {bundleDiscount > 0 && (
                      <div className="flex justify-between text-xs text-emerald-600 font-medium">
                        <span className="flex items-center gap-1">
                          <Gift className="w-3.5 h-3.5 text-emerald-600" />
                          {isIndia ? "BUY 2, GET 1 FREE (1 Scalp-5 Free)" : "Bundle & Save"}
                        </span>
                        <span className="font-mono font-bold">-{formatVal(bundleDiscount)}</span>
                      </div>
                    )}
                    {appliedCoupon && (
                      <div className="flex justify-between text-xs text-emerald-600">
                        <span>Discount ({appliedCoupon.discount_percentage}%)</span>
                        <span className="font-mono">-{formatVal(discountAmount)}</span>
                      </div>
                    )}
                    {taxAmount > 0 && (
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground font-light">Tax ({settings?.tax_percentage}%)</span>
                        <span className="font-mono">{formatVal(taxAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground font-light">Shipping</span>
                      <span className="font-mono text-emerald-600 font-semibold">Free</span>
                    </div>
                    <div className="flex justify-between items-end pt-3 border-t border-[#f0f0f0]">
                      <span className="text-sm font-semibold tracking-[0.04em] text-foreground">Total Due</span>
                      <div className="text-right">
                        <span className="block text-lg font-bold font-mono text-foreground">{formatVal(grandTotal)}</span>
                        <span className="text-[10px] text-emerald-600 font-light tracking-wide">Inclusive of all taxes</span>
                      </div>
                    </div>
                  </div>

                  {settings && (
                    <div className="px-5 py-3 bg-[#fafafa] border-t border-[#f0f0f0] flex items-center gap-2">
                      <Truck className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                      <p className="text-[10px] text-muted-foreground font-light">
                        Estimated delivery: <span className="font-medium text-foreground">{settings.delivery_time}</span>
                      </p>
                    </div>
                  )}
                </div>

                {/* India qualified BUY 2 GET 1 FREE reminder card */}
                {isIndia && totalItemCount >= 3 && hasScalp5Already && (
                  <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-[#f5fbf7] p-4 shadow-xs">
                    <div className="absolute inset-y-0 left-0 w-1.5 bg-emerald-500" />
                    <div className="pl-2 flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Gift className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <span className="text-xs font-bold text-neutral-900 uppercase tracking-wide">
                            🎁 BUY 2, GET 1 FREE
                          </span>
                          <span className="text-[9px] font-extrabold tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full uppercase">
                            QUALIFIED
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-neutral-800 leading-snug">
                          Your order qualifies for 1 FREE Scalp-5 Anti Dandruff Serum.
                        </p>
                        <p className="mt-1 text-[11px] text-emerald-700 font-medium">
                          ✓ ₹899 discount applied to your order
                        </p>
                        <p className="mt-1.5 text-[9px] text-neutral-500 font-light">
                          Offer cannot be combined with other promotions.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* India CTA Button in right column */}
                <div>
                  <Button
                    type="button"
                    onClick={(e) => handleShiprocketCheckout(e)}
                    disabled={placing}
                    className="w-full min-h-14 py-3.5 px-4 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-xs sm:text-sm font-bold tracking-[0.05em] sm:tracking-[0.1em] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.14)] transition-all hover:shadow-[0_12px_32px_rgba(0,0,0,0.18)] hover:-translate-y-0.5 active:translate-y-0 whitespace-normal leading-snug"
                  >
                    {placing ? (
                      <span className="flex items-center justify-center gap-2 text-center">
                        <span className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin shrink-0" />
                        Connecting to Secure Checkout...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2 text-center">
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>Continue to Secure Checkout</span>
                        <ChevronRight className="w-4 h-4 shrink-0" />
                      </span>
                    )}
                  </Button>
                  <p className="flex items-center justify-center gap-1.5 mt-2.5 text-[10px] text-muted-foreground/70 tracking-widest uppercase">
                    <Lock className="w-3 h-3" /> SSL Secured Checkout
                  </p>
                </div>

                {/* Accepted Payment Methods (Positioned directly below payment button) */}
                <div className="pt-1">
                  <IndiaPaymentTrustStrip />
                </div>

                {/* Partial COD Available badge — just below CTA for India */}
                <div className="pt-0.5">
                  <PartialCodBadge />
                </div>

                {/* India Offer cards */}
                <IndiaOfferCards
                  onAddSerum={handleAddAuSerum}
                  onAddScalp5={handleAddScalp5}
                  totalItems={totalItemCount}
                  hasScalp5={hasScalp5Already}
                />

                {/* Trust indicators grid */}
                <TrustIndicators isIndia={true} />
              </div>
            </div>
          ) : (
            /* AUSTRALIA CHECKOUT LAYOUT (Clean, focused 3-step experience centered and broader on laptop) */
            <div className="max-w-3xl mx-auto space-y-6">

              {/* ─────────────────────────────────────────────────────────── */}
              {/* STEP 1: SHIPPING DETAILS                                   */}
              {/* ─────────────────────────────────────────────────────────── */}
              <div className="bg-white rounded-2xl border border-[#e8e8e8] shadow-[0_2px_16px_rgba(0,0,0,0.04)] overflow-hidden transition-all">
                {auStep === 1 ? (
                  /* ACTIVE STEP 1 */
                  <div className="p-5 sm:p-7 space-y-5">
                    <div className="flex items-start justify-between pb-3 border-b border-[#f0f0f0]">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-foreground text-background flex items-center justify-center text-xs font-extrabold flex-shrink-0">
                          1
                        </div>
                        <div>
                          <h2 className="text-sm font-bold tracking-[0.08em] uppercase text-foreground">
                            Shipping Details
                          </h2>
                          <p className="text-[11px] text-muted-foreground font-light mt-0.5">
                            Where should we deliver your order?
                          </p>
                        </div>
                      </div>
                      <span className="text-lg">🇦🇺</span>
                    </div>

                    {/* Email field if not already tied to account */}
                    {!user?.email && (
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold tracking-[0.1em] uppercase text-muted-foreground">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          value={form.email}
                          onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                          placeholder="you@example.com"
                          required
                          className="w-full h-11 px-4 text-sm bg-transparent border border-[#e0e0e0] rounded-lg outline-none focus:border-foreground transition-colors"
                        />
                      </div>
                    )}

                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-semibold tracking-[0.1em] uppercase text-muted-foreground">
                            First Name *
                          </label>
                          <input
                            value={form.firstName}
                            onChange={(e) => setForm((prev) => ({ ...prev, firstName: e.target.value }))}
                            placeholder="First name"
                            required
                            className="w-full h-11 px-4 text-sm bg-transparent border border-[#e0e0e0] rounded-lg outline-none focus:border-foreground transition-colors"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-semibold tracking-[0.1em] uppercase text-muted-foreground">
                            Last Name *
                          </label>
                          <input
                            value={form.lastName}
                            onChange={(e) => setForm((prev) => ({ ...prev, lastName: e.target.value }))}
                            placeholder="Last name"
                            required
                            className="w-full h-11 px-4 text-sm bg-transparent border border-[#e0e0e0] rounded-lg outline-none focus:border-foreground transition-colors"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold tracking-[0.1em] uppercase text-muted-foreground">
                          Mobile Number *
                        </label>
                        <input
                          value={form.phone}
                          onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                          placeholder="04XX XXX XXX"
                          type="tel"
                          required
                          className="w-full h-11 px-4 text-sm bg-transparent border border-[#e0e0e0] rounded-lg outline-none focus:border-foreground transition-colors"
                        />
                      </div>

                      <div className="pt-2 border-t border-[#f0f0f0] space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-semibold tracking-[0.1em] uppercase text-muted-foreground">
                            Street Address *
                          </label>
                          <input
                            value={form.address}
                            onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                            placeholder="123 Example Street"
                            required
                            className="w-full h-11 px-4 text-sm bg-transparent border border-[#e0e0e0] rounded-lg outline-none focus:border-foreground transition-colors"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-semibold tracking-[0.1em] uppercase text-muted-foreground">
                            Apartment, Suite, Unit (optional)
                          </label>
                          <input
                            value={form.address_line2}
                            onChange={(e) => setForm((prev) => ({ ...prev, address_line2: e.target.value }))}
                            placeholder="Apt 4B"
                            className="w-full h-11 px-4 text-sm bg-transparent border border-[#e0e0e0] rounded-lg outline-none focus:border-foreground transition-colors"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold tracking-[0.1em] uppercase text-muted-foreground">
                              Suburb / City *
                            </label>
                            <input
                              value={form.city}
                              onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                              placeholder="Sydney"
                              required
                              className="w-full h-11 px-4 text-sm bg-transparent border border-[#e0e0e0] rounded-lg outline-none focus:border-foreground transition-colors"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold tracking-[0.1em] uppercase text-muted-foreground">
                              Postcode *
                            </label>
                            <input
                              value={form.postcode}
                              onChange={(e) => setForm((prev) => ({ ...prev, postcode: e.target.value }))}
                              placeholder="2000"
                              required
                              maxLength={4}
                              inputMode="numeric"
                              pattern="\d{4}"
                              className="w-full h-11 px-4 text-sm bg-transparent border border-[#e0e0e0] rounded-lg outline-none focus:border-foreground transition-colors"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-semibold tracking-[0.1em] uppercase text-muted-foreground">
                            State / Territory *
                          </label>
                          <select
                            value={form.state}
                            onChange={(e) => setForm((prev) => ({ ...prev, state: e.target.value }))}
                            required
                            className="w-full h-11 px-4 text-sm bg-transparent border border-[#e0e0e0] rounded-lg outline-none focus:border-foreground transition-colors cursor-pointer"
                          >
                            {AUSTRALIA_STATES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <p className="text-[10px] font-semibold tracking-[0.1em] uppercase text-muted-foreground">
                            Country
                          </p>
                          <div className="w-full h-11 px-4 text-sm bg-[#fafafa] border border-[#e0e0e0] rounded-lg flex items-center text-muted-foreground cursor-not-allowed">
                            🇦🇺 Australia
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Step 1 Action Button */}
                    <div className="pt-3">
                      <Button
                        type="button"
                        onClick={validateAndProceedToReview}
                        className="w-full h-14 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-sm font-bold tracking-[0.1em] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.12)] transition-all hover:shadow-[0_12px_32px_rgba(0,0,0,0.18)] hover:-translate-y-0.5 active:translate-y-0"
                      >
                        <span className="flex items-center gap-2">
                          Continue to Order Review <ChevronRight className="w-4 h-4" />
                        </span>
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* COMPLETED STEP 1 (COLLAPSED SUMMARY) */
                  <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-foreground">
                            1  Shipping Details
                          </h3>
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded uppercase">
                            Saved
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-semibold text-foreground mt-1 truncate">
                          {form.firstName} {form.lastName} · {form.phone}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {form.address}{form.address_line2 ? `, ${form.address_line2}` : ""}, {form.city} {form.state} {form.postcode}, Australia
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAuStep(1)}
                      className="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#e0e0e0] text-xs font-bold uppercase tracking-wider text-foreground hover:bg-[#fafafa] transition-colors active:scale-95"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>
                  </div>
                )}
              </div>

              {/* ─────────────────────────────────────────────────────────── */}
              {/* STEP 2: ORDER REVIEW                                       */}
              {/* ─────────────────────────────────────────────────────────── */}
              <div className="bg-white rounded-2xl border border-[#e8e8e8] shadow-[0_2px_16px_rgba(0,0,0,0.04)] overflow-hidden transition-all">
                {auStep === 1 ? (
                  /* UPCOMING STEP 2 */
                  <div className="p-5 sm:p-6 flex items-center justify-between opacity-50">
                    <div className="flex items-center gap-3.5">
                      <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-xs font-bold flex-shrink-0">
                        2
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-muted-foreground">
                          2  Order Review
                        </h3>
                        <p className="text-xs text-muted-foreground/80 font-light">
                          Review items, bundle savings & delivery
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground uppercase font-medium tracking-wider">Step 2</span>
                  </div>
                ) : auStep === 2 ? (
                  /* ACTIVE STEP 2 */
                  <div className="p-5 sm:p-7 space-y-6">
                    <div className="flex items-start justify-between pb-3 border-b border-[#f0f0f0]">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-foreground text-background flex items-center justify-center text-xs font-extrabold flex-shrink-0">
                          2
                        </div>
                        <div>
                          <h2 className="text-sm font-bold tracking-[0.08em] uppercase text-foreground">
                            Order Review
                          </h2>
                          <p className="text-[11px] text-muted-foreground font-light mt-0.5">
                            Please review your items and totals before payment.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Items List */}
                    <div className="space-y-3 divide-y divide-[#f5f5f5]">
                      {items.map((item) => (
                        <div key={item.productId} className="pt-3 first:pt-0 flex items-center gap-4">
                          <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#f5f5f5] border border-[#ebebeb] flex-shrink-0 relative">
                            <img src={getItemImage(item)} alt={item.name} className="w-full h-full object-cover" />
                            <span className="absolute -top-1.5 -right-1.5 bg-foreground text-background text-[9px] w-5 h-5 flex items-center justify-center font-bold rounded-full">
                              {item.quantity}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-foreground leading-snug truncate">{item.name}</p>
                            <p className="text-xs text-muted-foreground font-mono mt-0.5">
                              {item.quantity > 1 ? `${item.quantity} × ` : ""}{formatVal(item.price * item.quantity)}
                            </p>
                            <p className="text-[9px] text-emerald-600 font-light tracking-wide">GST included</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Bundle upsell / recommendations if single bottle */}
                    {showScalp5Rec && (
                      <ProductRecommendationCard
                        image={SCALP5_CONFIG.image}
                        name={SCALP5_CONFIG.name}
                        subtitle="Add anti-dandruff care to unlock 2 for A$69 bundle."
                        price={`A$${scalp5PriceAud.toFixed(2)}`}
                        label="Unlock Bundle Deal"
                        onAdd={handleAddScalp5}
                      />
                    )}
                    {showFollicle8Rec && (
                      <ProductRecommendationCard
                        image={FOLLICLE8_CONFIG.image}
                        name={FOLLICLE8_CONFIG.name}
                        subtitle="Add hair growth serum to unlock 2 for A$69 bundle."
                        price={`A$${follicle8PriceAud.toFixed(2)}`}
                        label="Unlock Bundle Deal"
                        onAdd={handleAddFollicle8}
                      />
                    )}

                    {/* Australia Offer / Bundle Cards */}
                    <AustraliaOfferCards totalItems={totalItemCount} onAddOne={handleAddAuSerum} />

                    {/* ── Compact "Have a discount code?" Section ── */}
                    <div className="rounded-xl border border-[#e8e8e8] bg-white p-4 space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <BadgePercent className="w-4 h-4 text-foreground" />
                          <span className="text-xs font-bold tracking-[0.06em] uppercase text-foreground">
                            Have a discount code?
                          </span>
                        </div>
                        {appliedCoupon && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                            Applied
                          </span>
                        )}
                      </div>

                      {!appliedCoupon ? (
                        <div className="space-y-2">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={couponCode}
                              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  applyCoupon();
                                }
                              }}
                              placeholder="ENTER CODE"
                              aria-label="Discount coupon code"
                              className="flex-1 h-10 px-3 text-xs font-mono font-semibold uppercase bg-[#fafafa] border border-[#d8d8d8] rounded-lg focus:outline-none focus:border-foreground focus:bg-white transition-all placeholder:text-muted-foreground/50 placeholder:font-sans placeholder:font-normal"
                            />
                            <Button
                              type="button"
                              onClick={() => applyCoupon()}
                              disabled={applyingCoupon || !couponCode.trim()}
                              className="h-10 px-5 bg-foreground text-background hover:bg-foreground/90 text-xs font-bold uppercase tracking-wider rounded-lg shrink-0 transition-transform active:scale-95 disabled:opacity-50"
                            >
                              {applyingCoupon ? (
                                <span className="w-3.5 h-3.5 border-2 border-background border-t-transparent rounded-full animate-spin" />
                              ) : (
                                "Apply"
                              )}
                            </Button>
                          </div>

                          {couponFeedback && (
                            <p
                              className={`text-xs ${
                                couponFeedback.type === "error"
                                  ? "text-red-600 font-medium"
                                  : "text-emerald-700 font-semibold"
                              }`}
                            >
                              {couponFeedback.message}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200/90 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono font-bold text-xs uppercase text-foreground tracking-wider">
                                    {appliedCoupon.code}
                                  </span>
                                  <span className="bg-emerald-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider">
                                    {appliedCoupon.discount_percentage === 100
                                      ? "100% OFF"
                                      : appliedCoupon.discount_amount
                                      ? `-${formatVal(appliedCoupon.discount_amount)}`
                                      : `${appliedCoupon.discount_percentage}% OFF`}
                                  </span>
                                </div>
                                <p className="text-[11px] text-emerald-800 font-light mt-0.5">
                                  Discount applied to order
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={removeCoupon}
                              className="text-xs text-muted-foreground hover:text-red-600 uppercase font-bold tracking-wider shrink-0 underline decoration-dotted transition-colors px-1 py-0.5"
                            >
                              Remove
                            </button>
                          </div>

                          {/* Admin-only Test Order Shipping Dropdown (Visible ONLY to Admin profiles) */}
                          {showAdminTestShippingOption && (
                            <div className="p-3.5 rounded-lg bg-neutral-900 text-white space-y-2.5 text-xs shadow-sm">
                              <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-400 text-black">
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  Admin Only
                                </span>
                                <span className="text-[10px] text-neutral-400 font-light">Test Order Shipping Mode</span>
                              </div>

                              <div>
                                <label htmlFor="adminTestShippingSelect" className="block text-[11px] font-medium text-neutral-200 mb-1.5">
                                  Select Test Order Shipping:
                                </label>
                                <select
                                  id="adminTestShippingSelect"
                                  value={isFreeTestShippingSelected ? "free" : "standard"}
                                  onChange={(e) => setIsFreeTestShippingSelected(e.target.value === "free")}
                                  className="w-full text-xs bg-neutral-800 text-white border border-neutral-700 rounded-md px-3 py-2 font-medium focus:outline-none focus:ring-1 focus:ring-amber-400 cursor-pointer"
                                >
                                  <option value="free">Option 1: Free Test Shipping (A$0.00) — Total Payable: A$0.00</option>
                                  <option value="standard">Option 2: Standard Shipping (A$9.50) — Test Shipping Payment</option>
                                </select>
                              </div>

                              <p className="text-[10px] text-neutral-400 font-light leading-relaxed">
                                Visible only to verified admin accounts. Option 1 validates the complete A$0.00 zero-dollar checkout flow without requiring a payment card.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Compact Price Breakdown: Subtotal → Bundle Savings → Coupon Discount → Shipping → Final Total */}
                    <div className="p-4 sm:p-5 rounded-xl bg-[#fafafa] border border-[#e8e8e8] space-y-2.5">
                      {/* Row 1: Subtotal */}
                      <div className="flex justify-between text-xs sm:text-sm">
                        <span className="text-muted-foreground font-light">Subtotal</span>
                        <span className="font-mono font-medium">{formatVal(rawSubtotal)}</span>
                      </div>

                      {/* Row 2: Bundle Savings */}
                      {bundleSavings > 0 && (
                        <div className="flex justify-between text-xs sm:text-sm text-emerald-600 font-medium">
                          <span className="flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" />
                            {isIndia
                              ? "Festive Deal (BUY 2 GET 1 FREE)"
                              : totalItemCount >= 3
                              ? "Black Friday (3 Serums for A$100)"
                              : "Black Friday (2 Serums for A$69)"}
                          </span>
                          <span className="font-mono font-semibold">-{formatVal(bundleSavings)}</span>
                        </div>
                      )}

                      {/* Row 3: Coupon Discount */}
                      {appliedCoupon && couponDiscount > 0 && (
                        <div className="flex justify-between text-xs sm:text-sm text-emerald-600 font-medium">
                          <span className="flex items-center gap-1">
                            <BadgePercent className="w-3.5 h-3.5" />
                            Coupon Discount ({appliedCoupon.code})
                          </span>
                          <span className="font-mono font-bold">-{formatVal(couponDiscount)}</span>
                        </div>
                      )}

                      {/* Row 4: Shipping */}
                      <div className="flex justify-between text-xs sm:text-sm">
                        <span className="text-muted-foreground font-light">
                          {isIndia ? "Shipping (India-Wide)" : "Shipping (Australia-Wide)"}
                        </span>
                        <span className="font-mono">
                          {shippingAmount === 0 ? (
                            <span className="text-emerald-600 font-semibold">Free</span>
                          ) : (
                            <span className="font-medium text-foreground">{formatVal(shippingAmount)}</span>
                          )}
                        </span>
                      </div>

                      {/* Row 5: Final Total */}
                      <div className="flex justify-between items-end pt-3 border-t border-[#ebebeb]">
                        <span className="text-sm font-semibold tracking-[0.04em] text-foreground">Final Total</span>
                        <div className="text-right">
                          <span className="block text-xl font-bold font-mono text-foreground">{formatVal(grandTotal)}</span>
                          <span className="text-[10px] text-emerald-600 font-light tracking-wide">Inclusive of GST</span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="space-y-3 pt-2">
                      <Button
                        type="button"
                        onClick={proceedToPayment}
                        className="w-full min-h-14 py-3.5 px-4 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-xs sm:text-sm font-bold tracking-[0.05em] sm:tracking-[0.1em] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.14)] transition-all hover:shadow-[0_12px_32px_rgba(0,0,0,0.18)] hover:-translate-y-0.5 active:translate-y-0 whitespace-normal leading-snug"
                      >
                        <span className="flex items-center justify-center gap-2 text-center flex-wrap sm:flex-nowrap">
                          <span>Continue to Payment</span>
                          <span className="opacity-50">·</span>
                          <span className="font-mono">{formatVal(grandTotal)}</span>
                          <ChevronRight className="w-4 h-4 shrink-0" />
                        </span>
                      </Button>
                      <button
                        type="button"
                        onClick={() => setAuStep(1)}
                        className="w-full py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1.5 uppercase tracking-wider"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" /> Edit Shipping Details
                      </button>
                    </div>
                  </div>
                ) : (
                  /* COMPLETED STEP 2 (COLLAPSED SUMMARY) */
                  <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-foreground">
                            2  Order Review
                          </h3>
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded uppercase">
                            Verified
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-semibold text-foreground mt-1">
                          {totalItemCount} {totalItemCount === 1 ? "item" : "items"} · Total: {formatVal(grandTotal)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAuStep(2)}
                      className="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#e0e0e0] text-xs font-bold uppercase tracking-wider text-foreground hover:bg-[#fafafa] transition-colors active:scale-95"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>
                  </div>
                )}
              </div>

              {/* ─────────────────────────────────────────────────────────── */}
              {/* STEP 3: PAYMENT                                            */}
              {/* ─────────────────────────────────────────────────────────── */}
              <div className="bg-white rounded-2xl border border-[#e8e8e8] shadow-[0_2px_16px_rgba(0,0,0,0.04)] overflow-hidden transition-all">
                {auStep < 3 ? (
                  /* UPCOMING STEP 3 */
                  <div className="p-5 sm:p-6 flex items-center justify-between opacity-50">
                    <div className="flex items-center gap-3.5">
                      <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-xs font-bold flex-shrink-0">
                        3
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-muted-foreground">
                          3  Payment
                        </h3>
                        <p className="text-xs text-muted-foreground/80 font-light">
                          Secure encrypted payment with Stripe
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground uppercase font-medium tracking-wider">Step 3</span>
                  </div>
                ) : (
                  /* ACTIVE STEP 3 */
                  <div className="p-5 sm:p-7 space-y-6">
                    <div className="flex items-start justify-between pb-3 border-b border-[#f0f0f0]">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-foreground text-background flex items-center justify-center text-xs font-extrabold flex-shrink-0">
                          3
                        </div>
                        <div>
                          <h2 className="text-sm font-bold tracking-[0.08em] uppercase text-foreground">
                            Payment
                          </h2>
                          <p className="text-[11px] text-muted-foreground font-light mt-0.5">
                            Secure payment with Stripe
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Final summary highlight */}
                    <div className="p-4 sm:p-5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-bold tracking-wider uppercase text-emerald-800">
                            Amount to Pay
                          </p>
                          <p className="text-xs text-muted-foreground font-light">
                            Australia Delivery · GST Included
                          </p>
                        </div>
                        <span className="text-2xl font-mono font-extrabold text-foreground">
                          {formatVal(grandTotal)}
                        </span>
                      </div>

                      {appliedCoupon && (
                        <div className="pt-2 border-t border-emerald-200/60 flex items-center justify-between text-xs text-emerald-800">
                          <span className="flex items-center gap-1 font-medium">
                            <BadgePercent className="w-3.5 h-3.5" />
                            Coupon Applied: {appliedCoupon.code}
                          </span>
                          <span className="font-mono font-bold">
                            {appliedCoupon.discount_percentage === 100
                              ? "100% OFF"
                              : `-${formatVal(couponDiscount)}`}
                          </span>
                        </div>
                      )}

                      {grandTotal === 0 && (
                        <p className="text-[11px] text-emerald-700 font-medium">
                          Authorized 100% free test order — no card charge required.
                        </p>
                      )}
                    </div>

                    {/* Action CTA */}
                    <div className="space-y-3 pt-2">
                      <Button
                        type="button"
                        onClick={handlePaySecurely}
                        disabled={placing}
                        className="w-full min-h-14 py-3.5 px-4 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-xs sm:text-sm font-bold tracking-[0.05em] sm:tracking-[0.1em] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.14)] transition-all hover:shadow-[0_12px_32px_rgba(0,0,0,0.18)] hover:-translate-y-0.5 active:translate-y-0 whitespace-normal leading-snug"
                      >
                        {placing ? (
                          <span className="flex items-center justify-center gap-2 text-center">
                            <span className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin shrink-0" />
                            Connecting to Stripe...
                          </span>
                        ) : grandTotal === 0 ? (
                          <span className="flex items-center justify-center gap-2 text-center">
                            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
                            <span>Complete Free Order</span>
                            <span className="opacity-50">·</span>
                            <span className="font-mono">A$0.00</span>
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-2 text-center">
                            <Lock className="w-4 h-4 shrink-0" />
                            <span>Pay Securely</span>
                            <span className="opacity-50">·</span>
                            <span className="font-mono">{formatVal(grandTotal)}</span>
                          </span>
                        )}
                      </Button>
                      <button
                        type="button"
                        onClick={() => setAuStep(2)}
                        disabled={placing}
                        className="w-full py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1.5 uppercase tracking-wider"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" /> Back to Order Review
                      </button>
                    </div>

                    {/* Payment Cards & Logos (Positioned directly below payment button) */}
                    <div className="rounded-xl border border-[#e8e8e8] bg-[#fafafa] p-4 sm:p-5">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
                        <Lock className="w-3.5 h-3.5 flex-shrink-0 text-emerald-600" />
                        <span className="tracking-[0.05em] uppercase font-medium text-foreground text-[11px] sm:text-xs">
                          Guaranteed 256-Bit SSL Encrypted Checkout
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {/* Apple Pay */}
                        <div title="Apple Pay" className="h-9 w-16 flex items-center justify-center rounded-lg border border-[#eaeaea] bg-white overflow-hidden p-1.5">
                          <img src={applepaySlug} alt="Apple Pay" className="max-h-full max-w-full object-contain" />
                        </div>
                        {/* Visa */}
                        <div title="Visa" className="h-9 w-14 flex items-center justify-center rounded-lg border border-[#eaeaea] bg-white overflow-hidden p-1.5">
                          <img src={visaSvg} alt="Visa" className="max-h-full max-w-full object-contain" />
                        </div>
                        {/* Cards / Mastercard */}
                        <div title="Cards" className="h-9 w-14 flex items-center justify-center rounded-lg border border-[#eaeaea] bg-white overflow-hidden p-1.5">
                          <img src={cardSvg} alt="Cards" className="max-h-full max-w-full object-contain" />
                        </div>
                        {/* Amex text badge */}
                        <div title="American Express" className="h-9 px-2.5 flex items-center justify-center rounded-lg border border-[#eaeaea] bg-white text-[11px] font-extrabold text-[#016FD0] tracking-widest select-none">
                          AMEX
                        </div>
                      </div>

                      <p className="text-[11px] text-muted-foreground mt-3 font-light">
                        You will be redirected to complete your payment securely via Stripe.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Australia Trust Indicators Grid */}
              <TrustIndicators isIndia={false} />

            </div>
          )}
        </form>
      </main>
      <Footer />
    </div>
  );
};

export default Checkout;