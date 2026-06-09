-- CR-M02: Add risk_flag column to profiles
-- Run in Supabase Dashboard → SQL Editor

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS risk_flag boolean NOT NULL DEFAULT false;
