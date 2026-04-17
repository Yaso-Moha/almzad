// Helper to fetch a question for a category+difficulty avoiding seen ones
import { supabase } from "@/integrations/supabase/client";
import type { Difficulty, Question } from "./game-store";

export async function fetchQuestion(
  category: string,
  difficulty: Difficulty,
  seenIds: string[],
): Promise<Question | null> {
  // try unseen first
  const baseQ = supabase
    .from("questions")
    .select("id,category,difficulty,prompt,answers,min_count")
    .eq("category", category)
    .eq("difficulty", difficulty);

  const { data: pool } = await baseQ;
  if (!pool || pool.length === 0) return null;

  const unseen = pool.filter((q) => !seenIds.includes(q.id));
  const arr = unseen.length > 0 ? unseen : pool; // fallback إن استنفدت

  const pick = arr[Math.floor(Math.random() * arr.length)];
  return {
    id: pick.id,
    category: pick.category,
    difficulty: pick.difficulty,
    prompt: pick.prompt,
    answers: Array.isArray(pick.answers) ? (pick.answers as string[]) : [],
    min_count: pick.min_count,
  };
}

export async function listCategories(): Promise<string[]> {
  const { data } = await supabase.from("questions").select("category");
  if (!data) return [];
  return Array.from(new Set(data.map((r) => r.category as string)));
}
