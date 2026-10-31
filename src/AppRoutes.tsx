/**
 * AppRoutes.tsx
 * Pure route declarations — no router wrapper.
 * Used by:
 *   - App.tsx (wrapped in <BrowserRouter> for the client)
 *   - entry-server.tsx (wrapped in <StaticRouter> for SSG pre-rendering)
 */
import { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { PageLoader } from "./components/ui/page-loader";
import BottomNav from "./components/layout/BottomNav";

import ProtectedRoute from "./components/auth/ProtectedRoute";
import AdminRoute from "./components/auth/AdminRoute";

const Index = lazy(() => import("./pages/Index"));
const Shop = lazy(() => import("./pages/Shop"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderSuccess = lazy(() => import("./pages/OrderSuccess"));
const OrderFailed = lazy(() => import("./pages/OrderFailed"));
const ShiprocketCallback = lazy(() => import("./pages/ShiprocketCallback"));
const About = lazy(() => import("./pages/About"));
const BlogList = lazy(() => import("./pages/BlogList"));
const BlogDetail = lazy(() => import("./pages/BlogDetail"));
const Contact = lazy(() => import("./pages/Contact"));
const Auth = lazy(() => import("./pages/Auth"));
const Account = lazy(() => import("./pages/Account"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Admin = lazy(() => import("./pages/Admin"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const ShippingPolicy = lazy(() => import("./pages/ShippingPolicy"));
const ReturnsPolicy = lazy(() => import("./pages/ReturnsPolicy"));
const PaymentPolicy = lazy(() => import("./pages/PaymentPolicy"));
const CancellationPolicy = lazy(() => import("./pages/CancellationPolicy"));
const FAQ = lazy(() => import("./pages/FAQ"));
const NotFound = lazy(() => import("./pages/NotFound"));

const AppRoutes = () => (
  <>
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:productId" element={<ProductDetail />} />
        {/* Legacy /products aliases */}
        <Route path="/products" element={<Navigate replace to="/shop" />} />
        <Route path="/products/hair-growth-serum" element={<Navigate replace to="/product/follicle-8-hair-growth-serum" />} />
        <Route path="/products/hair-growth-shampoo" element={<Navigate replace to="/shop" />} />
        <Route path="/products/:productId" element={<Navigate replace to="/product/:productId" />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-success" element={<OrderSuccess />} />
        <Route path="/order-failed" element={<OrderFailed />} />
        <Route path="/shiprocket-callback" element={<ShiprocketCallback />} />
        <Route path="/about" element={<About />} />
        {/* Blog: /blogs is canonical, /blog redirects */}
        <Route path="/blogs" element={<BlogList />} />
        <Route path="/blog" element={<Navigate replace to="/blogs" />} />
        <Route path="/blogs/:slug" element={<BlogDetail />} />
        <Route path="/blog/:slug" element={<BlogDetail />} />
        {/* Shortened blog slug aliases */}
        <Route path="/blogs/best-ingredients-for-hair-regrowth" element={<Navigate replace to="/blogs/best-ingredients-for-hair-regrowth-according-to-research" />} />
        <Route path="/blogs/dht-and-hair-loss" element={<Navigate replace to="/blogs/dht-and-hair-loss-explained-simply" />} />
        <Route path="/blogs/hair-growth-routine" element={<Navigate replace to="/blogs/hair-growth-routine-for-thinning-hair" />} />
        <Route path="/blogs/postpartum-hair-loss" element={<Navigate replace to="/blogs/postpartum-hair-loss-whats-normal-and-whats-not" />} />
        <Route path="/blogs/stress-hair-loss" element={<Navigate replace to="/blogs/how-stress-actually-affects-your-hair" />} />
        <Route path="/blogs/why-is-my-hair-thinning" element={<Navigate replace to="/blogs/why-is-my-hair-thinning-7-real-causes" />} />
        {/* Retired video pages: relevant replacement redirects (hub /videos falls through to NotFound 404) */}
        <Route path="/videos/about-scalvea-brand-story" element={<Navigate replace to="/about" />} />
        <Route path="/videos/follicle-8-application-guide" element={<Navigate replace to="/product/follicle-8-hair-growth-serum" />} />
        <Route path="/videos/scalvea-hair-growth-science-showcase" element={<Navigate replace to="/shop" />} />
        <Route path="/contact" element={<Contact />} />
        {/* /support redirects to /contact */}
        <Route path="/support" element={<Navigate replace to="/contact" />} />
        <Route path="/auth" element={<Auth />} />
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <Account />
            </ProtectedRoute>
          }
        />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route
          path="/admin/*"
          element={
            <AdminRoute>
              <Admin />
            </AdminRoute>
          }
        />
        <Route path="/payment-policy" element={<PaymentPolicy />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        {/* Terms: /terms-of-service is canonical */}
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/terms-conditions" element={<Navigate replace to="/terms-of-service" />} />
        <Route path="/shipping-policy" element={<ShippingPolicy />} />
        {/* Returns: /returns-policy is canonical */}
        <Route path="/returns-policy" element={<ReturnsPolicy />} />
        <Route path="/return-refund-policy" element={<Navigate replace to="/returns-policy" />} />
        <Route path="/cancellation-policy" element={<CancellationPolicy />} />
        {/* /shipping-returns redirects to /shipping-policy */}
        <Route path="/shipping-returns" element={<Navigate replace to="/shipping-policy" />} />
        {/* /faq is canonical, /faqs redirects */}
        <Route path="/faq" element={<FAQ />} />
        <Route path="/faqs" element={<Navigate replace to="/faq" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
    <BottomNav />
  </>
);

export default AppRoutes;
