import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useCountry } from "@/contexts/CountryContext";
import { clearAuthReturnState, getAuthReturnState } from "@/lib/authFlow";

/**
 * BuyingFlowRedirector acts as a safety net when an OAuth or email verification
 * callback drops an authenticated user onto "/" instead of their intended route.
 *
 * Uses multi-layer storage (sessionStorage + localStorage + first-party cookie)
 * and initial OAuth URL callback detection so users in an Australian buying flow
 * never get stranded on the homepage even if localStorage was cleared/partitioned.
 */
export const BuyingFlowRedirector = () => {
  const { user, loading: authLoading } = useAuth();
  const { items } = useCart();
  const { selectedCountry, market, currency } = useCountry();
  const location = useLocation();
  const navigate = useNavigate();

  // Capture OAuth callback params before supabase-js cleans them from the URL
  const hasOAuthCallbackRef = useRef(
    typeof window !== "undefined" &&
      (window.location.search.includes("code=") ||
        window.location.hash.includes("access_token="))
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (authLoading || !user) return;

    // Auth.tsx handles redirects when the user is on /auth; only intercept "/" here
    if (location.pathname !== "/") return;

    const { returnTo: pendingReturnTo, isBuyingFlow, isOAuthPending } =
      getAuthReturnState();
    const isAustralia =
      selectedCountry === "australia" || market === "AU" || currency === "AUD";

    const isReturnedOAuth = isOAuthPending || hasOAuthCallbackRef.current;

    if (pendingReturnTo) {
      hasOAuthCallbackRef.current = false;
      if (pendingReturnTo !== "/checkout") {
        clearAuthReturnState();
      }
      navigate(pendingReturnTo, { replace: true });
      return;
    }

    if (isAustralia && items.length > 0 && (isBuyingFlow || isReturnedOAuth)) {
      hasOAuthCallbackRef.current = false;
      navigate("/checkout", { replace: true });
      return;
    }

    if (isOAuthPending) {
      clearAuthReturnState();
    }
  }, [
    user,
    authLoading,
    location.pathname,
    items.length,
    selectedCountry,
    market,
    currency,
    navigate,
  ]);

  return null;
};

export default BuyingFlowRedirector;
