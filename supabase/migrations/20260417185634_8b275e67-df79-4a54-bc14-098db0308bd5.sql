-- Add is_limited flag for questions with finite known answer sets (e.g., 7 wonders)
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS is_limited boolean NOT NULL DEFAULT false;