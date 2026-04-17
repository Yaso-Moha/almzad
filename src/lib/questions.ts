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

  // Strict: never repeat questions for the same user, even if pool exhausted
  const unseen = pool.filter((q) => !seenIds.includes(q.id));
  if (unseen.length === 0) return null;

  const pick = unseen[Math.floor(Math.random() * unseen.length)];

  // mark as seen for this user (fire-and-forget — do not block the UI)
  if (userId) {
    void supabase
      .from("seen_questions")
      .insert({ user_id: userId, question_id: pick.id })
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

// Returns map of category -> total questions in DB
export async function categoryTotals(): Promise<Record<string, number>> {
  const { data } = await supabase.from("questions").select("category");
  if (!data) return {};
  const totals: Record<string, number> = {};
  for (const r of data) {
    const c = r.category as string;
    totals[c] = (totals[c] ?? 0) + 1;
  }
  return totals;
}

// Returns map of category -> seen count for the user
export async function userSeenByCategory(userId: string): Promise<Record<string, number>> {
  const { data } = await supabase
    .from("seen_questions")
    .select("question_id, questions!inner(category)")
    .eq("user_id", userId);
  if (!data) return {};
  const counts: Record<string, number> = {};
  for (const r of data as Array<{ questions: { category: string } | { category: string }[] }>) {
    const q = r.questions;
    const cat = Array.isArray(q) ? q[0]?.category : q?.category;
    if (cat) counts[cat] = (counts[cat] ?? 0) + 1;
  }
  return counts;
}

export async function resetSeenQuestions(userId: string): Promise<void> {
  await supabase.from("seen_questions").delete().eq("user_id", userId);
}
