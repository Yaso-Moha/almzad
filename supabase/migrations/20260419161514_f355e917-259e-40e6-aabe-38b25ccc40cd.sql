-- Backup snapshot of all questions before bulk insert
CREATE TABLE IF NOT EXISTS public.questions_backup_1 AS
SELECT * FROM public.questions;

-- Lock it down so it can't be modified by anyone
ALTER TABLE public.questions_backup_1 ENABLE ROW LEVEL SECURITY;

-- Add metadata note
COMMENT ON TABLE public.questions_backup_1 IS 'Backup #1 — taken before balancing categories to 70 questions each. Restore with: TRUNCATE questions; INSERT INTO questions SELECT * FROM questions_backup_1;';