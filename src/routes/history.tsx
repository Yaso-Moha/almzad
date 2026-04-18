import { createFileRoute, Link } from "@tanstack/react-router";
import { useGame } from "@/lib/game-store";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Trophy, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/history")({
  component: HistoryPage,
});

function HistoryPage() {
  const matches = useGame((s) => s.matchHistory);
  return (
    <div className="min-h-screen px-4 py-6 md:px-8">
      <header className="mx-auto mb-6 flex max-w-4xl items-center justify-between">
        <h1 className="text-3xl font-black text-gold-gradient">سجل المباريات</h1>
        <Link to="/"><Button variant="outline" className="gap-2"><ArrowRight className="h-4 w-4" /> رجوع</Button></Link>
      </header>
      <main className="mx-auto max-w-4xl space-y-3">
        {matches.length === 0 && (
          <Card className="bg-card p-10 text-center">
            <Trophy className="mx-auto mb-3 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">لا توجد مباريات سابقة بعد. ابدأ مباراتك الأولى!</p>
          </Card>
        )}
        {matches.map((m) => (
          <Card key={m.id} className="bg-card p-4">
            <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>{new Date(m.date).toLocaleString("ar")}</span>
              <span className="flex items-center gap-2">
                <span className="rounded-full bg-secondary px-2 py-0.5 font-bold text-gold">
                  {m.mode === "lightning" ? "⚡ التحدي السريع" : "🏛 المزاد الكبير"}
                </span>
                <span>{m.rounds} جولات</span>
              </span>
            </div>
            <div className="grid grid-cols-3 items-center gap-3">
              <div className="text-center">
                <div className="text-sm" style={{ color: "var(--team-a)" }}>{m.teamAName}</div>
                <div className="text-3xl font-black text-gold">{m.scoreA}</div>
              </div>
              <div className="text-center text-sm font-bold">
                {m.winner === "tie" ? "تعادل" : (
                  <span className="text-gold">🏆 {m.winner === "A" ? m.teamAName : m.teamBName}</span>
                )}
              </div>
              <div className="text-center">
                <div className="text-sm" style={{ color: "var(--team-b)" }}>{m.teamBName}</div>
                <div className="text-3xl font-black text-gold">{m.scoreB}</div>
              </div>
            </div>
          </Card>
        ))}
      </main>
    </div>
  );
}
