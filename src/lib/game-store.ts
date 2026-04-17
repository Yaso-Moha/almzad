// المزاد - Game state store (zustand) + types
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Difficulty = 200 | 400 | 600;
export type TeamId = "A" | "B";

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
  | "finished";

interface GameState {
  selectedCategories: string[];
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
  nextRound: () => void;
  endMatch: () => void;
  exitMatch: () => void;
  resetAll: () => void;
  adjustScore: (team: TeamId, delta: number) => void;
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
      selectedCategories: [],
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

      setupGame: ({ teamAName, teamBName, categories, refereeMode, powerUpsEnabled }) => {
        set({
          teamA: initialTeam("A", teamAName || "الفريق الأول"),
          teamB: initialTeam("B", teamBName || "الفريق الثاني"),
          selectedCategories: categories,
          refereeMode,
          powerUpsEnabled,
          turn: "A",
          roundsPlayed: 0,
          takenCells: [],
          history: [],
          phase: "board",
        });
      },

      pickCell: (category, difficulty, slot, question) => {
        // For limited questions (e.g., 7 wonders), start near the cap; otherwise start at 0
        const start = question.is_limited ? Math.max(0, (question.min_count ?? 1) - 1) : 0;
        set({
          phase: "bidding",
          currentCategory: category,
          currentDifficulty: difficulty,
          currentSlot: slot,
          currentQuestion: question,
          currentBid: start,
          currentBidder: undefined,
          bidStartingMin: start,
          activePowerUps: { double: false, minusTwo: false, freeze: false },
          revealedAnswers: [],
          achievedCount: 0,
        });
      },

      // Replace the current question (mid-game change) without affecting bids/scores
      replaceCurrentQuestion: (question) => {
        set({
          currentQuestion: question,
          revealedAnswers: [],
          achievedCount: 0,
        });
      },

      goBackToBoard: () => {
        set({
          phase: "board",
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
        const { currentBid } = get();
        if (value <= currentBid) return;
        set({ currentBid: value, currentBidder: team });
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
          // Fair penalty: if achieved >= half the bid, opponent gets only half;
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

      nextRound: () => {
        const { roundsPlayed, currentCategory, currentDifficulty, currentSlot, takenCells, turn, selectedCategories } = get();
        const newTaken = currentCategory && currentDifficulty && currentSlot !== undefined
          ? [...takenCells, { category: currentCategory, difficulty: currentDifficulty, slot: currentSlot }]
          : takenCells;
        const next = roundsPlayed + 1;

        // Total cells available = categories × 3 difficulties × 2 slots
        const totalCells = selectedCategories.length * 6;
        const allDone = newTaken.length >= totalCells;

        if (allDone) {
          const a = get().teamA, b = get().teamB;
          const winner: TeamId | "tie" = a.score > b.score ? "A" : b.score > a.score ? "B" : "tie";
          const entry: MatchHistoryEntry = {
            id: crypto.randomUUID(),
            date: Date.now(),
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

      adjustScore: (team, delta) => {
        const t = team === "A" ? get().teamA : get().teamB;
        const updated: Team = { ...t, score: Math.max(0, t.score + delta) };
        if (team === "A") set({ teamA: updated });
        else set({ teamB: updated });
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
