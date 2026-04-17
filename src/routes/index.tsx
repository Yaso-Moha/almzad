import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGame, type Difficulty, type TeamId, type Question } from "@/lib/game-store";
import { fetchQuestion, listCategories, resetSeenQuestions, categoryTotals, userSeenByCategory } from "@/lib/questions";
import { useAuth, signOut } from "@/lib/auth";
import {
  Trophy, Crown, Zap, Minus, Snowflake, Swords, Sparkles,
  History as HistoryIcon, ArrowRight, LogOut, X, RotateCcw, User as UserIcon,
  Eye, Play, Flag, Plus, Pencil, Shuffle,
} from "lucide-react";
import { CategoryIcon } from "@/lib/category-icons";

export const Route = createFileRoute("/")({
  component: GamePage,
});

function GamePage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const phase = useGame((s) => s.phase);
  const exitMatch = useGame((s) => s.exitMatch);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-gold">جارٍ التحميل...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-6 md:px-8">
      <header className="mx-auto mb-6 flex max-w-7xl items-center justify-between animate-fade-in">
        <div className="flex items-center gap-3">
          <Crown className="h-8 w-8 text-gold" />
          <h1 className="text-3xl font-black text-gold-gradient md:text-4xl">المَزاد</h1>
        </div>
        <div className="flex items-center gap-2">
          {phase !== "setup" && phase !== "finished" && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                if (confirm("هل تريد إنهاء المباراة الحالية والعودة لشاشة الإعداد؟")) exitMatch();
              }}
              className="gap-2 hover-scale"
            >
              <X className="h-4 w-4" /> إنهاء المباراة
            </Button>
          )}
          <Link to="/history">
            <Button variant="ghost" size="sm" className="gap-2 hover-scale">
              <HistoryIcon className="h-4 w-4" /> السجل
            </Button>
          </Link>
          <UserMenu />
        </div>
      </header>

      <main className="mx-auto max-w-7xl">
        {phase === "setup" && <SetupScreen />}
        {phase === "board" && <BoardScreen />}
        {phase === "bidding" && <BiddingScreen />}
        {phase === "playing" && <PlayingScreen />}
        {phase === "reveal" && <RevealScreen />}
        {phase === "finished" && <FinishedScreen />}
      </main>
    </div>
  );
}

function UserMenu() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const name = (user.user_metadata?.display_name as string) || user.email?.split("@")[0] || "ضيف";

  const handleResetSeen = async () => {
    if (!confirm("هل تريد إعادة تعيين الأسئلة التي شاهدتها؟ سيُسمح بظهورها لك من جديد.")) return;
    await resetSeenQuestions(user.id);
    setOpen(false);
    alert("تم إعادة تعيين الأسئلة المشاهدة.");
  };

  return (
    <div className="relative">
      <Button variant="ghost" size="sm" onClick={() => setOpen((v) => !v)} className="gap-2 hover-scale">
        <UserIcon className="h-4 w-4" /> {name}
      </Button>
      {open && (
        <div className="absolute left-0 top-full z-30 mt-2 w-56 rounded-lg border border-border bg-card p-2 shadow-gold-lg animate-fade-in">
          <button onClick={handleResetSeen} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-right text-sm hover:bg-accent transition-colors">
            <RotateCcw className="h-4 w-4" /> إعادة تعيين الأسئلة المشاهدة
          </button>
          <button onClick={signOut} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-right text-sm text-destructive hover:bg-destructive/10 transition-colors">
            <LogOut className="h-4 w-4" /> تسجيل الخروج
          </button>
        </div>
      )}
    </div>
  );
}

