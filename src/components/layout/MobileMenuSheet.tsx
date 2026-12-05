import { Link } from "react-router-dom";
import { Search, ShoppingBag, User, Heart } from "lucide-react";
import { logo1Set } from "@/assets/generated";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

interface MobileMenuSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  wishlistCount: number;
  itemCount: number;
  country: string;
  onSelectCountry: (country: string) => void;
}

export default function MobileMenuSheet({
  open,
  onOpenChange,
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  wishlistCount,
  itemCount,
  country,
  onSelectCountry,
}: MobileMenuSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full h-screen p-0 flex flex-col bg-white border-none z-[100]"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Navigation Menu</SheetTitle>
          <SheetDescription>Mobile navigation menu for Scalvea store</SheetDescription>
        </SheetHeader>
        {/* Mobile Drawer Header */}
        <div className="flex items-center justify-between px-6 h-[64px] border-b border-neutral-100 relative">
          <img
            src={logo1Set.src}
            srcSet={logo1Set.srcSet}
            sizes={logo1Set.sizes}
            alt="Scalvea"
            width="130"
            height="38"
            loading="lazy"
            decoding="async"
            className="h-[40px] w-auto object-contain"
          />
        </div>

        {/* Mobile Drawer Content */}
        <div className="flex-1 overflow-y-auto flex flex-col justify-between">
          <div>
            {/* Search Bar in Mobile Menu */}
            <div className="px-6 pt-6">
              <form
                onSubmit={onSearchSubmit}
                className="relative flex items-center border border-neutral-200 px-3 py-2 bg-neutral-50/50"
              >
                <Search className="size-[16px] text-neutral-500 mr-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder="Search products..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-500 text-neutral-800"
                />
              </form>
            </div>

            {/* Primary Menu Items */}
            <div className="flex flex-col px-6 py-6 space-y-4">
              {[
                { label: "Shop", path: "/shop" },
                { label: "About Us", path: "/about" },
                { label: "Blog", path: "/blogs" },
                { label: "Contact", path: "/contact" },
              ].map((item) => (
                <Link
                  key={item.label}
                  to={item.path}
                  onClick={() => onOpenChange(false)}
                  className="text-lg font-normal tracking-[0.15em] uppercase py-2.5 border-b border-neutral-100 text-[#111111] transition-all hover:pl-2"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            {/* Secondary Drawer Links */}
            <div className="flex flex-col px-6 space-y-5 pt-4 border-t border-neutral-100/50">
              <Link
                to="/account"
                onClick={() => onOpenChange(false)}
                className="flex items-center gap-3 text-sm font-medium tracking-[0.1em] uppercase text-neutral-700 hover:text-black transition-colors"
              >
                <User className="size-[20px]" />
                <span>My Account</span>
              </Link>
              <Link
                to="/wishlist"
                onClick={() => onOpenChange(false)}
                className="flex items-center gap-3 text-sm font-medium tracking-[0.1em] uppercase text-neutral-700 hover:text-black transition-colors"
              >
                <Heart className="size-[20px]" />
                <span>My Wishlist ({wishlistCount})</span>
              </Link>
              <Link
                to="/cart"
                onClick={() => onOpenChange(false)}
                className="flex items-center gap-3 text-sm font-medium tracking-[0.1em] uppercase text-neutral-700 hover:text-black transition-colors text-left"
                aria-label={`Shopping Bag (${itemCount} items)`}
              >
                <ShoppingBag className="size-[20px]" />
                <span>Shopping Bag ({itemCount})</span>
              </Link>
            </div>
          </div>

          {/* Country & Currency Selectors at bottom */}
          <div className="p-6 border-t border-neutral-100 bg-neutral-50/50">
            <p className="text-xs tracking-[0.15em] uppercase text-neutral-500 mb-3 font-semibold">
              Select Region &amp; Currency
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  onSelectCountry("India");
                  onOpenChange(false);
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 border text-xs tracking-[0.08em] uppercase transition-all duration-200 ${
                  country === "India"
                    ? "border-[#111111] bg-black text-white font-medium"
                    : "border-neutral-200 text-neutral-600 hover:border-neutral-400 bg-white"
                }`}
              >
                🇮🇳 INR (₹)
              </button>
              <button
                onClick={() => {
                  onSelectCountry("Australia");
                  onOpenChange(false);
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 border text-xs tracking-[0.08em] uppercase transition-all duration-200 ${
                  country === "Australia"
                    ? "border-[#111111] bg-black text-white font-medium"
                    : "border-neutral-200 text-neutral-600 hover:border-neutral-400 bg-white"
                }`}
              >
                🇦🇺 AUD (A$)
              </button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

