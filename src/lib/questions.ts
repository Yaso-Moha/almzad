// Helpers to fetch questions, list categories, and track seen questions (Supabase + offline built-in fallback)
import { getSupabaseClient } from "@/integrations/supabase/client";
import { LOCAL_QUESTIONS } from "./local-questions";
import type { Difficulty, Question } from "./game-store";

type QRow = {
  id: string;
  category: string;
  difficulty: number;
  prompt: string;
  answers: unknown;
  min_count: number;
  is_limited: boolean;
};

let _allQuestionsCache: { rows: QRow[]; at: number } | null = null;
let _seenCache: { userId: string; ids: Set<string>; at: number } | null = null;
let _allQuestionsInflight: Promise<QRow[]> | null = null;
const _seenInflight = new Map<string, Promise<Set<string>>>();

const QUESTIONS_TTL = 5 * 60_000;
const SEEN_TTL = 5 * 60_000;
const PAGE_SIZE = 1000;
const GUEST_SEEN_KEY = "almzad_guest_seen_ids_v2";

function getGuestSeenIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(GUEST_SEEN_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function saveGuestSeenIds(ids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GUEST_SEEN_KEY, JSON.stringify(Array.from(ids)));
  } catch {}
}

async function getAllQuestions(): Promise<QRow[]> {
  const now = Date.now();
  if (_allQuestionsCache && now - _allQuestionsCache.at < QUESTIONS_TTL) return _allQuestionsCache.rows;
  if (_allQuestionsInflight) return _allQuestionsInflight;

  _allQuestionsInflight = (async () => {
    const rows: QRow[] = [];
    const client = getSupabaseClient();
    if (client) {
      try {
        for (let from = 0; ; from += PAGE_SIZE) {
          const { data, error } = await client
            .from("questions")
            .select("id,category,difficulty,prompt,answers,min_count,is_limited")
            .range(from, from + PAGE_SIZE - 1);
          if (error || !data || data.length === 0) break;
          rows.push(...(data as unknown as QRow[]));
          if (data.length < PAGE_SIZE) break;
        }
      } catch {
        // Fall through cleanly to local bank
      }
    }

    // Use built-in Arabic question bank whenever Supabase is offline or empty
    const finalRows = rows.length > 0 ? rows : (LOCAL_QUESTIONS as QRow[]);
    _allQuestionsCache = { rows: finalRows, at: Date.now() };
    return finalRows;
  })();

  try {
    return await _allQuestionsInflight;
  } finally {
    _allQuestionsInflight = null;
  }
}

async function getSeenIds(userId: string | null): Promise<Set<string>> {
  if (!userId) return getGuestSeenIds();
  const client = getSupabaseClient();
  if (!client) return getGuestSeenIds();

  const now = Date.now();
  if (_seenCache && _seenCache.userId === userId && now - _seenCache.at < SEEN_TTL) return _seenCache.ids;
  const existing = _seenInflight.get(userId);
  if (existing) return existing;

  const p = (async () => {
    const ids = new Set<string>();
    try {
      for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await client
          .from("seen_questions")
          .select("question_id")
          .eq("user_id", userId)
          .range(from, from + PAGE_SIZE - 1);
        if (error || !data || data.length === 0) break;
        for (const s of data) ids.add(s.question_id as string);
        if (data.length < PAGE_SIZE) break;
      }
    } catch {}
    _seenCache = { userId, ids, at: Date.now() };
    return ids;
  })();

  _seenInflight.set(userId, p);
  try {
    return await p;
  } finally {
    _seenInflight.delete(userId);
  }
}

export function prefetchQuestionData(userId: string | null): void {
  void getAllQuestions();
  void getSeenIds(userId);
}

export async function fetchQuestion(
  category: string,
  difficulty: Difficulty | null,
  userId: string | null,
  excludeIds: string[] = [],
  options: { minAnswers?: number } = {},
): Promise<Question | null> {
  const [all, seenIds] = await Promise.all([getAllQuestions(), getSeenIds(userId)]);
  const minA = options.minAnswers ?? 0;

  let pool = all.filter((q) => {
    if (q.category !== category) return false;
    if (difficulty !== null && q.difficulty !== difficulty) return false;
    if (minA > 0) {
      const len = Array.isArray(q.answers) ? (q.answers as unknown[]).length : 0;
      if (len < minA) return false;
    }
    return true;
  });

  // Fallback to any difficulty in same category if exact difficulty exhausted
  if (pool.length === 0 && difficulty !== null) {
    pool = all.filter((q) => q.category === category);
  }
  if (pool.length === 0) return null;

  const exclude = new Set(excludeIds);
  let unseen = pool.filter((q) => !seenIds.has(q.id) && !exclude.has(q.id));
  // If user played all questions in this category, recycle gracefully excluding current match IDs
  if (unseen.length === 0) {
    unseen = pool.filter((q) => !exclude.has(q.id));
  }
  if (unseen.length === 0) unseen = pool;

  const pick = unseen[Math.floor(Math.random() * unseen.length)];

  seenIds.add(pick.id);
  const client = getSupabaseClient();
  if (userId && client) {
    void client
      .from("seen_questions")
      .insert({ user_id: userId, question_id: pick.id })
      .then(() => undefined, () => undefined);
  } else {
    saveGuestSeenIds(seenIds);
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

export async function userSeenByCategory(userId: string | null): Promise<Record<string, number>> {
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

export async function resetSeenQuestions(userId: string | null): Promise<void> {
  const client = getSupabaseClient();
  if (userId && client) {
    await client.from("seen_questions").delete().eq("user_id", userId);
    _seenCache = null;
  } else {
    saveGuestSeenIds(new Set());
  }
}

export function invalidateQuestionsCache(): void {
  _allQuestionsCache = null;
}
