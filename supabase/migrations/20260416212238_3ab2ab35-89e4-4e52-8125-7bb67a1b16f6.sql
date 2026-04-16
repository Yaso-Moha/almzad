
-- Categories of questions (for stable ID reference)
CREATE TABLE public.questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL,
  difficulty INTEGER NOT NULL CHECK (difficulty IN (200, 400, 600)),
  prompt TEXT NOT NULL,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  min_count INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_questions_cat_diff ON public.questions(category, difficulty);

ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

-- Public read-only (no auth needed, no sensitive data)
CREATE POLICY "Anyone can read questions"
  ON public.questions
  FOR SELECT
  USING (true);
