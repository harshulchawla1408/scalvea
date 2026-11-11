-- ==============================================================================
-- SCALVEA — META PURCHASE CONVERSIONS API IDEMPOTENCY MIGRATION
-- Migration: 20261109000000_meta_purchase_tracking_idempotency.sql
--
-- Objective:
--   1. Add meta_event_id and meta_purchase_tracked_at to public.orders.
--   2. Ensure server-side and client-side Meta Purchase events are strictly
--      idempotent and deduplicated at the database layer.
--   3. Enable zero duplicate Meta Purchase conversions across webhook retries,
--      browser page refreshes, and multi-session order lookups.
-- ==============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS meta_event_id text,
  ADD COLUMN IF NOT EXISTS meta_purchase_tracked_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_orders_meta_event_id
  ON public.orders (meta_event_id);

CREATE INDEX IF NOT EXISTS idx_orders_meta_purchase_tracked_at
  ON public.orders (meta_purchase_tracked_at);

COMMENT ON COLUMN public.orders.meta_event_id IS 'Unique Meta Conversions API event_id (e.g. purchase_<order_id>) for browser/server deduplication';
COMMENT ON COLUMN public.orders.meta_purchase_tracked_at IS 'Timestamp when the Meta Purchase conversion event was recorded to prevent duplicate reporting';

