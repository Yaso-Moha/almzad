// المزاد - Game state store (zustand) + types
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Difficulty = 200 | 400 | 600;
export type TeamId = "A" | "B";
export type GameMode = "classic" | "lightning"; // classic = المزاد الكبير, lightning = التحدي السريع

export interface Question {
  id: string;
  category: string;
  difficulty: number;
  prompt: string;
  answers: string[];
  min_count: number;
  is_limited?: boolean;
}

export interface PowerUps {
  double: boolean;
  minusTwo: boolean;
  steal: boolean;
  freeze: boolean;
}

const defaultPowerUps = (): PowerUps => ({
  double: true,
  minusTwo: true,
  steal: true,
  freeze: true,
});

export interface Team {
  id: TeamId;
  name: string;
  score: number;
  powerUps: PowerUps;
}

export interface PickedCell {
  category: string;
  difficulty: Difficulty;
  slot: 0 | 1;
  takenBy?: TeamId;
}

export interface GameRound {
  category: string;
  difficulty: Difficulty;
  winner?: TeamId;
  bidValue: number;
  achieved: number;
  question?: Question;
}

export interface MatchHistoryEntry {
  id: string;
  date: number;
  mode: GameMode;
  teamAName: string;
  teamBName: string;
  scoreA: number;
  scoreB: number;
  winner: TeamId | "tie";
  rounds: number;
}

export type Phase =
  | "setup"
  | "board"
  | "bidding"
  | "playing"
  | "reveal"
  | "finished"
  // Lightning-specific phases
  | "lightning_board"
  | "lightning_playing"
  | "lightning_score";

interface GameState {
  mode: GameMode;
  selectedCategories: string[];
  // Lightning: tracks how many questions used per category (max 5 each)
  lightningUsage: Record<string, number>;
  teamA: Team;
  teamB: Team;
  turn: TeamId;
  refereeMode: boolean;
  powerUpsEnabled: boolean;
  roundsPlayed: number;
  takenCells: PickedCell[];

  phase: Phase;
  currentQuestion?: Question;
  currentDifficulty?: Difficulty;
  currentCategory?: string;
  currentSlot?: 0 | 1;
  currentBid: number;
  currentBidder?: TeamId;
  bidStartingMin: number;
  activePowerUps: { double: boolean; minusTwo: boolean; freeze: boolean };
  revealedAnswers: number[];
  achievedCount: number;
  history: GameRound[];

  matchHistory: MatchHistoryEntry[];

  setupGame: (input: {
    mode: GameMode;
    teamAName: string;
    teamBName: string;
    categories: string[];
    refereeMode: boolean;
    powerUpsEnabled: boolean;
  }) => void;
  pickCell: (category: string, difficulty: Difficulty, slot: 0 | 1, question: Question) => void;
  replaceCurrentQuestion: (question: Question) => void;
  goBackToBoard: () => void;
  placeBid: (team: TeamId, value: number) => void;
  togglePowerUp: (team: TeamId, key: keyof PowerUps) => void;
  startPlaying: () => void;
  toggleAnswer: (idx: number) => void;
  finishRound: (success: boolean) => void;
  reveal: () => void;
  // Reveal-screen override: change winner's awarded points to half (or restore full)
  applyPointsOverride: (mode: "full" | "half") => void;
  nextRound: () => void;
  endMatch: () => void;
  exitMatch: () => void;
  resetAll: () => void;
  clearMatchHistory: () => void;
  adjustScore: (team: TeamId, delta: number) => void;
  switchTurn: () => void;

  // Lightning-mode actions
  pickLightningQuestion: (category: string, question: Question) => void;
  awardLightning: (points: 200 | 400 | 600 | 0) => void;
}

