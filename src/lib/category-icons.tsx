import {
  Cat, Tv, Trophy, User, Car, Gamepad2, BookOpen, Globe2, MapPin,
  UtensilsCrossed, Apple, Palette, Languages, Music2, Dumbbell,
  Film, Microscope, Heart, Star, BookMarked, Sparkles, Landmark, Cpu, ScrollText,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface CategoryTheme {
  Icon: LucideIcon;
  gradFrom: string;
  gradTo: string;
  lip: string;
  emoji: string;
}

const map: Record<string, CategoryTheme> = {
  "السعودية والخليج":   { Icon: Landmark,        gradFrom: "#10d68b", gradTo: "#059669", lip: "#046c4e", emoji: "🌴" },
  "الرياضة":            { Icon: Trophy,          gradFrom: "#ffb703", gradTo: "#f77f00", lip: "#b45309", emoji: "⚽" },
  "الجغرافيا":          { Icon: Globe2,          gradFrom: "#38bdf8", gradTo: "#0284c7", lip: "#075985", emoji: "🌍" },
  "التاريخ":            { Icon: ScrollText,      gradFrom: "#fb923c", gradTo: "#ea580c", lip: "#9a3412", emoji: "🏛️" },
  "الأفلام والمسلسلات": { Icon: Film,            gradFrom: "#ff4d8d", gradTo: "#db2777", lip: "#9d174d", emoji: "🎬" },
  "التقنية والعلوم":    { Icon: Cpu,             gradFrom: "#818cf8", gradTo: "#4f46e5", lip: "#3730a3", emoji: "🤖" },
  "الطعام والمطابخ":    { Icon: UtensilsCrossed, gradFrom: "#ff5c5c", gradTo: "#e11d48", lip: "#9f1239", emoji: "🍽️" },
  "الثقافة العامة":     { Icon: Sparkles,        gradFrom: "#a855f7", gradTo: "#7e22ce", lip: "#581c87", emoji: "💡" },

  // Legacy Supabase categories
  "أنمي":            { Icon: Sparkles,         gradFrom: "#a855f7", gradTo: "#7e22ce", lip: "#581c87", emoji: "⚡" },
  "كرتون":           { Icon: Tv,               gradFrom: "#ffb703", gradTo: "#f59e0b", lip: "#b45309", emoji: "📺" },
  "كرة القدم":       { Icon: Trophy,           gradFrom: "#10d68b", gradTo: "#059669", lip: "#046c4e", emoji: "⚽" },
  "لاعبون عرب":      { Icon: User,             gradFrom: "#38bdf8", gradTo: "#0284c7", lip: "#075985", emoji: "🏃" },
  "سيارات":          { Icon: Car,              gradFrom: "#ff5c5c", gradTo: "#dc2626", lip: "#991b1b", emoji: "🏎️" },
  "ألعاب فيديو":     { Icon: Gamepad2,         gradFrom: "#818cf8", gradTo: "#4f46e5", lip: "#3730a3", emoji: "🎮" },
  "ثقافة عامة":      { Icon: BookOpen,         gradFrom: "#fb923c", gradTo: "#ea580c", lip: "#9a3412", emoji: "📚" },
  "حيوانات":         { Icon: Cat,              gradFrom: "#22d3ee", gradTo: "#0891b2", lip: "#155e75", emoji: "🦁" },
  "فواكه وخضار":     { Icon: Apple,            gradFrom: "#4ade80", gradTo: "#16a34a", lip: "#166534", emoji: "🍎" },
  "ألوان":           { Icon: Palette,          gradFrom: "#f472b6", gradTo: "#db2777", lip: "#9d174d", emoji: "🎨" },
  "دول العالم":      { Icon: Globe2,           gradFrom: "#38bdf8", gradTo: "#0284c7", lip: "#075985", emoji: "🗺️" },
  "عواصم الدول":     { Icon: MapPin,           gradFrom: "#34d399", gradTo: "#059669", lip: "#065f46", emoji: "📍" },
  "أكلات":           { Icon: UtensilsCrossed,  gradFrom: "#ff5c5c", gradTo: "#e11d48", lip: "#9f1239", emoji: "🍔" },
  "سور القرآن":      { Icon: BookMarked,       gradFrom: "#10b981", gradTo: "#047857", lip: "#064e3b", emoji: "📖" },
  "أنبياء ورسل":     { Icon: Star,             gradFrom: "#facc15", gradTo: "#ca8a04", lip: "#854d0e", emoji: "✨" },
  "صحابة وخلفاء":    { Icon: Heart,            gradFrom: "#a78bfa", gradTo: "#7c3aed", lip: "#5b21b6", emoji: "🌙" },
  "علماء واختراعات": { Icon: Microscope,       gradFrom: "#60a5fa", gradTo: "#2563eb", lip: "#1e40af", emoji: "🔬" },
  "أفلام عربية":     { Icon: Film,             gradFrom: "#ff4d8d", gradTo: "#db2777", lip: "#9d174d", emoji: "🎬" },
  "مغنون عرب":       { Icon: Music2,           gradFrom: "#c084fc", gradTo: "#9333ea", lip: "#6b21a8", emoji: "🎵" },
  "رياضات أخرى":     { Icon: Dumbbell,         gradFrom: "#fb923c", gradTo: "#ea580c", lip: "#9a3412", emoji: "🏅" },
  "لغات":            { Icon: Languages,        gradFrom: "#2dd4bf", gradTo: "#0d9488", lip: "#115e59", emoji: "🗣️" },
};

const fallback: CategoryTheme = {
  Icon: Sparkles,
  gradFrom: "#a855f7",
  gradTo: "#7e22ce",
  lip: "#581c87",
  emoji: "✨",
};

export function getCategoryTheme(name: string): CategoryTheme {
  return map[name] ?? fallback;
}

export function CategoryIcon({ name, size = 22 }: { name: string; size?: number }) {
  const { Icon, gradFrom, gradTo, lip } = getCategoryTheme(name);
  return (
    <span
      className="inline-flex items-center justify-center rounded-2xl text-white"
      style={{
        background: `linear-gradient(180deg, ${gradFrom}, ${gradTo})`,
        boxShadow: `0 4px 0 ${lip}, inset 0 2px 0 rgba(255,255,255,0.35)`,
        width: size + 20,
        height: size + 20,
      }}
    >
      <Icon style={{ width: size, height: size }} strokeWidth={2.5} />
    </span>
  );
}
