-- ==============================================================================
-- Migration: Enhance coupons table for extended coupon features & 100% test orders
-- Target: Scalvea Australia & International Coupon System
-- Date: 2026-10-31
-- ==============================================================================

-- 1. Ensure columns exist on public.coupons
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS discount_type text DEFAULT 'percentage';
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS discount_amount numeric(10,2) DEFAULT NULL;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS min_spend numeric(10,2) DEFAULT NULL;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS free_shipping boolean DEFAULT false;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS applicable_products text[] DEFAULT NULL;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS country text DEFAULT 'Australia';
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS description text DEFAULT NULL;

-- 2. Add validation constraint on discount_type (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_coupons_discount_type'
  ) THEN
    ALTER TABLE public.coupons
      ADD CONSTRAINT chk_coupons_discount_type
      CHECK (discount_type IN ('percentage', 'fixed'));
  END IF;
END $$;

-- 3. Add performance index on (code, is_active) for checkout lookups
CREATE INDEX IF NOT EXISTS idx_coupons_code_active 
ON public.coupons (code, is_active);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies:
-- (a) Anyone can read active coupons to validate them at checkout
DROP POLICY IF EXISTS "Anyone can read active coupons" ON public.coupons;
CREATE POLICY "Anyone can read active coupons" 
ON public.coupons FOR SELECT 
USING (is_active = true);

-- (b) Authenticated users / edge functions can update usage count on order completion
DROP POLICY IF EXISTS "Authenticated users can update coupon usage" ON public.coupons;
CREATE POLICY "Authenticated users can update coupon usage"
ON public.coupons FOR UPDATE
TO authenticated
USING (is_active = true)
WITH CHECK (is_active = true);

-- (c) Verified Admins can manage all coupons (create, edit, delete, inspect)
DROP POLICY IF EXISTS "Admins can manage coupons" ON public.coupons;
CREATE POLICY "Admins can manage coupons" 
ON public.coupons FOR ALL 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
      AND user_roles.role::text = 'admin'
  )
) 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
      AND user_roles.role::text = 'admin'
  )
);

-- 6. Insert or ensure test coupons exist for Australia order testing
-- (a) ASHI100: User-created 100% test coupon
INSERT INTO public.coupons (
  code, 
  discount_percentage, 
  discount_type, 
  is_active, 
  expires_at, 
  max_usage, 
  country, 
  free_shipping, 
  description
)
VALUES (
  'ASHI100', 
  100.00, 
  'percentage', 
  true, 
  '2026-11-30 00:00:00+00', 
  100, 
  'Australia', 
  true, 
  'Authorized 100% test coupon with free test shipping for Australia order flow verification'
)
ON CONFLICT (code) DO UPDATE SET
  discount_percentage = EXCLUDED.discount_percentage,
  discount_type = EXCLUDED.discount_type,
  is_active = EXCLUDED.is_active,
  expires_at = EXCLUDED.expires_at,
  free_shipping = EXCLUDED.free_shipping,
  country = EXCLUDED.country;

-- (b) TEST100: System fallback 100% test coupon
INSERT INTO public.coupons (
  code, 
  discount_percentage, 
  discount_type, 
  is_active, 
  expires_at, 
  max_usage, 
  country, 
  free_shipping, 
  description
)
VALUES (
  'TEST100', 
  100.00, 
  'percentage', 
  true, 
  '2026-12-31 23:59:59+00', 
  1000, 
  'Australia', 
  true, 
  'System test coupon for 100% discount orders with free test delivery'
)
ON CONFLICT (code) DO UPDATE SET
  discount_percentage = EXCLUDED.discount_percentage,
  discount_type = EXCLUDED.discount_type,
  is_active = EXCLUDED.is_active,
  free_shipping = EXCLUDED.free_shipping,
  country = EXCLUDED.country;

-- 7. Verification check
SELECT code, discount_percentage, discount_type, discount_amount, is_active, country, usage_count, max_usage, expires_at
FROM public.coupons
WHERE code IN ('ASHI100', 'TEST100');
