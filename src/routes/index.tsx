import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGame, type Difficulty, type TeamId, type Question, type GameMode } from "@/lib/game-store";
import { fetchQuestion, listCategories, resetSeenQuestions, categoryTotals, userSeenByCategory, prefetchQuestionData } from "@/lib/questions";
import { useAuth, signOut } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import {
  Trophy, Crown, Zap, Minus, Snowflake, Swords, Sparkles,
  History as HistoryIcon, ArrowRight, LogOut, X, RotateCcw, User as UserIcon,
  Eye, Play, Flag, Plus, Pencil, Shuffle, Pause, Repeat, Bolt, Gavel, Trash2, Shield,
} from "lucide-react";
import { CategoryIcon } from "@/lib/category-icons";
import { useIsAdmin } from "@/lib/use-role";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  component: GamePage,
});

function GamePage() {
  const { user, loading } = useAuth();
  const phase = useGame((s) => s.phase);
  const exitMatch = useGame((s) => s.exitMatch);
  const [confirmEnd, setConfirmEnd] = useState(false);

  useEffect(() => {
    prefetchQuestionData(user?.id ?? null);
  }, [user]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-gold text-lg font-bold">جارٍ تجهيز ساحة المزاد...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-5 md:px-8">
      <header className="relative z-50 mx-auto mb-6 flex max-w-7xl items-center justify-between rounded-2xl border border-gold/20 bg-card/75 px-4 py-3 backdrop-blur-md shadow-gold animate-fade-in">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-gradient text-primary-foreground shadow-gold">
            <Crown className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black leading-none text-gold-gradient md:text-3xl">المَزاد</h1>
            <p className="mt-0.5 hidden text-[11px] font-medium text-muted-foreground sm:block">ساحة التحدي العربية · الإصدار 2.0</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {phase !== "setup" && phase !== "finished" && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setConfirmEnd(true)}
              className="gap-2 hover-scale"
            >
              <X className="h-4 w-4" /> إنهاء المباراة
            </Button>
          )}
          <AdminLink />
          <Link to="/history">
            <Button variant="ghost" size="sm" className="gap-2 hover-scale">
              <HistoryIcon className="h-4 w-4" /> السجل
            </Button>
          </Link>
          <UserMenu />
        </div>
      </header>

      <AlertDialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <AlertDialogContent className="border-gold/30 bg-card text-right">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-gold-gradient text-xl">
              إنهاء المباراة الحالية؟
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              ستخرج من المباراة الحالية وتعود إلى شاشة الإعداد. لن يتم حفظ المباراة في السجل.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2 sm:flex-row-reverse sm:space-x-0">
            <AlertDialogAction
              onClick={() => {
                exitMatch();
                toast.success("تم إنهاء المباراة");
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              نعم، أنهِ المباراة
            </AlertDialogAction>
            <AlertDialogCancel className="mt-0">تراجع</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <main className="mx-auto max-w-7xl">
        {phase === "setup" && <SetupScreen />}
        {phase === "board" && <BoardScreen />}
        {phase === "bidding" && <BiddingScreen />}
        {phase === "playing" && <PlayingScreen />}
        {phase === "reveal" && <RevealScreen />}
        {phase === "lightning_board" && <LightningBoard />}
        {phase === "lightning_playing" && <LightningPlaying />}
        {phase === "finished" && <FinishedScreen />}
      </main>
    </div>
  );
}

