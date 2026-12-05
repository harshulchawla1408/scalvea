import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import BuyingFlowRedirector from "./components/BuyingFlowRedirector";
import MetaPixelRouteTracker from "./components/MetaPixelRouteTracker";
import GtmRouteTracker from "./components/GtmRouteTracker";
import ChatbaseController from "./components/ChatbaseController";
import PageTransition from "./components/layout/PageTransition";
import { CartProvider } from "./contexts/CartContext";
import { WishlistProvider } from "./contexts/WishlistContext";
import { CountryProvider } from "./contexts/CountryContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import AppRoutes from "./AppRoutes";

const Toaster = lazy(() =>
  import("@/components/ui/toaster").then((m) => ({ default: m.Toaster }))
);
const Sonner = lazy(() =>
  import("@/components/ui/sonner").then((m) => ({ default: m.Toaster }))
);
const CartSyncManager = lazy(() => import("./components/cart/CartSyncManager"));

const AuthenticatedCartSync = () => {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <Suspense fallback={null}>
      <CartSyncManager />
    </Suspense>
  );
};

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <CountryProvider>
      <CartProvider>
        <WishlistProvider>
          <AuthProvider>
            <Suspense fallback={null}>
              <Toaster />
              <Sonner />
            </Suspense>
            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <ScrollToTop />
              <AuthenticatedCartSync />
              <BuyingFlowRedirector />
              <MetaPixelRouteTracker />
              <GtmRouteTracker />
              <ChatbaseController />
              <PageTransition />
              <AppRoutes />
            </BrowserRouter>
          </AuthProvider>
        </WishlistProvider>
      </CartProvider>
    </CountryProvider>
  </QueryClientProvider>
);

export default App;