// =============== SETUP ===============
function SetupScreen() {
  const setupGame = useGame((s) => s.setupGame);
  const { user } = useAuth();
  const [teamA, setTeamA] = useState("الأسود");
  const [teamB, setTeamB] = useState("النسور");
  const [referee, setReferee] = useState(false);
  const [powerUpsEnabled, setPowerUpsEnabled] = useState(true);
  const [allCats, setAllCats] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [seenByCat, setSeenByCat] = useState<Record<string, number>>({});

  useEffect(() => {
    listCategories().then((cs) => {
      setAllCats(cs);
      setSelected(cs.slice(0, 6));
    });
    categoryTotals().then(setTotals);
    if (user) userSeenByCategory(user.id).then(setSeenByCat);
  }, [user]);

  const toggleCat = (c: string) => {
    setSelected((prev) => prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]);
  };

  const start = () => {
    if (selected.length < 3) return;
    setupGame({ teamAName: teamA, teamBName: teamB, categories: selected, refereeMode: referee, powerUpsEnabled });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2 animate-fade-in">
      <Card className="bg-card p-6 shadow-gold">
        <h2 className="mb-1 flex items-center gap-2 text-2xl font-bold text-gold">
          <Sparkles className="h-6 w-6" /> إعداد اللعبة
        </h2>
        <p className="mb-5 text-sm text-muted-foreground">
          المزاد لعبة بين فريقين: تختارون فئة وصعوبة، ثم تتزايدون على عدد الإجابات. الفريق الذي يحقق مزاده يأخذ النقاط — وتنتهي اللعبة عند انتهاء الأسئلة أو بضغط "إنهاء المباراة".
        </p>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-foreground">اسم الفريق الأول</Label>
              <Input value={teamA} onChange={(e) => setTeamA(e.target.value)} className="mt-1 bg-background" />
            </div>
            <div>
              <Label className="text-foreground">اسم الفريق الثاني</Label>
              <Input value={teamB} onChange={(e) => setTeamB(e.target.value)} className="mt-1 bg-background" />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition-all hover:bg-accent hover:border-gold/40">
            <input type="checkbox" checked={referee} onChange={(e) => setReferee(e.target.checked)}
              className="h-5 w-5 accent-[var(--gold)]" />
            <div>
              <div className="font-bold">وضع شيخ المزاد</div>
              <div className="text-xs text-muted-foreground">يدير شخص ثالث اللعبة ويتحقق من الإجابات يدويًا</div>
            </div>
          </label>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition-all hover:bg-accent hover:border-gold/40">
            <input type="checkbox" checked={powerUpsEnabled} onChange={(e) => setPowerUpsEnabled(e.target.checked)}
              className="h-5 w-5 accent-[var(--gold)]" />
            <div>
              <div className="font-bold">تفعيل القوى الخاصة</div>
              <div className="text-xs text-muted-foreground">×2 نقاط، -2 من المطلوب، سرقة، تجميد الوقت</div>
            </div>
          </label>
        </div>
      </Card>

      <Card className="bg-card p-6 shadow-gold">
        <h2 className="mb-3 text-2xl font-bold text-gold">اختر الفئات</h2>
        <p className="mb-4 text-sm text-muted-foreground">اختر 3 فئات على الأقل ({selected.length} مختارة)</p>
        <div className="scrollbar-hidden grid max-h-[460px] grid-cols-2 gap-2 overflow-y-auto overflow-x-hidden touch-pan-y sm:grid-cols-3">
          {allCats.map((c) => {
            const on = selected.includes(c);
            const total = totals[c] ?? 0;
            const seen = seenByCat[c] ?? 0;
            const pct = total > 0 ? Math.min(100, Math.round((seen / total) * 100)) : 0;
            const complete = pct >= 100;
            return (
              <button key={c} onClick={() => toggleCat(c)}
                className={`relative overflow-hidden rounded-lg border p-3 text-sm font-bold transition-all hover-scale ${
                  on ? "border-gold bg-gold-gradient text-primary-foreground shadow-gold" : "border-border bg-secondary text-foreground hover:border-gold/50"
                }`}>
                <div className="flex flex-col items-center gap-1.5">
                  <CategoryIcon name={c} size={20} />
                  <span className="leading-tight">{c}</span>
                  <span className={`text-[10px] font-bold tabular-nums ${
                    on
                      ? "text-primary-foreground/85"
                      : complete ? "text-gold" : "text-muted-foreground"
                  }`}>
                    {complete ? "مكتمل ✓" : `${pct}% مُستخدم`}
                  </span>
                </div>
                <div className={`absolute inset-x-0 bottom-0 h-1 ${on ? "bg-primary-foreground/20" : "bg-background/40"}`}>
                  <div
                    className={on ? "h-full bg-primary-foreground/70" : "h-full bg-gold-gradient"}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <Button
          onClick={start}
          disabled={selected.length < 3}
          className="mt-6 w-full bg-gold-gradient text-lg font-black text-primary-foreground transition-all hover:opacity-90 hover-scale shadow-gold disabled:opacity-50 disabled:hover:scale-100"
        >
          ابدأ اللعبة
        </Button>
      </Card>
    </div>
  );
}

// =============== BOARD ===============
function BoardScreen() {
  const selectedCategories = useGame((s) => s.selectedCategories);
  const takenCells = useGame((s) => s.takenCells);
  const turn = useGame((s) => s.turn);
  const teamA = useGame((s) => s.teamA);
  const teamB = useGame((s) => s.teamB);
  const pickCell = useGame((s) => s.pickCell);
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
      const q = await fetchQuestion(c, d, user?.id ?? null);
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
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gold">
            دور <span className={turn === "A" ? "text-[var(--team-a)]" : "text-[var(--team-b)]"}>{turnTeam.name}</span> لاختيار الفئة
          </h2>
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
                      {/* In RTL: first column (right) = Team A, second column (left) = Team B */}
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
          <button
            onClick={() => onAdjust(-50)}
            className="grid h-7 w-7 place-items-center rounded-md border border-border bg-background/60 text-foreground hover:border-destructive/50 hover:text-destructive transition-colors"
            title="-50"
            aria-label="إنقاص النقاط"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <div className="text-3xl font-black text-gold tabular-nums">{team.score}</div>
          <button
            onClick={() => onAdjust(50)}
            className="grid h-7 w-7 place-items-center rounded-md border border-border bg-background/60 text-foreground hover:border-gold/60 hover:text-gold transition-colors"
            title="+50"
            aria-label="زيادة النقاط"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => { setEditing((v) => !v); setVal(""); }}
            className="grid h-7 w-7 place-items-center rounded-md border border-border bg-background/60 text-foreground hover:border-gold/60 hover:text-gold transition-colors"
            title="تعديل النقاط"
            aria-label="تعديل النقاط"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      {editing && (
        <div className="mt-2 flex items-center gap-2 animate-fade-in">
          <Input
            type="number"
            inputMode="numeric"
            placeholder="مثال: 100 أو -100"
            value={val}
            onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const n = parseInt(val, 10);
                if (Number.isFinite(n)) { onAdjust(n); setEditing(false); setVal(""); }
              }
            }}
            className="h-8 bg-background"
          />
          <Button
            size="sm"
            onClick={() => {
              const n = parseInt(val, 10);
              if (Number.isFinite(n)) { onAdjust(n); setEditing(false); setVal(""); }
            }}
            className="h-8 bg-gold-gradient text-primary-foreground"
          >
            تطبيق
          </Button>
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
          {currentQuestion.is_limited && currentQuestion.min_count > 0 && (
            <span className="text-gold-soft"> (عدد {currentQuestion.min_count})</span>
          )}
        </h2>
        <p className="mb-6 text-sm text-muted-foreground">
          ابدأ المزايدة من 0 — كل فريق يضع عدد الإجابات التي يستطيع تقديمها، وأعلى مزاد يأخذ الدور.
        </p>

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
                  type="number"
                  inputMode="numeric"
                  placeholder="مزاد مخصص"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") bidCustom(team, custom); }}
                  className="bg-background"
                />
                <Button onClick={() => bidCustom(team, custom)} variant="outline" className="hover-scale">زايد</Button>
              </div>
              {powerUpsEnabled && (
                <div className="mt-3 grid grid-cols-4 gap-1">
                  <PowerBtn icon={<Zap className="h-4 w-4" />} label="×2" available={t.powerUps.double} active={activePowerUps.double && currentBidder === team} onClick={() => togglePowerUp(team, "double")} />
                  <PowerBtn icon={<Minus className="h-4 w-4" />} label="-2" available={t.powerUps.minusTwo} active={activePowerUps.minusTwo && currentBidder === team} onClick={() => togglePowerUp(team, "minusTwo")} />
                  <PowerBtn icon={<Swords className="h-4 w-4" />} label="سرقة" available={t.powerUps.steal} active={false} onClick={() => togglePowerUp(team, "steal")} />
                  <PowerBtn icon={<Snowflake className="h-4 w-4" />} label="تجميد" available={t.powerUps.freeze} active={activePowerUps.freeze && currentBidder === team} onClick={() => togglePowerUp(team, "freeze")} />
                </div>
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

// =============== PLAYING ===============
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
  const tickRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!running) return;
    tickRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { if (tickRef.current) clearInterval(tickRef.current); setRunning(false); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [running]);

  if (!currentQuestion || !currentBidder) return null;
  const team = currentBidder === "A" ? teamA : teamB;
  const teamColor = currentBidder === "A" ? "var(--team-a)" : "var(--team-b)";
  const target = currentBid;
  const success = achievedCount >= target;

  return (
    <div className="space-y-4 animate-fade-in">
      <ScoreBar />
      <Card className="bg-card p-6 shadow-gold-lg">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-bold" style={{ color: teamColor }}>{team.name} يلعب الآن</span>
          <div className="flex items-center gap-3">
            <span className={`text-3xl font-black tabular-nums transition-colors ${timeLeft <= 10 && running ? "text-destructive" : "text-gold"}`}>{timeLeft}s</span>
            {!running && timeLeft === totalTime && (
              <Button onClick={() => setRunning(true)} size="sm" className="gap-2 bg-gold-gradient text-primary-foreground font-bold hover-scale shadow-gold">
                <Play className="h-4 w-4" /> ابدأ المؤقت
              </Button>
            )}
            {running && (
              <Button onClick={() => setRunning(false)} variant="outline" size="sm" className="hover-scale">إيقاف</Button>
            )}
          </div>
        </div>
        <h2 className="mb-2 text-2xl font-black text-gold md:text-3xl">
          {currentQuestion.prompt}
          {currentQuestion.is_limited && currentQuestion.min_count > 0 && (
            <span className="text-gold-soft"> (عدد {currentQuestion.min_count})</span>
          )}
        </h2>
        <div className="mb-4 text-sm text-muted-foreground">
          المطلوب: <span className="font-black text-gold">{target}</span> إجابات
          {activePowerUps.double && <span className="mr-2 text-gold">• ×2 نقاط</span>}
        </div>

        <div className="mb-4 h-3 w-full overflow-hidden rounded-full bg-background">
          <div className="h-full bg-gold-gradient transition-all duration-500"
            style={{ width: `${Math.min(100, (achievedCount / target) * 100)}%` }} />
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
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {currentQuestion.answers.map((a, i) => (
                  <div key={i} className="rounded-lg border border-gold/50 bg-background/60 p-3 text-center text-sm font-bold text-gold animate-fade-in" style={{ animationDelay: `${i * 40}ms` }}>
                    {a}
                  </div>
                ))}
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
  const last = history[history.length - 1];
  if (!currentQuestion) return null;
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
        {last && (
          <div className="mt-5 rounded-lg bg-background/40 p-4 text-center text-sm">
            النتيجة: <span className="font-black text-gold">{last.achieved}</span> من <span className="font-black">{last.bidValue}</span>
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