function UserMenu() {
  const { user } = useAuth();
  const clearMatchHistory = useGame((s) => s.clearMatchHistory);
  const resetAll = useGame((s) => s.resetAll);
  const [open, setOpen] = useState(false);
  const [confirmSeen, setConfirmSeen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const name = user
    ? ((user.user_metadata?.display_name as string) || user.email?.split("@")[0] || "لاعب")
    : "لاعب ضيف";

  const doResetSeen = async () => {
    await resetSeenQuestions(user?.id ?? null);
    setOpen(false);
    setConfirmSeen(false);
    toast.success("تم مسح سجل الأسئلة المشاهدة بنجاح");
  };

  const doResetEverything = async () => {
    await resetSeenQuestions(user?.id ?? null);
    clearMatchHistory();
    resetAll();
    setOpen(false);
    setConfirmReset(false);
    toast.success("تمت تهيئة الجلسة بالكامل ✓");
  };

  return (
    <div className="relative">
      <Button variant="ghost" size="sm" onClick={() => setOpen((v) => !v)} className="gap-2 hover-scale">
        <UserIcon className="h-4 w-4" /> {name}
      </Button>
      {open && (
        <div className="absolute left-0 top-full z-[100] mt-2 w-72 rounded-lg border border-border bg-card p-2 shadow-gold-lg animate-fade-in">
          <div className="px-3 py-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">الحساب</div>
          <button onClick={() => setConfirmSeen(true)} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-right text-sm hover:bg-accent transition-colors">
            <RotateCcw className="h-4 w-4" /> مسح الأسئلة المشاهدة
          </button>
          <button
            onClick={() => setConfirmReset(true)}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-right text-sm text-destructive hover:bg-destructive/10 transition-colors"
          >
            <Trash2 className="h-4 w-4" /> تهيئة الحساب من جديد
          </button>
          <div className="my-1 border-t border-border" />
          {user ? (
            <button onClick={signOut} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-right text-sm text-destructive hover:bg-destructive/10 transition-colors">
              <LogOut className="h-4 w-4" /> تسجيل الخروج
            </button>
          ) : (
            <Link to="/auth" onClick={() => setOpen(false)} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-right text-sm text-gold hover:bg-accent transition-colors">
              <UserIcon className="h-4 w-4" /> تسجيل الدخول (اختياري)
            </Link>
          )}
        </div>
      )}

      <AlertDialog open={confirmSeen} onOpenChange={setConfirmSeen}>
        <AlertDialogContent className="border-gold/30 bg-card text-right">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-gold-gradient text-xl flex items-center gap-2 justify-end">
              مسح الأسئلة المشاهدة
              <RotateCcw className="h-5 w-5 text-gold" />
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              سيتم حذف سجل الأسئلة التي شاهدتها سابقًا، وستظهر لك جميع الأسئلة من جديد كأنك تلعب لأول مرة. لن يتأثر سجل المباريات.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2 sm:flex-row-reverse sm:space-x-0">
            <AlertDialogAction onClick={doResetSeen} className="bg-gold-gradient text-background hover:opacity-90">
              نعم، امسح السجل
            </AlertDialogAction>
            <AlertDialogCancel className="mt-0">تراجع</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent className="border-destructive/40 bg-card text-right">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive text-xl flex items-center gap-2 justify-end">
              تهيئة الحساب بالكامل
              <Trash2 className="h-5 w-5" />
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base space-y-2">
              <span className="block">سيؤدي هذا الإجراء إلى حذف:</span>
              <span className="block rounded-md bg-destructive/10 p-3 text-foreground">
                • جميع الأسئلة المشاهدة<br />
                • كامل سجل المباريات السابقة<br />
                • المباراة الحالية إن وجدت
              </span>
              <span className="block font-semibold text-destructive">⚠️ لا يمكن التراجع عن هذا الإجراء.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2 sm:flex-row-reverse sm:space-x-0">
            <AlertDialogAction onClick={doResetEverything} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              نعم، أعد تهيئة حسابي
            </AlertDialogAction>
            <AlertDialogCancel className="mt-0">تراجع</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function AdminLink() {
  const { isAdmin, loading } = useIsAdmin();
  if (loading || !isAdmin) return null;
  return (
    <Link to="/admin">
      <Button variant="ghost" size="sm" className="gap-2 hover-scale text-gold">
        <Shield className="h-4 w-4" /> الإدارة
      </Button>
    </Link>
  );
}


function SetupScreen() {
  const setupGame = useGame((s) => s.setupGame);
  const { user } = useAuth();
  const [mode, setMode] = useState<GameMode>("classic");
  const [teamA, setTeamA] = useState("الأسود");
  const [teamB, setTeamB] = useState("النسور");
  const [referee, setReferee] = useState(false);
  const [powerUpsEnabled, setPowerUpsEnabled] = useState(true);
  const [allCats, setAllCats] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [seenByCat, setSeenByCat] = useState<Record<string, number>>({});

  useEffect(() => {
    listCategories().then(setAllCats);
    categoryTotals().then(setTotals);
    userSeenByCategory(user?.id ?? null).then(setSeenByCat);
  }, [user]);

  const pickRandomFour = () => {
    const shuffled = [...allCats].sort(() => Math.random() - 0.5);
    setSelected(shuffled.slice(0, 4));
  };

  const minRequired = 4;
  const maxAllowed = 6;

  const toggleCat = (c: string) => {
    setSelected((prev) => {
      if (prev.includes(c)) return prev.filter((x) => x !== c);
      if (prev.length >= maxAllowed) return prev;
      return [...prev, c];
    });
  };

  const start = () => {
    if (selected.length < minRequired) return;
    // Log a game session (fire-and-forget; works for guests too via permissive RLS)
    void supabase
      .from("game_sessions")
      .insert({ user_id: user?.id ?? null, category: selected[0] ?? null, difficulty: null })
      .then(() => undefined, () => undefined);
    setupGame({ mode, teamAName: teamA, teamBName: teamB, categories: selected, refereeMode: referee, powerUpsEnabled });
  };

  const [showRules, setShowRules] = useState(false);

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      {/* HERO STUDIO STAGE BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-gold/25 bg-gradient-to-br from-[#131b31] via-[#0c1222] to-[#080c17] p-6 md:p-8 shadow-gold-lg">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[520px] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #f3c86b 0%, transparent 70%)" }}
        />
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3.5 py-1 text-xs font-bold text-gold">
              <Sparkles className="h-3.5 w-3.5" />
              <span>ساحة التحدي التفاعلية · {Object.values(totals).reduce((a, b) => a + b, 0) || 48} سؤال جاهز</span>
            </div>
            <h2 className="text-3xl font-black tracking-tight text-foreground md:text-4xl">
              جاهز تدخل <span className="text-gold-gradient">المَزاد الكبير</span>؟
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground md:text-base">
              زايد بعدد الإجابات اللي يقدر فريقك يجيبها، استخدم القدرات الخاصة في اللحظة الحاسمة، واخطف النقاط من خصمك.
            </p>
          </div>

          {/* Segmented Studio Mode Switcher */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => setMode("classic")}
              className={`group flex items-start gap-3 rounded-2xl border-2 px-5 py-4 text-right transition-all hover-scale ${
                mode === "classic"
                  ? "border-gold bg-gold-gradient text-primary-foreground shadow-gold"
                  : "border-white/10 bg-white/[0.04] text-foreground hover:border-gold/40"
              }`}
            >
              <Gavel className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <div className="font-black text-base">المزاد الكبير</div>
                <div className={`text-xs mt-0.5 ${mode === "classic" ? "text-primary-foreground/85" : "text-muted-foreground"}`}>
                  مزايدة + 200/400/600 + قدرات
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMode("lightning")}
              className={`group flex items-start gap-3 rounded-2xl border-2 px-5 py-4 text-right transition-all hover-scale ${
                mode === "lightning"
                  ? "border-gold bg-gold-gradient text-primary-foreground shadow-gold"
                  : "border-white/10 bg-white/[0.04] text-foreground hover:border-gold/40"
              }`}
            >
              <Bolt className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <div className="font-black text-base">التحدي السريع</div>
                <div className={`text-xs mt-0.5 ${mode === "lightning" ? "text-primary-foreground/85" : "text-muted-foreground"}`}>
                  30 ثانية حماس بدون مزايدة
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* TEAM VERSUS ARENA STRIP */}
      <section className="rounded-3xl border border-white/10 bg-card/85 p-5 backdrop-blur-md">
        <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
          {/* Team A - Ruby Glow */}
          <div className="rounded-2xl border border-red-500/35 bg-gradient-to-l from-red-500/15 to-transparent p-4">
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-red-400">
              <span>الفريق الأول</span>
              <span className="rounded-full bg-red-500/20 px-2 py-0.5">TEAM A</span>
            </div>
            <Input
              value={teamA}
              onChange={(e) => setTeamA(e.target.value)}
              className="border-red-500/30 bg-background/80 text-base font-black text-foreground focus-visible:ring-red-400"
            />
          </div>

          {/* Center VS Emblem */}
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-gold bg-gold-gradient text-sm font-black text-primary-foreground shadow-gold">
            VS
          </div>

          {/* Team B - Royal Sapphire Glow */}
          <div className="rounded-2xl border border-sky-500/35 bg-gradient-to-r from-sky-500/15 to-transparent p-4">
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-sky-400">
              <span>الفريق الثاني</span>
              <span className="rounded-full bg-sky-500/20 px-2 py-0.5">TEAM B</span>
            </div>
            <Input
              value={teamB}
              onChange={(e) => setTeamB(e.target.value)}
              className="border-sky-500/30 bg-background/80 text-base font-black text-foreground focus-visible:ring-sky-400"
            />
          </div>
        </div>

        {/* Power-Ups, Referee & Rules Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {mode === "classic" && (
              <>
                <button
                  type="button"
                  onClick={() => setPowerUpsEnabled((v) => !v)}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all ${
                    powerUpsEnabled
                      ? "border-gold/70 bg-gold/15 text-gold shadow-sm"
                      : "border-white/10 bg-white/[0.04] text-muted-foreground"
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>القدرات الخاصة: {powerUpsEnabled ? "مفعّلة ✓" : "متوقفة"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReferee((v) => !v)}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all ${
                    referee
                      ? "border-gold/70 bg-gold/15 text-gold shadow-sm"
                      : "border-white/10 bg-white/[0.04] text-muted-foreground"
                  }`}
                >
                  <Gavel className="h-3.5 w-3.5" />
                  <span>وضع الحكم: {referee ? "مفعّل ✓" : "متوقف"}</span>
                </button>
              </>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowRules((v) => !v)}
            className="gap-1.5 text-xs font-bold text-muted-foreground hover:text-gold"
          >
            <Eye className="h-3.5 w-3.5" />
            {showRules ? "إخفاء القوانين" : "كيف تلعب؟"}
          </Button>
        </div>

        {showRules && (
          <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 md:grid-cols-2 animate-fade-in">
            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-4">
              <div className="mb-2 flex items-center gap-2 font-black text-gold">
                <Gavel className="h-4 w-4" /> المزاد الكبير
              </div>
              <ol className="list-inside list-decimal space-y-1 text-xs leading-relaxed text-muted-foreground">
                <li>اختر 4 إلى 6 فئات لتظهر لوحة النقاط (200 / 400 / 600).</li>
                <li>زايدوا على عدد الإجابات؛ صاحب أعلى مزايدة يحاول تحقيق رقمه.</li>
                <li>النجاح = نقاط كاملة، الفشل = نقاط للخصم.</li>
              </ol>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="mb-2 flex items-center gap-2 font-black text-foreground">
                <Bolt className="h-4 w-4 text-gold" /> التحدي السريع
              </div>
              <ol className="list-inside list-decimal space-y-1 text-xs leading-relaxed text-muted-foreground">
                <li>5 أسئلة سريعة لكل فئة بدون مزايدة.</li>
                <li>30 ثانية لذكر أكبر عدد من الإجابات الصحيحة.</li>
                <li>احصد 200 / 400 / 600 نقطة حسب أدائكم.</li>
              </ol>
            </div>
          </div>
        )}
      </section>

      {/* SYMMETRICAL 4x2 CATEGORY ARENA GRID */}
      <section className="rounded-3xl border border-gold/20 bg-card/85 p-6 shadow-gold">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-2xl font-black text-gold">اختر فئات التحدي</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              اختر من {minRequired} إلى {maxAllowed} فئات للبدء ({selected.length} / {maxAllowed} مختارة)
            </p>
          </div>
          <div className="flex items-center gap-2">
            {selected.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelected([])}
                className="text-xs text-muted-foreground hover:text-destructive"
              >
                مسح الاختيار
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={pickRandomFour}
              disabled={allCats.length < 4}
              className="gap-1.5 rounded-full border-gold/45 bg-gold/10 px-4 text-xs font-bold text-gold hover:bg-gold/20"
            >
              <Shuffle className="h-3.5 w-3.5" /> اختيار عشوائي (4 فئات)
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {allCats.map((c) => {
            const on = selected.includes(c);
            const total = totals[c] ?? 0;
            const seen = seenByCat[c] ?? 0;
            const pct = total > 0 ? Math.min(100, Math.round((seen / total) * 100)) : 0;
            const disabled = !on && selected.length >= maxAllowed;
            return (
              <button
                key={c}
                onClick={() => toggleCat(c)}
                disabled={disabled}
                className={`group relative flex flex-col items-center justify-between gap-3 overflow-hidden rounded-2xl border-2 p-4 text-center transition-all hover-scale disabled:opacity-35 disabled:hover:scale-100 ${
                  on
                    ? "border-gold bg-gradient-to-b from-gold/25 via-gold/10 to-card shadow-gold"
                    : "border-white/10 bg-white/[0.03] hover:border-gold/45 hover:bg-white/[0.06]"
                }`}
              >
                {on && (
                  <span className="absolute left-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-gold text-[11px] font-black text-primary-foreground">
                    ✓
                  </span>
                )}
                <CategoryIcon name={c} size={24} />
                <div>
                  <div className={`text-sm font-black leading-snug ${on ? "text-gold" : "text-foreground"}`}>
                    {c}
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-muted-foreground tabular-nums">
                    {total} أسئلة · {pct}%
                  </div>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gold transition-all duration-500"
                    style={{ width: `${Math.max(pct, on ? 100 : 0)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* LAUNCH ACTION BAR */}
        <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-gold/25 bg-background/70 p-4 sm:flex-row">
          <div className="text-sm font-bold text-muted-foreground">
            {selected.length < minRequired ? (
              <span>اختر <span className="text-gold">{minRequired - selected.length}</span> فئات إضافية لتفعيل زر البدء</span>
            ) : (
              <span className="text-emerald-400">✓ جاهز للانطلاق — {selected.length} فئات مختارة ({mode === "classic" ? "المزاد الكبير" : "التحدي السريع"})</span>
            )}
          </div>
          <Button
            onClick={start}
            disabled={selected.length < minRequired || selected.length > maxAllowed}
            className="w-full sm:w-auto min-w-[220px] rounded-full bg-gold-gradient px-8 py-6 text-base font-black text-primary-foreground transition-all hover:opacity-95 hover-scale shadow-gold disabled:opacity-40"
          >
            <Play className="ml-2 h-5 w-5 fill-current" />
            ابدأ المزاد الآن
          </Button>
        </div>
      </section>
    </div>
  );
}

// =============== BOARD (CLASSIC) ===============
function BoardScreen() {
  const selectedCategories = useGame((s) => s.selectedCategories);
  const takenCells = useGame((s) => s.takenCells);
  const turn = useGame((s) => s.turn);
  const teamA = useGame((s) => s.teamA);
  const teamB = useGame((s) => s.teamB);
  const pickCell = useGame((s) => s.pickCell);
  const switchTurn = useGame((s) => s.switchTurn);
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const [totals, setTotals] = useState<Record<string, number>>({});
  const [seenByCat, setSeenByCat] = useState<Record<string, number>>({});

  useEffect(() => {
    categoryTotals().then(setTotals);
    if (user) userSeenByCategory(user.id).then(setSeenByCat);
  }, [user]);

  const isTaken = (c: string, d: Difficulty, slot: 0 | 1) =>
    takenCells.some((x) => x.category === c && x.difficulty === d && x.slot === slot);

  const handlePick = async (c: string, d: Difficulty, slot: 0 | 1) => {
    if (isTaken(c, d, slot) || loading) return;
    setLoading(true);
    try {
      const q = await fetchQuestion(c, d, user?.id ?? null, []);
      if (q) pickCell(c, d, slot, q);
      else alert("انتهت الأسئلة الجديدة في هذه الفئة لهذه الصعوبة. اختر فئة أخرى أو أعد تعيين الأسئلة المشاهدة من قائمة المستخدم.");
    } finally {
      setLoading(false);
    }
  };

  const turnTeam = turn === "A" ? teamA : teamB;

  return (
    <div className="space-y-5 animate-fade-in">
      <ScoreBar />

      <Card className="bg-card p-4 shadow-gold">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-gold">
            دور <span className={turn === "A" ? "text-[var(--team-a)]" : "text-[var(--team-b)]"}>{turnTeam.name}</span> لاختيار الفئة
          </h2>
          <Button onClick={switchTurn} variant="outline" size="sm" className="gap-2 hover-scale">
            <Repeat className="h-4 w-4" /> تبديل الدور
          </Button>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {selectedCategories.map((c) => {
            const total = totals[c] ?? 0;
            const seen = seenByCat[c] ?? 0;
            const pct = total > 0 ? Math.min(100, Math.round((seen / total) * 100)) : 0;
            const complete = pct >= 100;
            return (
              <div key={c} className="rounded-xl border border-border bg-background/40 p-4 transition-all hover:border-gold/50 hover:shadow-gold">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <CategoryIcon name={c} size={18} />
                    <div className="text-base font-black text-foreground truncate">{c}</div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${complete ? "bg-gold-gradient text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                    {complete ? "مكتمل ✓" : `${pct}%`}
                  </span>
                </div>
                <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div className="h-full bg-gold-gradient transition-all duration-700" style={{ width: `${pct}%` }} />
                </div>

                <div className="space-y-2">
                  {([200, 400, 600] as Difficulty[]).map((d) => (
                    <div key={d} className="grid grid-cols-2 gap-2">
                      {([0, 1] as const).map((slot) => {
                        const taken = isTaken(c, d, slot);
                        const slotColor = slot === 0 ? "var(--team-a)" : "var(--team-b)";
                        const teamLabel = slot === 0 ? teamA.name : teamB.name;
                        return (
                          <button
                            key={slot}
                            disabled={taken || loading}
                            onClick={() => handlePick(c, d, slot)}
                            title={teamLabel}
                            style={
                              taken
                                ? undefined
                                : {
                                    borderColor: slotColor,
                                    backgroundImage: `linear-gradient(135deg, color-mix(in oklab, ${slotColor} 75%, white 5%), ${slotColor}, color-mix(in oklab, ${slotColor} 70%, black 20%))`,
                                    boxShadow: `0 8px 24px -8px color-mix(in oklab, ${slotColor} 60%, transparent)`,
                                  }
                            }
                            className={`rounded-lg border-2 py-2.5 text-base font-black transition-all ${
                              taken
                                ? "cursor-not-allowed border-muted bg-muted/30 text-muted-foreground line-through"
                                : "text-white hover:scale-105 active:scale-95"
                            }`}
                          >
                            {d}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

// =============== SCORE BAR ===============
function ScoreBar() {
  const teamA = useGame((s) => s.teamA);
  const teamB = useGame((s) => s.teamB);
  const turn = useGame((s) => s.turn);
  const adjustScore = useGame((s) => s.adjustScore);
  return (
    <div className="grid grid-cols-2 gap-3">
      <TeamCard team={teamA} active={turn === "A"} color="var(--team-a)" onAdjust={(d) => adjustScore("A", d)} />
      <TeamCard team={teamB} active={turn === "B"} color="var(--team-b)" onAdjust={(d) => adjustScore("B", d)} />
    </div>
  );
}
function TeamCard({ team, active, color, onAdjust }: { team: { name: string; score: number }; active: boolean; color: string; onAdjust: (delta: number) => void }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState("");
  return (
    <Card className="bg-card p-4 transition-all" style={{ borderColor: color, borderWidth: active ? 2 : 1 }}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">{active ? "الدور الحالي" : "الفريق"}</div>
          <div className="text-lg font-bold truncate" style={{ color }}>{team.name}</div>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => onAdjust(-50)} className="grid h-7 w-7 place-items-center rounded-md border border-border bg-background/60 text-foreground hover:border-destructive/50 hover:text-destructive transition-colors" title="-50" aria-label="إنقاص النقاط">
            <Minus className="h-3.5 w-3.5" />
          </button>
          <div className="text-3xl font-black text-gold tabular-nums">{team.score}</div>
          <button onClick={() => onAdjust(50)} className="grid h-7 w-7 place-items-center rounded-md border border-border bg-background/60 text-foreground hover:border-gold/60 hover:text-gold transition-colors" title="+50" aria-label="زيادة النقاط">
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => { setEditing((v) => !v); setVal(""); }} className="grid h-7 w-7 place-items-center rounded-md border border-border bg-background/60 text-foreground hover:border-gold/60 hover:text-gold transition-colors" title="تعديل النقاط" aria-label="تعديل النقاط">
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      {editing && (
        <div className="mt-2 flex items-center gap-2 animate-fade-in">
          <Input
            type="number" inputMode="numeric" placeholder="مثال: 100 أو -100"
            value={val} onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const n = parseInt(val, 10);
                if (Number.isFinite(n)) { onAdjust(n); setEditing(false); setVal(""); }
              }
            }}
            className="h-8 bg-background"
          />
          <Button size="sm" onClick={() => {
            const n = parseInt(val, 10);
            if (Number.isFinite(n)) { onAdjust(n); setEditing(false); setVal(""); }
          }} className="h-8 bg-gold-gradient text-primary-foreground">تطبيق</Button>
        </div>
      )}
    </Card>
  );
}

// =============== BIDDING ===============
function BiddingScreen() {
  const currentCategory = useGame((s) => s.currentCategory);
  const currentDifficulty = useGame((s) => s.currentDifficulty);
  const currentQuestion = useGame((s) => s.currentQuestion);
  const teamA = useGame((s) => s.teamA);
  const teamB = useGame((s) => s.teamB);
  const currentBid = useGame((s) => s.currentBid);
  const currentBidder = useGame((s) => s.currentBidder);
  const powerUpsEnabled = useGame((s) => s.powerUpsEnabled);
  const placeBid = useGame((s) => s.placeBid);
  const togglePowerUp = useGame((s) => s.togglePowerUp);
  const startPlaying = useGame((s) => s.startPlaying);
  const activePowerUps = useGame((s) => s.activePowerUps);
  const goBackToBoard = useGame((s) => s.goBackToBoard);
  const replaceCurrentQuestion = useGame((s) => s.replaceCurrentQuestion);
  const { user } = useAuth();

  const [customA, setCustomA] = useState("");
  const [customB, setCustomB] = useState("");
  const [swapping, setSwapping] = useState(false);
  const [skippedIds, setSkippedIds] = useState<string[]>([]);

  if (!currentQuestion || !currentDifficulty || !currentCategory) return null;

  const bidBy = (team: TeamId, by: number) => placeBid(team, currentBid + by);
  const bidCustom = (team: TeamId, raw: string) => {
    const n = parseInt(raw, 10);
    if (Number.isFinite(n) && n > currentBid) placeBid(team, n);
    if (team === "A") setCustomA(""); else setCustomB("");
  };

  const handleSwap = async () => {
    if (swapping) return;
    setSwapping(true);
    try {
      const exclude = [...skippedIds, currentQuestion.id];
      const q = await fetchQuestion(currentCategory, currentDifficulty, user?.id ?? null, exclude);
      if (q) {
        setSkippedIds(exclude);
        replaceCurrentQuestion(q);
      } else {
        alert("لا توجد أسئلة جديدة لاستبدالها في هذه الفئة/الصعوبة.");
      }
    } finally {
      setSwapping(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <ScoreBar />

      <Card className="bg-card p-6 shadow-gold-lg">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="rounded-full bg-secondary px-3 py-1 text-muted-foreground">
            {currentCategory} • صعوبة {currentDifficulty}
          </span>
          <div className="flex gap-2">
            <Button onClick={handleSwap} disabled={swapping} variant="outline" size="sm" className="gap-2 hover-scale">
              <Shuffle className="h-4 w-4" /> {swapping ? "..." : "تغيير السؤال"}
            </Button>
            <Button onClick={goBackToBoard} variant="outline" size="sm" className="gap-2 hover-scale">
              <ArrowRight className="h-4 w-4" /> رجوع للوحة
            </Button>
          </div>
        </div>
        <h2 className="mb-2 text-2xl font-black text-gold md:text-3xl">
          {currentQuestion.prompt}
        </h2>
        <p className="mb-6 text-sm text-muted-foreground">ابدأ المزايدة من 0 — أعلى مزاد يأخذ الدور.</p>

        <div className="mb-6 flex items-center justify-center gap-4">
          <div className="text-center">
            <div className="text-xs text-muted-foreground">المزاد الحالي</div>
            <div className="text-6xl font-black text-gold-gradient transition-all">{currentBid}</div>
            <div className="text-xs text-muted-foreground">
              {currentBidder ? `${currentBidder === "A" ? teamA.name : teamB.name} يحوز المزاد` : "لم تبدأ المزايدة"}
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {([
            { team: "A" as TeamId, t: teamA, color: "var(--team-a)", custom: customA, setCustom: setCustomA },
            { team: "B" as TeamId, t: teamB, color: "var(--team-b)", custom: customB, setCustom: setCustomB },
          ]).map(({ team, t, color, custom, setCustom }) => (
            <div key={team} className="rounded-xl border-2 p-4 transition-all hover:shadow-gold" style={{ borderColor: color }}>
              <div className="mb-2 text-center text-lg font-bold" style={{ color }}>{t.name}</div>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 5].map((n) => (
                  <Button key={n} onClick={() => bidBy(team, n)} className="bg-gold-gradient text-primary-foreground font-bold hover-scale">+{n}</Button>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <Input
                  type="number" inputMode="numeric" placeholder="مزاد مخصص"
                  value={custom} onChange={(e) => setCustom(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") bidCustom(team, custom); }}
                  className="bg-background"
                />
                <Button onClick={() => bidCustom(team, custom)} variant="outline" className="hover-scale">زايد</Button>
              </div>
              {false && powerUpsEnabled && (
                <div className="mt-3 hidden" />
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-center">
          <Button
            disabled={!currentBidder || currentBid <= 0}
            onClick={startPlaying}
            size="lg"
            className="bg-gold-gradient px-10 text-xl font-black text-primary-foreground shadow-gold-lg hover-scale disabled:opacity-50 disabled:hover:scale-100"
          >
            ابدأ التحدي ←
          </Button>
        </div>
      </Card>
    </div>
  );
}
function PowerBtn({ icon, label, available, active, onClick }: { icon: React.ReactNode; label: string; available: boolean; active: boolean; onClick: () => void }) {
  return (
    <button disabled={!available} onClick={onClick}
      className={`flex flex-col items-center gap-0.5 rounded-md border p-1.5 text-xs font-bold transition-all ${
        active ? "border-gold bg-gold-gradient text-primary-foreground shadow-gold scale-105" :
        available ? "border-border bg-background hover:border-gold/50 hover:scale-105" :
        "cursor-not-allowed border-muted bg-muted/30 text-muted-foreground line-through"
      }`}>
      {icon}<span>{label}</span>
    </button>
  );
}

// =============== PLAYING (CLASSIC) ===============
function PlayingScreen() {
  const currentQuestion = useGame((s) => s.currentQuestion);
  const currentBid = useGame((s) => s.currentBid);
  const currentBidder = useGame((s) => s.currentBidder);
  const currentDifficulty = useGame((s) => s.currentDifficulty);
  const teamA = useGame((s) => s.teamA);
  const teamB = useGame((s) => s.teamB);
  const refereeMode = useGame((s) => s.refereeMode);
  const activePowerUps = useGame((s) => s.activePowerUps);
  const achievedCount = useGame((s) => s.achievedCount);
  const toggleAnswer = useGame((s) => s.toggleAnswer);
  const finishRound = useGame((s) => s.finishRound);

  const baseTime = useMemo(() => {
    if (currentDifficulty === 200) return 30;
    if (currentDifficulty === 400) return 45;
    return 60;
  }, [currentDifficulty]);
  const totalTime = baseTime + (activePowerUps.freeze ? 15 : 0);

  const [timeLeft, setTimeLeft] = useState(totalTime);
  const [running, setRunning] = useState(false);
  const [answersShown, setAnswersShown] = useState(false);
  const [answerSearch, setAnswerSearch] = useState("");

  // Robust timer (no rerun bug). Resume continues from current timeLeft.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { clearInterval(id); setRunning(false); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  if (!currentQuestion || !currentBidder) return null;
  const team = currentBidder === "A" ? teamA : teamB;
  const teamColor = currentBidder === "A" ? "var(--team-a)" : "var(--team-b)";
  const target = currentBid;
  const success = achievedCount >= target;

  const resetTimer = () => { setRunning(false); setTimeLeft(totalTime); };

  return (
    <div className="space-y-4 animate-fade-in">
      <ScoreBar />
      <Card className="bg-card p-6 shadow-gold-lg">
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-sm font-bold" style={{ color: teamColor }}>{team.name} يلعب الآن</span>
          <div className="flex items-center gap-2">
            <span className={`text-3xl font-black tabular-nums transition-colors ${timeLeft <= 10 && running ? "text-destructive" : "text-gold"}`}>{timeLeft}s</span>
            {!running && timeLeft > 0 && (
              <Button onClick={() => setRunning(true)} size="sm" className="gap-2 bg-gold-gradient text-primary-foreground font-bold hover-scale shadow-gold">
                <Play className="h-4 w-4" /> {timeLeft === totalTime ? "ابدأ المؤقت" : "استئناف"}
              </Button>
            )}
            {running && (
              <Button onClick={() => setRunning(false)} variant="outline" size="sm" className="gap-2 hover-scale">
                <Pause className="h-4 w-4" /> إيقاف
              </Button>
            )}
            <Button onClick={resetTimer} variant="outline" size="sm" className="gap-2 hover-scale" title="إعادة ضبط المؤقت">
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <h2 className="mb-2 text-2xl font-black text-gold md:text-3xl">
          {currentQuestion.prompt}
        </h2>
        <div className="mb-4 text-sm text-muted-foreground">
          المطلوب: <span className="font-black text-gold">{target}</span> إجابات
          {activePowerUps.double && <span className="mr-2 text-gold">• ×2 نقاط</span>}
        </div>

        <div className="mb-4 h-3 w-full overflow-hidden rounded-full bg-background">
          <div className="h-full bg-gold-gradient transition-all duration-500" style={{ width: `${Math.min(100, (achievedCount / target) * 100)}%` }} />
        </div>
        <div className="mb-4 text-center text-lg font-bold">
          {achievedCount} / {target} {success && <span className="text-gold animate-pulse">✓ نجح!</span>}
        </div>

        {refereeMode ? (
          <div className="rounded-lg border border-border bg-background/40 p-4 text-center">
            <p className="mb-3 text-sm text-muted-foreground">يتولى شيخ المزاد التحقق من الإجابات يدويًا</p>
            <div className="flex justify-center gap-3">
              <Button onClick={() => toggleAnswer(achievedCount)} variant="outline" className="bg-background hover-scale">+1 إجابة</Button>
              <Button onClick={() => achievedCount > 0 && toggleAnswer(achievedCount - 1)} variant="outline" className="bg-background hover-scale">-1</Button>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-background/30 p-4">
            {!answersShown ? (
              <div className="text-center">
                <p className="mb-3 text-sm text-muted-foreground">الإجابات مخفية. اضغط لعرضها كلها عند الحاجة.</p>
                <Button onClick={() => setAnswersShown(true)} className="gap-2 bg-gold-gradient font-bold text-primary-foreground hover-scale shadow-gold">
                  <Eye className="h-4 w-4" /> اكشف الإجابات
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <Input
                  type="search"
                  placeholder="ابحث عن إجابة..."
                  value={answerSearch}
                  onChange={(e) => setAnswerSearch(e.target.value)}
                  className="bg-background"
                />
                <AnswersGrid answers={currentQuestion.answers.slice(0, target)} search={answerSearch} />
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => finishRound(true)} className="bg-gold-gradient px-8 font-black text-primary-foreground hover-scale shadow-gold" size="lg">
            ✓ نجحوا
          </Button>
          <Button onClick={() => finishRound(false)} variant="destructive" size="lg" className="hover-scale">
            ✗ فشلوا
          </Button>
        </div>
      </Card>
    </div>
  );
}

// =============== REVEAL ===============
function RevealScreen() {
  const currentQuestion = useGame((s) => s.currentQuestion);
  const history = useGame((s) => s.history);
  const nextRound = useGame((s) => s.nextRound);
  const endMatch = useGame((s) => s.endMatch);
  const applyPointsOverride = useGame((s) => s.applyPointsOverride);
  const teamA = useGame((s) => s.teamA);
  const teamB = useGame((s) => s.teamB);
  const last = history[history.length - 1];
  const [override, setOverride] = useState<"full" | "half">("full");
  if (!currentQuestion || !last) return null;
  const winnerName = last.winner === "A" ? teamA.name : last.winner === "B" ? teamB.name : "";
  const fullPts = last.difficulty;
  const halfPts = Math.floor(fullPts / 2);

  const apply = (m: "full" | "half") => {
    setOverride(m);
    applyPointsOverride(m);
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <ScoreBar />
      <Card className="bg-card p-6 shadow-gold-lg">
        <h2 className="mb-2 text-2xl font-black text-gold">الإجابات النموذجية</h2>
        <p className="mb-4 text-sm text-muted-foreground">{currentQuestion.prompt}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {currentQuestion.answers.map((a, i) => (
            <div key={i} className="rounded-lg border border-gold/40 bg-background/40 p-3 text-center text-sm font-bold text-gold animate-fade-in" style={{ animationDelay: `${i * 60}ms` }}>
              {a}
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-lg bg-background/40 p-4 text-center text-sm">
          النتيجة: <span className="font-black text-gold">{last.achieved}</span> من <span className="font-black">{last.bidValue}</span>
        </div>

        {last.winner && (
          <div className="mt-4 rounded-xl border border-border bg-background/40 p-4">
            <div className="mb-2 text-center text-sm text-muted-foreground">
              النقاط الممنوحة لـ <span className="font-bold text-foreground">{winnerName}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => apply("full")}
                className={`rounded-lg border-2 p-3 text-center font-black transition-all hover-scale ${
                  override === "full" ? "border-gold bg-gold-gradient text-primary-foreground shadow-gold" : "border-border bg-background/60 text-foreground hover:border-gold/50"
                }`}
              >
                النقاط كاملة ({fullPts})
              </button>
              <button
                onClick={() => apply("half")}
                className={`rounded-lg border-2 p-3 text-center font-black transition-all hover-scale ${
                  override === "half" ? "border-gold bg-gold-gradient text-primary-foreground shadow-gold" : "border-border bg-background/60 text-foreground hover:border-gold/50"
                }`}
              >
                نصف النقاط ({halfPts})
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={nextRound} size="lg" className="bg-gold-gradient px-10 font-black text-primary-foreground hover-scale shadow-gold">
            الجولة التالية ←
          </Button>
          <Button onClick={endMatch} variant="outline" size="lg" className="gap-2 hover-scale">
            <Flag className="h-4 w-4" /> أنهِ المباراة
          </Button>
        </div>
      </Card>
    </div>
  );
}

// =============== LIGHTNING MODE ===============
function LightningBoard() {
  const selectedCategories = useGame((s) => s.selectedCategories);
  const lightningUsage = useGame((s) => s.lightningUsage);
  const turn = useGame((s) => s.turn);
  const teamA = useGame((s) => s.teamA);
  const teamB = useGame((s) => s.teamB);
  const pickLightning = useGame((s) => s.pickLightningQuestion);
  const switchTurn = useGame((s) => s.switchTurn);
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const turnTeam = turn === "A" ? teamA : teamB;
  const handlePick = async (c: string) => {
    if (loading) return;
    if ((lightningUsage[c] ?? 0) >= 5) return;
    setLoading(true);
    try {
      // Lightning Challenge: only questions with 30+ possible answers, any difficulty
      const q = await fetchQuestion(c, null, user?.id ?? null, [], { minAnswers: 30 });
      if (q) pickLightning(c, q);
      else alert("انتهت أسئلة التحدي السريع في هذه الفئة. اختر فئة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <ScoreBar />
      <Card className="bg-card p-4 shadow-gold">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xl font-bold text-gold">
            <Bolt className="h-5 w-5" /> دور <span className={turn === "A" ? "text-[var(--team-a)]" : "text-[var(--team-b)]"}>{turnTeam.name}</span>
          </h2>
          <Button onClick={switchTurn} variant="outline" size="sm" className="gap-2 hover-scale">
            <Repeat className="h-4 w-4" /> تبديل الدور
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {selectedCategories.map((c) => {
            const used = lightningUsage[c] ?? 0;
            const exhausted = used >= 5;
            return (
              <button
                key={c}
                disabled={exhausted || loading}
                onClick={() => handlePick(c)}
                className={`rounded-xl border-2 p-4 text-right transition-all hover-scale ${
                  exhausted ? "cursor-not-allowed border-muted bg-muted/20 text-muted-foreground"
                            : "border-border bg-background/40 hover:border-gold/60 hover:shadow-gold"
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <CategoryIcon name={c} size={22} />
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${exhausted ? "bg-muted text-muted-foreground" : "bg-gold-gradient text-primary-foreground"}`}>
                    {used}/5
                  </span>
                </div>
                <div className="text-base font-black text-foreground">{c}</div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div className="h-full bg-gold-gradient transition-all duration-500" style={{ width: `${(used / 5) * 100}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function LightningPlaying() {
  const currentQuestion = useGame((s) => s.currentQuestion);
  const currentCategory = useGame((s) => s.currentCategory);
  const turn = useGame((s) => s.turn);
  const teamA = useGame((s) => s.teamA);
  const teamB = useGame((s) => s.teamB);
  const award = useGame((s) => s.awardLightning);

  const [timeLeft, setTimeLeft] = useState(30);
  const [running, setRunning] = useState(false);
  const [answersShown, setAnswersShown] = useState(false);
  const [answerSearch, setAnswerSearch] = useState("");

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { clearInterval(id); setRunning(false); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  if (!currentQuestion || !currentCategory) return null;
  const team = turn === "A" ? teamA : teamB;
  const teamColor = turn === "A" ? "var(--team-a)" : "var(--team-b)";
  const reset = () => { setRunning(false); setTimeLeft(30); };

  return (
    <div className="space-y-4 animate-fade-in">
      <ScoreBar />
      <Card className="bg-card p-6 shadow-gold-lg">
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-bold" style={{ color: teamColor }}>
            <Bolt className="h-4 w-4" /> {team.name} يلعب الآن
          </span>
          <div className="flex items-center gap-2">
            <span className={`text-3xl font-black tabular-nums transition-colors ${timeLeft <= 10 && running ? "text-destructive" : "text-gold"}`}>{timeLeft}s</span>
            {!running && timeLeft > 0 && (
              <Button onClick={() => setRunning(true)} size="sm" className="gap-2 bg-gold-gradient text-primary-foreground font-bold hover-scale shadow-gold">
                <Play className="h-4 w-4" /> {timeLeft === 30 ? "ابدأ" : "استئناف"}
              </Button>
            )}
            {running && (
              <Button onClick={() => setRunning(false)} variant="outline" size="sm" className="gap-2 hover-scale">
                <Pause className="h-4 w-4" /> إيقاف
              </Button>
            )}
            <Button onClick={reset} variant="outline" size="sm" className="hover-scale" title="إعادة ضبط">
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="mb-1 text-xs text-muted-foreground">{currentCategory}</div>
        <h2 className="mb-4 text-2xl font-black text-gold md:text-3xl">{currentQuestion.prompt}</h2>

        <div className="rounded-lg border border-border bg-background/30 p-4">
          {!answersShown ? (
            <div className="text-center">
              <p className="mb-3 text-sm text-muted-foreground">الإجابات مخفية. اكشفها بعد انتهاء الوقت.</p>
              <Button onClick={() => setAnswersShown(true)} className="gap-2 bg-gold-gradient font-bold text-primary-foreground hover-scale shadow-gold">
                <Eye className="h-4 w-4" /> اكشف الإجابات
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <Input
                type="search"
                placeholder="ابحث عن إجابة..."
                value={answerSearch}
                onChange={(e) => setAnswerSearch(e.target.value)}
                className="bg-background"
              />
              <AnswersGrid answers={currentQuestion.answers} search={answerSearch} />
            </div>
          )}
        </div>

        <div className="mt-6 rounded-xl border border-border bg-background/40 p-4">
          <div className="mb-3 text-center text-sm text-muted-foreground">
            حدّدوا النقاط المستحقة لـ <span className="font-bold text-foreground">{team.name}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Button onClick={() => award(0)} variant="outline" className="hover-scale">صفر</Button>
            <Button onClick={() => award(200)} className="bg-gold-gradient font-black text-primary-foreground hover-scale shadow-gold">200</Button>
            <Button onClick={() => award(400)} className="bg-gold-gradient font-black text-primary-foreground hover-scale shadow-gold">400</Button>
            <Button onClick={() => award(600)} className="bg-gold-gradient font-black text-primary-foreground hover-scale shadow-gold">600</Button>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            الفكرة: 0–19 إجابة ≈ 200 • 20–29 ≈ 400 • 30+ ≈ 600
          </p>
        </div>
      </Card>
    </div>
  );
}

// =============== FINISHED ===============
function FinishedScreen() {
  const teamA = useGame((s) => s.teamA);
  const teamB = useGame((s) => s.teamB);
  const resetAll = useGame((s) => s.resetAll);
  const winner = teamA.score > teamB.score ? teamA : teamB.score > teamA.score ? teamB : null;

  return (
    <div className="relative animate-fade-in">
      <Confetti />
      <Card className="bg-card p-8 text-center shadow-gold-lg">
        <Trophy className="mx-auto mb-4 h-20 w-20 text-gold animate-pulse-gold" />
        <h2 className="text-3xl font-black text-gold-gradient md:text-4xl">
          {winner ? `${winner.name} هم الأبطال!` : "تعادل ملحمي!"}
        </h2>
        <div className="my-8 grid grid-cols-2 gap-4">
          <div className="rounded-xl border-2 p-4 transition-all hover:scale-105" style={{ borderColor: "var(--team-a)" }}>
            <div className="text-sm" style={{ color: "var(--team-a)" }}>{teamA.name}</div>
            <div className="text-5xl font-black text-gold">{teamA.score}</div>
          </div>
          <div className="rounded-xl border-2 p-4 transition-all hover:scale-105" style={{ borderColor: "var(--team-b)" }}>
            <div className="text-sm" style={{ color: "var(--team-b)" }}>{teamB.name}</div>
            <div className="text-5xl font-black text-gold">{teamB.score}</div>
          </div>
        </div>
        <div className="flex justify-center gap-3">
          <Button onClick={resetAll} className="bg-gold-gradient font-black text-primary-foreground hover-scale shadow-gold" size="lg">مباراة جديدة</Button>
          <Link to="/history">
            <Button variant="outline" size="lg" className="hover-scale">عرض السجل</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

function AnswersGrid({ answers, search }: { answers: string[]; search: string }) {
  const q = search.trim().toLowerCase();
  const norm = (s: string) =>
    s.toLowerCase().replace(/[\u064B-\u0652]/g, "").replace(/[إأآا]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
  const nq = norm(q);
  const filtered = q
    ? answers
        .map((a, i) => ({ a, i }))
        .filter(({ a }) => norm(a).includes(nq))
    : answers.map((a, i) => ({ a, i }));
  if (filtered.length === 0) {
    return <div className="py-4 text-center text-sm text-muted-foreground">لا توجد إجابة مطابقة</div>;
  }
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {filtered.map(({ a, i }) => (
        <div
          key={i}
          className="rounded-lg border border-gold/50 bg-background/60 p-3 text-center text-sm font-bold text-gold animate-fade-in"
          style={{ animationDelay: `${(i % 12) * 30}ms` }}
        >
          {a}
        </div>
      ))}
    </div>
  );
}

function Confetti() {
  const pieces = Array.from({ length: 60 });
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((_, i) => (
        <span key={i}
          className="absolute h-2 w-2 rounded-sm"
          style={{
            left: `${Math.random() * 100}%`,
            top: `-10px`,
            backgroundColor: ["#d4af37", "#f5d76e", "#ef4444", "#3b82f6"][i % 4],
            animation: `confetti-fall ${2 + Math.random() * 3}s linear ${Math.random() * 2}s infinite`,
          }} />
      ))}
    </div>
  );
}

export type _Q = Question;
