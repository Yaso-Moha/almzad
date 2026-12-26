import { useEffect, useState } from "react";
import { getSupabaseClient, isSupabaseConfigured } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setLoading(false);
      return;
    }

    const { data: sub } = client.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      setUser(sess?.user ?? null);
    });

    client.auth
      .getSession()
      .then(({ data: { session: s } }) => {
        setSession(s);
        setUser(s?.user ?? null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => sub.subscription.unsubscribe();
  }, []);

  return { session, user, loading };
}

export async function signOut() {
  const client = getSupabaseClient();
  if (client) await client.auth.signOut();
}
