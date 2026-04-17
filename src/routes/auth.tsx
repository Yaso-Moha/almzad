import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Crown, Sparkles } from "lucide-react";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/" });
  }, [user, loading, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const redirectUrl = `${window.location.origin}/`;
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectUrl,
            data: { display_name: displayName || email.split("@")[0] },
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "حدث خطأ";
      setErr(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md bg-card p-8 shadow-gold-lg animate-fade-in">
        <div className="mb-6 flex items-center justify-center gap-3">
          <Crown className="h-9 w-9 text-gold" />
          <h1 className="text-3xl font-black text-gold-gradient">المَزاد</h1>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-secondary p-1">
          <button
            onClick={() => setMode("signin")}
            className={`rounded-md py-2 text-sm font-bold transition-all ${
              mode === "signin" ? "bg-gold-gradient text-primary-foreground shadow-gold" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            تسجيل الدخول
          </button>
          <button
            onClick={() => setMode("signup")}
            className={`rounded-md py-2 text-sm font-bold transition-all ${
              mode === "signup" ? "bg-gold-gradient text-primary-foreground shadow-gold" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            حساب جديد
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === "signup" && (
            <div className="animate-fade-in">
              <Label>الاسم المعروض</Label>
              <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-1 bg-background" placeholder="اسمك" />
            </div>
          )}
          <div>
            <Label>البريد الإلكتروني</Label>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 bg-background" placeholder="you@example.com" />
          </div>
          <div>
            <Label>كلمة المرور</Label>
            <Input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 bg-background" placeholder="••••••••" />
          </div>

          {err && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {err}
            </div>
          )}

          <Button type="submit" disabled={busy} className="w-full bg-gold-gradient text-lg font-black text-primary-foreground hover-scale shadow-gold">
            <Sparkles className="ml-1 h-4 w-4" />
            {busy ? "..." : mode === "signup" ? "إنشاء الحساب" : "دخول"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link to="/" className="hover:text-gold">العودة للصفحة الرئيسية</Link>
        </p>
      </Card>
    </div>
  );
}
