// Helpers to fetch questions, list categories, and track seen questions per user
import { supabase } from "@/integrations/supabase/client";
import type { Difficulty, Question } from "./game-store";

// Simple in-memory caches (per page session) to speed up repeat fetches
type QRow = { id: string; category: string; difficulty: number; prompt: string; answers: unknown; min_count: number; is_limited: boolean };
let _allQuestionsCache: { rows: QRow[]; at: number } | null = null;
let _seenCache: { userId: string; ids: Set<string>; at: number } | null = null;

const CACHE_TTL = 10_000; // 10s — short so newly added questions show up quickly

const PAGE_SIZE = 1000;

async function getAllQuestions(): Promise<QRow[]> {
  const now = Date.now();
  if (_allQuestionsCache && now - _allQuestionsCache.at < CACHE_TTL) return _allQuestionsCache.rows;
  // Supabase caps each query at 1000 rows by default — paginate to fetch the full set.
  const rows: QRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("questions")
      .select("id,category,difficulty,prompt,answers,min_count,is_limited")
      .range(from, from + PAGE_SIZE - 1);
    if (error || !data || data.length === 0) break;
    rows.push(...(data as unknown as QRow[]));
    if (data.length < PAGE_SIZE) break;
  }
  _allQuestionsCache = { rows, at: now };
  return rows;
}

async function getSeenIds(userId: string): Promise<Set<string>> {
  const now = Date.now();
  if (_seenCache && _seenCache.userId === userId && now - _seenCache.at < CACHE_TTL) return _seenCache.ids;
  const ids = new Set<string>();
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("seen_questions")
      .select("question_id")
      .eq("user_id", userId)
      .range(from, from + PAGE_SIZE - 1);
    if (error || !data || data.length === 0) break;
    for (const s of data) ids.add(s.question_id as string);
    if (data.length < PAGE_SIZE) break;
  }
  _seenCache = { userId, ids, at: now };
  return ids;
}

export async function fetchQuestion(
  category: string,
  difficulty: Difficulty | null,
  userId: string | null,
  excludeIds: string[] = [],
  options: { minAnswers?: number } = {},
): Promise<Question | null> {
  const all = await getAllQuestions();
  const minA = options.minAnswers ?? 0;
  const pool = all.filter((q) => {
    if (q.category !== category) return false;
    if (difficulty !== null && q.difficulty !== difficulty) return false;
    if (minA > 0) {
      const len = Array.isArray(q.answers) ? (q.answers as unknown[]).length : 0;
      if (len < minA) return false;
    }
    return true;
  });
  if (pool.length === 0) return null;

  const seenIds = userId ? await getSeenIds(userId) : new Set<string>();
  const exclude = new Set(excludeIds);
  const unseen = pool.filter((q) => !seenIds.has(q.id) && !exclude.has(q.id));
  if (unseen.length === 0) return null;

  const pick = unseen[Math.floor(Math.random() * unseen.length)];

  if (userId) {
    seenIds.add(pick.id);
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
    is_limited: !!pick.is_limited,
  };
}

export async function listCategories(): Promise<string[]> {
  const all = await getAllQuestions();
  return Array.from(new Set(all.map((r) => r.category))).sort();
}

export async function categoryTotals(): Promise<Record<string, number>> {
  const all = await getAllQuestions();
  const totals: Record<string, number> = {};
  for (const r of all) totals[r.category] = (totals[r.category] ?? 0) + 1;
  return totals;
}

export async function userSeenByCategory(userId: string): Promise<Record<string, number>> {
  const all = await getAllQuestions();
  const seen = await getSeenIds(userId);
  const byId = new Map(all.map((r) => [r.id, r.category]));
  const counts: Record<string, number> = {};
  for (const id of seen) {
    const cat = byId.get(id);
    if (cat) counts[cat] = (counts[cat] ?? 0) + 1;
  }
  return counts;
}

export async function resetSeenQuestions(userId: string): Promise<void> {
  await supabase.from("seen_questions").delete().eq("user_id", userId);
  _seenCache = null;
}
