-- CR-M01: Add 'ops_review' to deposit_requests status CHECK constraint
-- Run in Supabase Dashboard → SQL Editor

ALTER TABLE public.deposit_requests
  DROP CONSTRAINT IF EXISTS deposit_requests_status_check;

ALTER TABLE public.deposit_requests
  ADD CONSTRAINT deposit_requests_status_check
  CHECK (status = ANY (ARRAY['pending','approved','rejected','ops_review']));
