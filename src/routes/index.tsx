import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGame, type Difficulty, type TeamId, type Question } from "@/lib/game-store";
import { fetchQuestion, listCategories } from "@/lib/questions";
import { sfx } from "@/lib/sfx";
import { Volume2, VolumeX, Trophy, Crown, Zap, Minus, Snowflake, Swords, Sparkles, History as HistoryIcon } from "lucide-react";

export const Route = createFileRoute("/")({
  component: GamePage,
});

function GamePage() {
  const phase = useGame((s) => s.phase);
  const soundOn = useGame((s) => s.soundOn);
  const toggleSound = useGame((s) => s.toggleSound);

  return (
    <div className="min-h-screen px-4 py-6 md:px-8">
      <header className="mx-auto mb-6 flex max-w-7xl items-center justify-between">
        <div className="flex items-center gap-3">
          <Crown className="h-8 w-8 text-gold" />
          <h1 className="text-3xl font-black text-gold-gradient md:text-4xl">المَزاد</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/history">
            <Button variant="ghost" size="sm" className="gap-2">
              <HistoryIcon className="h-4 w-4" /> السجل
            </Button>
          </Link>
          <Button variant="ghost" size="icon" onClick={toggleSound} aria-label="صوت">
            {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </Button>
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

// =============== SETUP ===============
function SetupScreen() {
  const setupGame = useGame((s) => s.setupGame);
  const [teamA, setTeamA] = useState("الأسود");
  const [teamB, setTeamB] = useState("النسور");
  const [referee, setReferee] = useState(false);
  const [maxRounds, setMaxRounds] = useState(8);
  const [allCats, setAllCats] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    listCategories().then((cs) => {
      setAllCats(cs);
      setSelected(cs.slice(0, 6));
    });
  }, []);

  const toggleCat = (c: string) => {
    setSelected((prev) => prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]);
  };

  const start = () => {
    if (selected.length < 3) return;
    sfx.start();
    setupGame({ teamAName: teamA, teamBName: teamB, categories: selected, refereeMode: referee, maxRounds });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="bg-card p-6 shadow-gold">
        <h2 className="mb-1 flex items-center gap-2 text-2xl font-bold text-gold">
          <Sparkles className="h-6 w-6" /> إعداد اللعبة
        </h2>
        <p className="mb-5 text-sm text-muted-foreground">
          المزاد لعبة بين فريقين: تختارون فئة وصعوبة، ثم تتزايدون على عدد الإجابات التي يستطيع فريقكم ذكرها. الفريق الذي يحقق مزاده يأخذ النقاط!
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

          <div>
            <Label className="text-foreground">عدد الجولات</Label>
            <div className="mt-2 flex gap-2">
              {[6, 8, 10, 12].map((n) => (
                <Button key={n} variant={maxRounds === n ? "default" : "outline"} size="sm" onClick={() => setMaxRounds(n)}>
                  {n}
                </Button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 hover:bg-accent">
            <input type="checkbox" checked={referee} onChange={(e) => setReferee(e.target.checked)}
              className="h-5 w-5 accent-[var(--gold)]" />
            <div>
              <div className="font-bold">وضع شيخ المزاد</div>
              <div className="text-xs text-muted-foreground">يدير شخص ثالث اللعبة ويتحقق من الإجابات يدويًا</div>
            </div>
          </label>
        </div>
      </Card>

      <Card className="bg-card p-6 shadow-gold">
        <h2 className="mb-3 text-2xl font-bold text-gold">اختر الفئات</h2>
        <p className="mb-4 text-sm text-muted-foreground">اختر 3 فئات على الأقل ({selected.length} مختارة)</p>
        <div className="grid max-h-[420px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
          {allCats.map((c) => {
            const on = selected.includes(c);
            return (
              <button key={c} onClick={() => toggleCat(c)}
                className={`rounded-lg border p-3 text-sm font-bold transition ${
                  on ? "border-gold bg-gold-gradient text-primary-foreground shadow-gold" : "border-border bg-secondary text-foreground hover:border-gold/50"
                }`}>
                {c}
              </button>
            );
          })}
        </div>

        <Button onClick={start} disabled={selected.length < 3} className="mt-6 w-full bg-gold-gradient text-lg font-black text-primary-foreground hover:opacity-90">
          ابدأ اللعبة
        </Button>
      </Card>
    </div>
  );
}

// =============== BOARD ===============
function BoardScreen() {
  const { selectedCategories, takenCells, turn, teamA, teamB, roundsPlayed, maxRounds, seenQuestionIds, pickCell } = useGame();
  const [loading, setLoading] = useState(false);

  const isTaken = (c: string, d: Difficulty) =>
    takenCells.some((x) => x.category === c && x.difficulty === d);

  const handlePick = async (c: string, d: Difficulty) => {
    if (isTaken(c, d) || loading) return;
    setLoading(true);
    sfx.start();
    const q = await fetchQuestion(c, d, seenQuestionIds);
    setLoading(false);
    if (q) pickCell(c, d, q);
  };

  const turnTeam = turn === "A" ? teamA : teamB;

  return (
    <div className="space-y-5">
      <ScoreBar />

      <Card className="bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gold">
            دور <span className={turn === "A" ? "text-[var(--team-a)]" : "text-[var(--team-b)]"}>{turnTeam.name}</span> لاختيار الفئة
          </h2>
          <span className="text-sm text-muted-foreground">الجولة {roundsPlayed + 1} / {maxRounds}</span>
        </div>

        <div className="space-y-3">
          {selectedCategories.map((c) => (
            <div key={c} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-lg border border-border bg-background/40 p-3">
              <div className="font-bold">{c}</div>
              <div className="flex gap-2">
                {[200, 400, 600].map((d) => {
                  const taken = isTaken(c, d as Difficulty);
                  return (
                    <button key={d} disabled={taken || loading}
                      onClick={() => handlePick(c, d as Difficulty)}
                      className={`min-w-[68px] rounded-lg border-2 px-4 py-2 text-lg font-black transition ${
                        taken
                          ? "cursor-not-allowed border-muted bg-muted/40 text-muted-foreground line-through"
                          : "border-gold/60 bg-gold-gradient text-primary-foreground hover:scale-105 shadow-gold"
                      }`}>
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// =============== SCORE BAR ===============
function ScoreBar() {
  const { teamA, teamB, turn } = useGame();
  return (
    <div className="grid grid-cols-2 gap-3">
      <TeamCard team={teamA} active={turn === "A"} color="var(--team-a)" />
      <TeamCard team={teamB} active={turn === "B"} color="var(--team-b)" />
    </div>
  );
}
function TeamCard({ team, active, color }: { team: { name: string; score: number }; active: boolean; color: string }) {
  return (
    <Card className={`bg-card p-4 transition ${active ? "ring-gold" : ""}`} style={{ borderColor: color }}>
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-muted-foreground">الفريق</div>
          <div className="text-lg font-bold" style={{ color }}>{team.name}</div>
        </div>
        <div className="text-3xl font-black text-gold">{team.score}</div>
      </div>
    </Card>
  );
}

// =============== BIDDING ===============
function BiddingScreen() {
  const {
    currentCategory, currentDifficulty, currentQuestion,
    teamA, teamB, currentBid, currentBidder, bidStartingMin,
    placeBid, passBid, togglePowerUp, startPlaying, activePowerUps,
  } = useGame();

  if (!currentQuestion || !currentDifficulty) return null;
  const minStart = Math.max(bidStartingMin, 1);
  const display = currentBid > 0 ? currentBid : minStart;

  const bid = (team: TeamId, by: number) => {
    const newVal = (currentBid > 0 ? currentBid : minStart - 1) + by;
    sfx.bid();
    placeBid(team, newVal);
  };

  return (
    <div className="space-y-4">
      <ScoreBar />

      <Card className="bg-card p-6 shadow-gold-lg">
        <div className="mb-3 flex items-center justify-between text-sm text-muted-foreground">
          <span>{currentCategory} • صعوبة {currentDifficulty}</span>
          <span>الحد الأدنى: {minStart}</span>
        </div>
        <h2 className="mb-2 text-2xl font-black text-gold md:text-3xl">{currentQuestion.prompt}</h2>
        <p className="mb-6 text-sm text-muted-foreground">
          كم إجابة يستطيع فريقك ذكرها؟ زايد على الخصم — والفريق الذي يحقق مزاده يفوز بالنقاط!
        </p>

        <div className="mb-6 flex items-center justify-center gap-4">
          <div className="text-center">
            <div className="text-xs text-muted-foreground">المزاد الحالي</div>
            <div className="text-6xl font-black text-gold-gradient">{display}</div>
            <div className="text-xs text-muted-foreground">
              {currentBidder ? `${currentBidder === "A" ? teamA.name : teamB.name} يحوز المزاد` : "لم تبدأ المزايدة"}
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {([
            { team: "A" as TeamId, t: teamA, color: "var(--team-a)" },
            { team: "B" as TeamId, t: teamB, color: "var(--team-b)" },
          ]).map(({ team, t, color }) => (
            <div key={team} className="rounded-xl border-2 p-4" style={{ borderColor: color }}>
              <div className="mb-2 text-center text-lg font-bold" style={{ color }}>{t.name}</div>
              <div className="flex gap-2">
                <Button onClick={() => bid(team, 1)} className="flex-1 bg-gold-gradient text-primary-foreground font-bold">+1</Button>
                <Button onClick={() => bid(team, 2)} className="flex-1 bg-gold-gradient text-primary-foreground font-bold">+2</Button>
                <Button onClick={() => { sfx.wrong(); passBid(team); }} variant="outline" className="flex-1">مرّر</Button>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1">
                <PowerBtn icon={<Zap className="h-4 w-4" />} label="×2" available={t.powerUps.double} active={activePowerUps.double && currentBidder === team} onClick={() => { sfx.power(); togglePowerUp(team, "double"); }} />
                <PowerBtn icon={<Minus className="h-4 w-4" />} label="-2" available={t.powerUps.minusTwo} active={activePowerUps.minusTwo && currentBidder === team} onClick={() => { sfx.power(); togglePowerUp(team, "minusTwo"); }} />
                <PowerBtn icon={<Swords className="h-4 w-4" />} label="سرقة" available={t.powerUps.steal} active={false} onClick={() => { sfx.power(); togglePowerUp(team, "steal"); }} />
                <PowerBtn icon={<Snowflake className="h-4 w-4" />} label="تجميد" available={t.powerUps.freeze} active={activePowerUps.freeze && currentBidder === team} onClick={() => { sfx.power(); togglePowerUp(team, "freeze"); }} />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-center">
          <Button disabled={!currentBidder} onClick={() => { sfx.start(); startPlaying(); }} size="lg"
            className="bg-gold-gradient px-10 text-xl font-black text-primary-foreground shadow-gold-lg disabled:opacity-50">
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
      className={`flex flex-col items-center gap-0.5 rounded-md border p-1.5 text-xs font-bold transition ${
        active ? "border-gold bg-gold-gradient text-primary-foreground" :
        available ? "border-border bg-background hover:border-gold/50" :
        "cursor-not-allowed border-muted bg-muted/30 text-muted-foreground line-through"
      }`}>
      {icon}<span>{label}</span>
    </button>
  );
}

// =============== PLAYING ===============
function PlayingScreen() {
  const { currentQuestion, currentBid, currentBidder, teamA, teamB, refereeMode, activePowerUps, achievedCount, toggleAnswer, revealedAnswers, finishRound } = useGame();
  const baseTime = 60;
  const extra = activePowerUps.freeze ? 15 : 0;
  const [timeLeft, setTimeLeft] = useState(baseTime + extra);
  const tickRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    tickRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { sfx.wrong(); if (tickRef.current) clearInterval(tickRef.current); return 0; }
        if (t <= 6) sfx.tick();
        return t - 1;
      });
    }, 1000);
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, []);

  if (!currentQuestion || !currentBidder) return null;
  const team = currentBidder === "A" ? teamA : teamB;
  const teamColor = currentBidder === "A" ? "var(--team-a)" : "var(--team-b)";
  const target = currentBid;
  const success = achievedCount >= target;

  return (
    <div className="space-y-4">
      <ScoreBar />
      <Card className="bg-card p-6 shadow-gold-lg">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-bold" style={{ color: teamColor }}>{team.name} يلعب الآن</span>
          <span className={`text-3xl font-black ${timeLeft <= 10 ? "text-destructive" : "text-gold"}`}>{timeLeft}s</span>
        </div>
        <h2 className="mb-2 text-2xl font-black text-gold md:text-3xl">{currentQuestion.prompt}</h2>
        <div className="mb-4 text-sm text-muted-foreground">
          المطلوب: <span className="font-black text-gold">{target}</span> إجابات
          {activePowerUps.double && <span className="mr-2 text-gold">• ×2 نقاط</span>}
        </div>

        <div className="mb-4 h-3 w-full overflow-hidden rounded-full bg-background">
          <div className="h-full bg-gold-gradient transition-all"
            style={{ width: `${Math.min(100, (achievedCount / target) * 100)}%` }} />
        </div>
        <div className="mb-4 text-center text-lg font-bold">
          {achievedCount} / {target} {success && <span className="text-gold">✓ نجح!</span>}
        </div>

        {refereeMode ? (
          <div className="rounded-lg border border-border bg-background/40 p-4 text-center">
            <p className="mb-3 text-sm text-muted-foreground">يتولى شيخ المزاد التحقق من الإجابات يدويًا</p>
            <div className="flex justify-center gap-3">
              <Button onClick={() => toggleAnswer(achievedCount)} variant="outline" className="bg-background">+1 إجابة</Button>
              <Button onClick={() => achievedCount > 0 && toggleAnswer(achievedCount - 1)} variant="outline" className="bg-background">-1</Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {currentQuestion.answers.map((a, i) => {
              const on = revealedAnswers.includes(i);
              return (
                <button key={i} onClick={() => { sfx.correct(); toggleAnswer(i); }}
                  className={`rounded-lg border-2 p-3 text-sm font-bold transition ${
                    on ? "border-gold bg-gold-gradient text-primary-foreground shadow-gold" : "border-border bg-background hover:border-gold/50"
                  }`}>
                  {on ? a : `إجابة ${i + 1}`}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => { sfx.win(); finishRound(true); }} className="bg-gold-gradient px-8 font-black text-primary-foreground" size="lg">
            ✓ نجحوا
          </Button>
          <Button onClick={() => { sfx.wrong(); finishRound(false); }} variant="destructive" size="lg">
            ✗ فشلوا
          </Button>
        </div>
      </Card>
    </div>
  );
}

// =============== REVEAL ===============
function RevealScreen() {
  const { currentQuestion, history, nextRound } = useGame();
  const last = history[history.length - 1];
  if (!currentQuestion) return null;
  return (
    <div className="space-y-4">
      <ScoreBar />
      <Card className="bg-card p-6 shadow-gold-lg">
        <h2 className="mb-2 text-2xl font-black text-gold">الإجابات النموذجية</h2>
        <p className="mb-4 text-sm text-muted-foreground">{currentQuestion.prompt}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {currentQuestion.answers.map((a, i) => (
            <div key={i} className="rounded-lg border border-gold/40 bg-background/40 p-3 text-center text-sm font-bold text-gold">
              {a}
            </div>
          ))}
        </div>
        {last && (
          <div className="mt-5 rounded-lg bg-background/40 p-4 text-center text-sm">
            النتيجة: <span className="font-black text-gold">{last.achieved}</span> من <span className="font-black">{last.bidValue}</span>
          </div>
        )}
        <div className="mt-6 flex justify-center">
          <Button onClick={() => { sfx.start(); nextRound(); }} size="lg" className="bg-gold-gradient px-10 font-black text-primary-foreground">
            الجولة التالية ←
          </Button>
        </div>
      </Card>
    </div>
  );
}

// =============== FINISHED ===============
function FinishedScreen() {
  const { teamA, teamB, resetAll } = useGame();
  const winner = teamA.score > teamB.score ? teamA : teamB.score > teamA.score ? teamB : null;
  useEffect(() => { sfx.win(); }, []);

  return (
    <div className="relative">
      <Confetti />
      <Card className="bg-card p-8 text-center shadow-gold-lg">
        <Trophy className="mx-auto mb-4 h-20 w-20 text-gold" />
        <h2 className="text-3xl font-black text-gold-gradient md:text-4xl">
          {winner ? `${winner.name} هم الأبطال!` : "تعادل ملحمي!"}
        </h2>
        <div className="my-8 grid grid-cols-2 gap-4">
          <div className="rounded-xl border-2 p-4" style={{ borderColor: "var(--team-a)" }}>
            <div className="text-sm" style={{ color: "var(--team-a)" }}>{teamA.name}</div>
            <div className="text-5xl font-black text-gold">{teamA.score}</div>
          </div>
          <div className="rounded-xl border-2 p-4" style={{ borderColor: "var(--team-b)" }}>
            <div className="text-sm" style={{ color: "var(--team-b)" }}>{teamB.name}</div>
            <div className="text-5xl font-black text-gold">{teamB.score}</div>
          </div>
        </div>
        <div className="flex justify-center gap-3">
          <Button onClick={resetAll} className="bg-gold-gradient font-black text-primary-foreground" size="lg">مباراة جديدة</Button>
          <Link to="/history">
            <Button variant="outline" size="lg">عرض السجل</Button>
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

// Reuse Question type to avoid unused import warning
export type _Q = Question;