const initialTeam = (id: TeamId, name: string): Team => ({
  id,
  name,
  score: 0,
  powerUps: defaultPowerUps(),
});

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      mode: "classic",
      selectedCategories: [],
      lightningUsage: {},
      teamA: initialTeam("A", "الفريق الأول"),
      teamB: initialTeam("B", "الفريق الثاني"),
      turn: "A",
      refereeMode: false,
      powerUpsEnabled: true,
      roundsPlayed: 0,
      takenCells: [],

      phase: "setup",
      currentBid: 0,
      bidStartingMin: 0,
      activePowerUps: { double: false, minusTwo: false, freeze: false },
      revealedAnswers: [],
      achievedCount: 0,
      history: [],

      matchHistory: [],

      setupGame: ({ mode, teamAName, teamBName, categories, refereeMode, powerUpsEnabled }) => {
        set({
          mode,
          teamA: initialTeam("A", teamAName || "الفريق الأول"),
          teamB: initialTeam("B", teamBName || "الفريق الثاني"),
          selectedCategories: categories,
          lightningUsage: {},
          refereeMode,
          powerUpsEnabled,
          turn: "A",
          roundsPlayed: 0,
          takenCells: [],
          history: [],
          phase: mode === "lightning" ? "lightning_board" : "board",
        });
      },

      pickCell: (category, difficulty, slot, question) => {
        // Bidding always starts at 0 (flexible bidding for everyone)
        set({
          phase: "bidding",
          currentCategory: category,
          currentDifficulty: difficulty,
          currentSlot: slot,
          currentQuestion: question,
          currentBid: 0,
          currentBidder: undefined,
          bidStartingMin: 0,
          activePowerUps: { double: false, minusTwo: false, freeze: false },
          revealedAnswers: [],
          achievedCount: 0,
        });
      },

      replaceCurrentQuestion: (question) => {
        set({
          currentQuestion: question,
          revealedAnswers: [],
          achievedCount: 0,
        });
      },

      goBackToBoard: () => {
        const isLightning = get().mode === "lightning";
        set({
          phase: isLightning ? "lightning_board" : "board",
          currentCategory: undefined,
          currentDifficulty: undefined,
          currentSlot: undefined,
          currentQuestion: undefined,
          currentBid: 0,
          currentBidder: undefined,
          activePowerUps: { double: false, minusTwo: false, freeze: false },
          revealedAnswers: [],
          achievedCount: 0,
        });
      },

      placeBid: (team, value) => {
        const { currentBid, currentQuestion } = get();
        if (value <= currentBid) return;
        // Cap bid at the number of available answers for this question
        const maxBid = currentQuestion ? currentQuestion.answers.length : value;
        const capped = Math.min(value, maxBid);
        if (capped <= currentBid) return;
        set({ currentBid: capped, currentBidder: team });
      },

      togglePowerUp: (team, key) => {
        const { powerUpsEnabled } = get();
        if (!powerUpsEnabled) return;
        const t = team === "A" ? get().teamA : get().teamB;
        if (!t.powerUps[key]) return;
        const updated: Team = {
          ...t,
          powerUps: { ...t.powerUps, [key]: false },
        };
        const patch: Partial<GameState> = team === "A" ? { teamA: updated } : { teamB: updated };
        if (key === "double" || key === "minusTwo" || key === "freeze") {
          patch.activePowerUps = { ...get().activePowerUps, [key]: true };
        }
        set(patch as Partial<GameState>);
      },

      startPlaying: () => {
        const { currentBidder, currentBid, activePowerUps } = get();
        if (!currentBidder || currentBid <= 0) return;
        const adjusted = Math.max(1, currentBid - (activePowerUps.minusTwo ? 2 : 0));
        set({ phase: "playing", currentBid: adjusted });
      },

      toggleAnswer: (idx) => {
        const { revealedAnswers } = get();
        const has = revealedAnswers.includes(idx);
        const next = has ? revealedAnswers.filter((i) => i !== idx) : [...revealedAnswers, idx];
        set({ revealedAnswers: next, achievedCount: next.length });
      },

      finishRound: (success) => {
        const {
          currentBidder, currentBid, currentDifficulty, currentCategory,
          activePowerUps, teamA, teamB, achievedCount,
        } = get();
        if (!currentBidder || !currentDifficulty || !currentCategory) return;
        const points = currentDifficulty * (activePowerUps.double ? 2 : 1);

        let nextA = teamA, nextB = teamB;
        let winner: TeamId | undefined;
        if (success) {
          if (currentBidder === "A") nextA = { ...teamA, score: teamA.score + points };
          else nextB = { ...teamB, score: teamB.score + points };
          winner = currentBidder;
        } else {
          // Fair penalty: if achieved >= half the bid → opponent gets half points;
          // if below half, opponent gets full points (anti-abuse).
          const opp: TeamId = currentBidder === "A" ? "B" : "A";
          const reachedHalf = achievedCount * 2 >= currentBid;
          const oppGain = reachedHalf ? Math.floor(points / 2) : points;
          if (opp === "A") nextA = { ...teamA, score: teamA.score + oppGain };
          else nextB = { ...teamB, score: teamB.score + oppGain };
          winner = opp;
        }
        set({
          teamA: nextA,
          teamB: nextB,
          phase: "reveal",
          history: [...get().history, {
            category: currentCategory,
            difficulty: currentDifficulty as Difficulty,
            winner,
            bidValue: currentBid,
            achieved: get().achievedCount,
            question: get().currentQuestion,
          }],
        });
      },

      reveal: () => set({ phase: "reveal" }),

      // Adjust the last round's awarded points: full = original, half = floor(half)
      applyPointsOverride: (overrideMode) => {
        const state = get();
        const last = state.history[state.history.length - 1];
        if (!last || !last.winner) return;
        const fullPoints = last.difficulty;
        const targetPoints = overrideMode === "half" ? Math.floor(fullPoints / 2) : fullPoints;
        // We need to know what was previously awarded for this round to compute the delta.
        // Track it on the round entry.
        const prevAwarded = (last as GameRound & { _awarded?: number })._awarded ?? fullPoints;
        const delta = targetPoints - prevAwarded;
        if (delta === 0) return;
        const winnerId = last.winner;
        const team = winnerId === "A" ? state.teamA : state.teamB;
        const updated: Team = { ...team, score: Math.max(0, team.score + delta) };
        const newHistory = [...state.history];
        newHistory[newHistory.length - 1] = {
          ...last,
          ...({ _awarded: targetPoints } as Partial<GameRound>),
        };
        if (winnerId === "A") set({ teamA: updated, history: newHistory });
        else set({ teamB: updated, history: newHistory });
      },

      nextRound: () => {
        const { roundsPlayed, currentCategory, currentDifficulty, currentSlot, takenCells, turn, selectedCategories } = get();
        const newTaken = currentCategory && currentDifficulty && currentSlot !== undefined
          ? [...takenCells, { category: currentCategory, difficulty: currentDifficulty, slot: currentSlot }]
          : takenCells;
        const next = roundsPlayed + 1;

        const totalCells = selectedCategories.length * 6;
        const allDone = newTaken.length >= totalCells;

        if (allDone) {
          const a = get().teamA, b = get().teamB;
          const winner: TeamId | "tie" = a.score > b.score ? "A" : b.score > a.score ? "B" : "tie";
          const entry: MatchHistoryEntry = {
            id: crypto.randomUUID(),
            date: Date.now(),
            mode: get().mode,
            teamAName: a.name,
            teamBName: b.name,
            scoreA: a.score,
            scoreB: b.score,
            winner,
            rounds: next,
          };
          set({
            phase: "finished",
            roundsPlayed: next,
            takenCells: newTaken,
            matchHistory: [entry, ...get().matchHistory].slice(0, 50),
          });
        } else {
          set({
            phase: "board",
            roundsPlayed: next,
            takenCells: newTaken,
            turn: turn === "A" ? "B" : "A",
            currentCategory: undefined,
            currentDifficulty: undefined,
            currentSlot: undefined,
            currentQuestion: undefined,
            currentBid: 0,
            currentBidder: undefined,
            revealedAnswers: [],
            achievedCount: 0,
            activePowerUps: { double: false, minusTwo: false, freeze: false },
          });
        }
      },

      endMatch: () => {
        const a = get().teamA, b = get().teamB;
        const winner: TeamId | "tie" = a.score > b.score ? "A" : b.score > a.score ? "B" : "tie";
        const entry: MatchHistoryEntry = {
          id: crypto.randomUUID(),
          date: Date.now(),
          mode: get().mode,
          teamAName: a.name,
          teamBName: b.name,
          scoreA: a.score,
          scoreB: b.score,
          winner,
          rounds: get().roundsPlayed,
        };
        set({
          phase: "finished",
          matchHistory: [entry, ...get().matchHistory].slice(0, 50),
        });
      },

      exitMatch: () => set({
        phase: "setup",
        roundsPlayed: 0,
        takenCells: [],
        history: [],
        lightningUsage: {},
        teamA: initialTeam("A", "الفريق الأول"),
        teamB: initialTeam("B", "الفريق الثاني"),
        currentCategory: undefined,
        currentDifficulty: undefined,
        currentSlot: undefined,
        currentQuestion: undefined,
        currentBid: 0,
        currentBidder: undefined,
        revealedAnswers: [],
        achievedCount: 0,
        activePowerUps: { double: false, minusTwo: false, freeze: false },
      }),

      resetAll: () => set({
        phase: "setup",
        roundsPlayed: 0,
        takenCells: [],
        history: [],
        lightningUsage: {},
        teamA: initialTeam("A", "الفريق الأول"),
        teamB: initialTeam("B", "الفريق الثاني"),
        currentCategory: undefined,
        currentDifficulty: undefined,
        currentSlot: undefined,
        currentQuestion: undefined,
        currentBid: 0,
        currentBidder: undefined,
        revealedAnswers: [],
        achievedCount: 0,
        activePowerUps: { double: false, minusTwo: false, freeze: false },
      }),

      clearMatchHistory: () => set({ matchHistory: [] }),

      adjustScore: (team, delta) => {
        const t = team === "A" ? get().teamA : get().teamB;
        const updated: Team = { ...t, score: Math.max(0, t.score + delta) };
        if (team === "A") set({ teamA: updated });
        else set({ teamB: updated });
      },

      switchTurn: () => set({ turn: get().turn === "A" ? "B" : "A" }),

      // ============= LIGHTNING =============
      pickLightningQuestion: (category, question) => {
        const usage = get().lightningUsage;
        set({
          phase: "lightning_playing",
          currentCategory: category,
          currentDifficulty: 200,
          currentQuestion: question,
          achievedCount: 0,
          revealedAnswers: [],
          lightningUsage: { ...usage, [category]: (usage[category] ?? 0) + 1 },
        });
      },

      awardLightning: (points) => {
        const { turn, teamA, teamB, currentCategory, currentQuestion, lightningUsage, selectedCategories, roundsPlayed } = get();
        if (!currentCategory || !currentQuestion) return;

        // Apply points
        let nextA = teamA, nextB = teamB;
        if (points > 0) {
          if (turn === "A") nextA = { ...teamA, score: teamA.score + points };
          else nextB = { ...teamB, score: teamB.score + points };
        }
        const next = roundsPlayed + 1;

        // Check completion: all selected categories used 5 times
        const totalQuestionsTarget = selectedCategories.length * 5;
        const totalUsed = selectedCategories.reduce((acc, c) => acc + (lightningUsage[c] ?? 0), 0);

        if (totalUsed >= totalQuestionsTarget) {
          const winner: TeamId | "tie" = nextA.score > nextB.score ? "A" : nextB.score > nextA.score ? "B" : "tie";
          const entry: MatchHistoryEntry = {
            id: crypto.randomUUID(),
            date: Date.now(),
            mode: "lightning",
            teamAName: nextA.name,
            teamBName: nextB.name,
            scoreA: nextA.score,
            scoreB: nextB.score,
            winner,
            rounds: next,
          };
          set({
            teamA: nextA,
            teamB: nextB,
            phase: "finished",
            roundsPlayed: next,
            matchHistory: [entry, ...get().matchHistory].slice(0, 50),
          });
        } else {
          set({
            teamA: nextA,
            teamB: nextB,
            phase: "lightning_board",
            roundsPlayed: next,
            turn: turn === "A" ? "B" : "A",
            currentCategory: undefined,
            currentQuestion: undefined,
            achievedCount: 0,
            revealedAnswers: [],
          });
        }
      },
    }),
    {
      name: "mazad-game",
      partialize: (s) => ({
        matchHistory: s.matchHistory,
      }),
    }
  )
);
