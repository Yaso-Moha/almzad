import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

let _supabase: SupabaseClient<Database> | null = null;

export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (!isSupabaseConfigured) return null;
  if (!_supabase) {
    _supabase = createClient<Database>(SUPABASE_URL!, SUPABASE_KEY!, {
      auth: {
        storage: typeof window !== "undefined" ? localStorage : undefined,
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return _supabase;
}

// Chainable offline no-op so legacy supabase.from(...).insert(...) never throws in Guest/Static mode
function createOfflineQuery(): unknown {
  const result = Promise.resolve({ data: null, error: null });
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(_t, prop) {
      if (prop === "then") return result.then.bind(result);
      if (prop === "catch") return result.catch.bind(result);
      if (prop === "finally") return result.finally.bind(result);
      return () => new Proxy({}, handler);
    },
  };
  return new Proxy({}, handler);
}

export const supabase = new Proxy({} as SupabaseClient<Database>, {
  get(_, prop, receiver) {
    const client = getSupabaseClient();
    if (!client) {
      return () => createOfflineQuery();
    }
    return Reflect.get(client, prop, receiver);
  },
});
