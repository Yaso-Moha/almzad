-- Create game_sessions table to track played games
CREATE TABLE public.game_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  category TEXT,
  difficulty INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;

-- Anyone (including anon) can insert a session record
CREATE POLICY "Anyone can log game sessions"
ON public.game_sessions
FOR INSERT
WITH CHECK (true);

-- Users can read their own sessions
CREATE POLICY "Users can read own sessions"
ON public.game_sessions
FOR SELECT
USING (auth.uid() = user_id);

-- Admins can read all sessions
CREATE POLICY "Admins can read all sessions"
ON public.game_sessions
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_game_sessions_created_at ON public.game_sessions(created_at DESC);