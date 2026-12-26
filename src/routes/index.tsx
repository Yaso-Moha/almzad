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
import { CategoryIcon, getCategoryTheme } from "@/lib/category-icons";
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
      <header className="party-card relative z-50 mx-auto mb-6 flex max-w-7xl items-center justify-between rounded-3xl px-5 py-3.5 animate-fade-in">
        <div className="flex items-center gap-3.5">
          <div className="btn-3d-gold flex h-12 w-12 items-center justify-center rounded-2xl">
            <Crown className="h-7 w-7" strokeWidth={2.6} />
          </div>
          <div>
            <h1 className="text-2xl font-black leading-none text-white drop-shadow-[0_3px_0_rgba(18,8,43,0.85)] md:text-3xl">
              المَزاد <span className="text-gold">★</span>
            </h1>
            <p className="mt-1 hidden text-xs font-bold text-purple-200/80 sm:block">لعبة التحدي الجماعية · سهرات وجلسات</p>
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
  const mascotsA = ["🦁", "🔥", "👑", "🐺"];
  const mascotsB = ["🦅", "⚡", "🦈", "🐉"];
  const [emojiA, setEmojiA] = useState("🦁");
  const [emojiB, setEmojiB] = useState("🦅");

  const startParty = () => {
    if (selected.length < minRequired) return;
    setupGame({
      mode,
      teamAName: `${emojiA} ${teamA.trim() || "الأسود"}`,
      teamBName: `${emojiB} ${teamB.trim() || "النسور"}`,
      categories: selected,
      refereeMode: referee,
      powerUpsEnabled,
    });
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* HERO ARCADE PARTY STAGE BANNER */}
      <section className="party-card relative overflow-hidden rounded-[28px] p-6 md:p-8">
        <div
          className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full opacity-35 blur-3xl"
          style={{ background: "#ff476f" }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full opacity-35 blur-3xl"
          style={{ background: "#00c2ff" }}
        />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-extrabold text-gold backdrop-blur-sm border border-white/20">
              <span>🎉</span>
              <span>ليلة التحدي · {Object.values(totals).reduce((a, b) => a + b, 0) || 48} سؤال جاهز بدون تسجيل</span>
            </div>
            <h2 className="text-3xl font-black leading-tight text-white drop-shadow-[0_4px_0_rgba(18,8,43,0.7)] md:text-5xl">
              من يكسب <span className="text-gold">المَزاد</span> الليلة؟
            </h2>
            <p className="mt-2.5 text-sm font-semibold leading-relaxed text-purple-100/90 md:text-base">
              فريقين، فئات رهيبة، مزايدة حماسية، وقدرات تقلب الطاولة في ثانية!
            </p>
          </div>

          {/* Chunky 3D Mode Switcher */}
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <button
              type="button"
              onClick={() => setMode("classic")}
              className={`rounded-2xl px-5 py-4 text-right font-black transition-all ${
                mode === "classic"
                  ? "btn-3d-gold"
                  : "border-2 border-white/15 bg-white/10 text-white hover:bg-white/15"
              }`}
            >
              <div className="flex items-center gap-2 text-base">
                <Gavel className="h-5 w-5" /> المزاد الكبير
              </div>
              <div className={`mt-1 text-xs font-bold ${mode === "classic" ? "text-[#3a1a00]" : "text-purple-200"}`}>
                مزايدة + قدرات خاصة
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMode("lightning")}
              className={`rounded-2xl px-5 py-4 text-right font-black transition-all ${
                mode === "lightning"
                  ? "btn-3d-gold"
                  : "border-2 border-white/15 bg-white/10 text-white hover:bg-white/15"
              }`}
            >
              <div className="flex items-center gap-2 text-base">
                <Bolt className="h-5 w-5" /> التحدي السريع
              </div>
              <div className={`mt-1 text-xs font-bold ${mode === "lightning" ? "text-[#3a1a00]" : "text-purple-200"}`}>
                30 ثانية حماس فوري
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* VIBRANT TEAM FACE-OFF ARENA */}
      <section className="party-card rounded-[28px] p-5 md:p-6">
        <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
          {/* Team A — Coral-Ruby Arcade Card */}
          <div
            className="rounded-2xl p-4"
            style={{
              background: "linear-gradient(135deg, #ff476f 0%, #d91e5b 100%)",
              boxShadow: "0 6px 0 #93103b, inset 0 2px 0 rgba(255,255,255,0.3)",
            }}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-black text-white/95">الفريق الأول</span>
              <div className="flex gap-1">
                {mascotsA.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setEmojiA(m)}
                    className={`flex h-7 w-7 items-center justify-center rounded-lg text-base transition-transform ${
                      emojiA === m ? "bg-white scale-110 shadow" : "bg-black/20 hover:bg-black/30"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <Input
              value={teamA}
              onChange={(e) => setTeamA(e.target.value)}
              className="border-2 border-white/30 bg-black/25 text-lg font-black text-white placeholder:text-white/60 focus-visible:ring-white"
            />
          </div>

          {/* Chunky 3D Gold VS Badge */}
          <div className="btn-3d-gold mx-auto flex h-14 w-14 items-center justify-center rounded-full text-lg font-black">
            VS
          </div>

          {/* Team B — Electric Cyan Arcade Card */}
          <div
            className="rounded-2xl p-4"
            style={{
              background: "linear-gradient(135deg, #00c2ff 0%, #0077e6 100%)",
              boxShadow: "0 6px 0 #004c99, inset 0 2px 0 rgba(255,255,255,0.3)",
            }}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-black text-white/95">الفريق الثاني</span>
              <div className="flex gap-1">
                {mascotsB.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setEmojiB(m)}
                    className={`flex h-7 w-7 items-center justify-center rounded-lg text-base transition-transform ${
                      emojiB === m ? "bg-white scale-110 shadow" : "bg-black/20 hover:bg-black/30"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <Input
              value={teamB}
              onChange={(e) => setTeamB(e.target.value)}
              className="border-2 border-white/30 bg-black/25 text-lg font-black text-white placeholder:text-white/60 focus-visible:ring-white"
            />
          </div>
        </div>

        {/* Fun Pill Toggles */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/15 pt-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {mode === "classic" && (
              <>
                <button
                  type="button"
                  onClick={() => setPowerUpsEnabled((v) => !v)}
                  className={`inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-xs font-black transition-all ${
                    powerUpsEnabled
                      ? "border-[#2ee59d] bg-[#10b981]/25 text-[#6ee7b7]"
                      : "border-white/15 bg-white/5 text-purple-200"
                  }`}
                >
                  <Zap className="h-4 w-4" />
                  <span>القدرات الخاصة: {powerUpsEnabled ? "شغّالة ✓" : "مطفأة"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReferee((v) => !v)}
                  className={`inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-xs font-black transition-all ${
                    referee
                      ? "border-[#ffd43b] bg-[#ffd43b]/20 text-[#ffe066]"
                      : "border-white/15 bg-white/5 text-purple-200"
                  }`}
                >
                  <Gavel className="h-4 w-4" />
                  <span>وضع الحكم: {referee ? "شغّال ✓" : "مطفأ"}</span>
                </button>
              </>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowRules((v) => !v)}
            className="gap-1.5 rounded-full bg-white/10 px-4 text-xs font-extrabold text-white hover:bg-white/20"
          >
            <Eye className="h-3.5 w-3.5" />
            {showRules ? "إخفاء شرح اللعبة" : "كيف نلعب؟"}
          </Button>
        </div>

        {showRules && (
          <div className="mt-4 grid gap-3 border-t border-white/15 pt-4 md:grid-cols-2 animate-fade-in">
            <div className="rounded-2xl border-2 border-gold/40 bg-black/25 p-4">
              <div className="mb-2 flex items-center gap-2 font-black text-gold">
                <Gavel className="h-4 w-4" /> المزاد الكبير
              </div>
              <ol className="list-inside list-decimal space-y-1 text-xs font-semibold leading-relaxed text-purple-100">
                <li>اختر 4 إلى 6 فئات لتظهر لوحة النقاط (200 / 400 / 600).</li>
                <li>زايدوا على عدد الإجابات؛ صاحب أعلى مزايدة يحاول تحقيق رقمه.</li>
                <li>النجاح = نقاط كاملة، الفشل = نقاط للخصم.</li>
              </ol>
            </div>
            <div className="rounded-2xl border-2 border-white/15 bg-black/25 p-4">
              <div className="mb-2 flex items-center gap-2 font-black text-sky-300">
                <Bolt className="h-4 w-4" /> التحدي السريع
              </div>
              <ol className="list-inside list-decimal space-y-1 text-xs font-semibold leading-relaxed text-purple-100">
                <li>5 أسئلة سريعة لكل فئة بدون مزايدة.</li>
                <li>30 ثانية لذكر أكبر عدد من الإجابات الصحيحة.</li>
                <li>احصد 200 / 400 / 600 نقطة حسب أدائكم.</li>
              </ol>
            </div>
          </div>
        )}
      </section>

      {/* VIBRANT COLOR-CODED 3D CATEGORY TILES (Seen Jeem × Kahoot style!) */}
      <section className="party-card rounded-[28px] p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-2xl font-black text-white">اختر فئات التحدي 🎯</h3>
            <p className="mt-0.5 text-xs font-bold text-purple-200">
              اختر من {minRequired} إلى {maxAllowed} فئات ({selected.length} / {maxAllowed} مختارة)
            </p>
          </div>
          <div className="flex items-center gap-2">
            {selected.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelected([])}
                className="rounded-full text-xs font-bold text-rose-300 hover:bg-rose-500/20"
              >
                مسح الاختيار
              </Button>
            )}
            <button
              type="button"
              onClick={pickRandomFour}
              disabled={allCats.length < 4}
              className="btn-3d-gold inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-black disabled:opacity-40"
            >
              <Shuffle className="h-3.5 w-3.5" /> اختيار عشوائي (4 فئات)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {allCats.map((c) => {
            const on = selected.includes(c);
            const total = totals[c] ?? 0;
            const seen = seenByCat[c] ?? 0;
            const pct = total > 0 ? Math.min(100, Math.round((seen / total) * 100)) : 0;
            const disabled = !on && selected.length >= maxAllowed;
            const theme = getCategoryTheme(c);
            return (
              <button
                key={c}
                onClick={() => toggleCat(c)}
                disabled={disabled}
                style={{
                  background: on
                    ? `linear-gradient(180deg, ${theme.gradFrom} 0%, ${theme.gradTo} 100%)`
                    : `linear-gradient(180deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.05) 100%)`,
                  boxShadow: on
                    ? `0 7px 0 ${theme.lip}, 0 14px 28px rgba(0,0,0,0.4), inset 0 2px 0 rgba(255,255,255,0.45)`
                    : `0 6px 0 rgba(13,5,34,0.65), inset 0 2px 0 rgba(255,255,255,0.14)`,
                  borderColor: on ? "#ffffff" : "rgba(255,255,255,0.16)",
                }}
                className="group relative flex flex-col items-center justify-between gap-3 rounded-3xl border-2 p-5 text-center transition-all hover:-translate-y-1 active:translate-y-1 disabled:opacity-35 disabled:hover:translate-y-0"
              >
                {on && (
                  <span className="absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white text-sm font-black text-[#1b0d3d] shadow-md">
                    ✓
                  </span>
                )}
                <div className={`transition-transform duration-200 group-hover:scale-110 ${on ? "scale-105" : ""}`}>
                  <CategoryIcon name={c} size={26} />
                </div>
                <div>
                  <div className="text-base font-black leading-snug text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.35)]">
                    {c}
                  </div>
                  <div className={`mt-1 text-xs font-bold tabular-nums ${on ? "text-white/95" : "text-purple-200/85"}`}>
                    {total} أسئلة · {pct}%
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/25">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(pct, on ? 100 : 12)}%`,
                      background: on ? "#ffffff" : theme.gradFrom,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* CHUNKY 3D LAUNCH BAR */}
        <div className="mt-7 flex flex-col items-center justify-between gap-4 rounded-3xl border-2 border-white/15 bg-black/25 p-5 sm:flex-row">
          <div className="text-sm font-extrabold text-purple-100">
            {selected.length < minRequired ? (
              <span>باقي <span className="text-gold text-base">{minRequired - selected.length}</span> فئات عشان تبدأ الجولة!</span>
            ) : (
              <span className="text-[#6ee7b7]">🔥 كله جاهز — {selected.length} فئات مختارة ({mode === "classic" ? "المزاد الكبير" : "التحدي السريع"})</span>
            )}
          </div>
          <button
            onClick={startParty}
            disabled={selected.length < minRequired || selected.length > maxAllowed}
            className="btn-3d-emerald inline-flex w-full sm:w-auto min-w-[240px] items-center justify-center gap-2 rounded-2xl px-8 py-4 text-lg font-black disabled:opacity-40 disabled:pointer-events-none"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>ابدأ التحدي الآن!</span>
          </button>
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

      <div className="party-card rounded-[28px] p-5 md:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-black text-white">
            دور <span style={{ color: turn === "A" ? "var(--team-a)" : "var(--team-b)" }}>{turnTeam.name}</span> لاختيار السؤال 🎯
          </h2>
          <Button onClick={switchTurn} variant="outline" size="sm" className="gap-2 rounded-full border-white/20 bg-white/10 font-bold text-white hover:bg-white/20">
            <Repeat className="h-4 w-4" /> تبديل الدور
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
          {selectedCategories.map((c) => {
            const total = totals[c] ?? 0;
            const seen = seenByCat[c] ?? 0;
            const pct = total > 0 ? Math.min(100, Math.round((seen / total) * 100)) : 0;
            const theme = getCategoryTheme(c);
            return (
              <div
                key={c}
                className="overflow-hidden rounded-3xl border-2 border-white/15 bg-black/25"
                style={{ boxShadow: `0 8px 0 rgba(12,5,32,0.55)` }}
              >
                <div
                  className="flex items-center justify-between gap-2 px-4 py-3"
                  style={{
                    background: `linear-gradient(90deg, ${theme.gradFrom}, ${theme.gradTo})`,
                    boxShadow: `inset 0 2px 0 rgba(255,255,255,0.3)`,
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xl">{theme.emoji}</span>
                    <div className="text-lg font-black text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.3)] truncate">{c}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-black text-white">
                    {pct}%
                  </span>
                </div>

                <div className="space-y-2.5 p-4">
                  {([200, 400, 600] as Difficulty[]).map((d) => (
                    <div key={d} className="grid grid-cols-2 gap-3">
                      {([0, 1] as const).map((slot) => {
                        const taken = isTaken(c, d, slot);
                        const isA = slot === 0;
                        const grad = isA
                          ? "linear-gradient(180deg, #ff5c7c 0%, #e11d48 100%)"
                          : "linear-gradient(180deg, #22d3ee 0%, #0284c7 100%)";
                        const lip = isA ? "#9f1239" : "#075985";
                        const teamLabel = isA ? teamA.name : teamB.name;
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
                                    background: grad,
                                    boxShadow: `0 5px 0 ${lip}, inset 0 2px 0 rgba(255,255,255,0.35)`,
                                  }
                            }
                            className={`rounded-2xl py-3 text-lg font-black tracking-wide transition-all ${
                              taken
                                ? "cursor-not-allowed border-2 border-white/10 bg-white/5 text-white/30 line-through"
                                : "text-white hover:-translate-y-0.5 active:translate-y-1"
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
      </div>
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
