// Helpers to fetch questions, list categories, and track seen questions per user
import { supabase } from "@/integrations/supabase/client";
import type { Difficulty, Question } from "./game-store";

export async function fetchQuestion(
  category: string,
  difficulty: Difficulty,
  userId: string | null,
): Promise<Question | null> {
  const { data: pool } = await supabase
    .from("questions")
    .select("id,category,difficulty,prompt,answers,min_count")
    .eq("category", category)
    .eq("difficulty", difficulty);

  if (!pool || pool.length === 0) return null;

  // get user's seen IDs from DB
  let seenIds: string[] = [];
  if (userId) {
    const { data: seen } = await supabase
      .from("seen_questions")
      .select("question_id")
      .eq("user_id", userId);
    seenIds = (seen ?? []).map((s) => s.question_id as string);
  }

  const unseen = pool.filter((q) => !seenIds.includes(q.id));
  const arr = unseen.length > 0 ? unseen : pool; // fallback إن استنفدت

  const pick = arr[Math.floor(Math.random() * arr.length)];

  // mark as seen for this user
  if (userId) {
    await supabase
      .from("seen_questions")
      .insert({ user_id: userId, question_id: pick.id })
      // ignore conflict (already seen)
      .select()
      .maybeSingle()
      .then(() => undefined, () => undefined);
  }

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
  return Array.from(new Set(data.map((r) => r.category as string))).sort();
}

export async function resetSeenQuestions(userId: string): Promise<void> {
  await supabase.from("seen_questions").delete().eq("user_id", userId);
}
