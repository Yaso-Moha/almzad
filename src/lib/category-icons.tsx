import {
  Cat, Tv, Trophy, User, Car, Gamepad2, BookOpen, Globe2, MapPin,
  UtensilsCrossed, Apple, Palette, Languages, Music2, Dumbbell,
  Film, Microscope, Heart, Star, Drumstick, BookMarked, Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const map: Record<string, { Icon: LucideIcon; color: string; bg: string }> = {
  "أنمي":            { Icon: Sparkles,         color: "#7c3aed", bg: "#ede9fe" },
  "كرتون":           { Icon: Tv,               color: "#f59e0b", bg: "#fef3c7" },
  "كرة القدم":       { Icon: Trophy,           color: "#db2777", bg: "#fce7f3" },
  "لاعبون عرب":      { Icon: User,             color: "#0ea5e9", bg: "#e0f2fe" },
  "سيارات":          { Icon: Car,              color: "#7c3aed", bg: "#ede9fe" },
  "ألعاب فيديو":     { Icon: Gamepad2,         color: "#8b5cf6", bg: "#ede9fe" },
  "ثقافة عامة":      { Icon: BookOpen,         color: "#f97316", bg: "#ffedd5" },
  "حيوانات":         { Icon: Cat,              color: "#06b6d4", bg: "#cffafe" },
  "فواكه وخضار":     { Icon: Apple,            color: "#16a34a", bg: "#dcfce7" },
  "ألوان":           { Icon: Palette,          color: "#06b6d4", bg: "#cffafe" },
  "دول العالم":      { Icon: Globe2,           color: "#f97316", bg: "#ffedd5" },
  "عواصم الدول":     { Icon: MapPin,           color: "#16a34a", bg: "#dcfce7" },
  "أكلات":           { Icon: UtensilsCrossed,  color: "#db2777", bg: "#fce7f3" },
  "سور القرآن":      { Icon: BookMarked,       color: "#db2777", bg: "#fce7f3" },
  "أنبياء ورسل":     { Icon: Star,             color: "#0ea5e9", bg: "#e0f2fe" },
  "صحابة وخلفاء":    { Icon: Heart,            color: "#7c3aed", bg: "#ede9fe" },
  "علماء واختراعات": { Icon: Microscope,       color: "#f59e0b", bg: "#fef3c7" },
  "أفلام عربية":     { Icon: Film,             color: "#0ea5e9", bg: "#e0f2fe" },
  "مغنون عرب":       { Icon: Music2,           color: "#06b6d4", bg: "#cffafe" },
  "رياضات أخرى":     { Icon: Dumbbell,         color: "#16a34a", bg: "#dcfce7" },
  "لغات":            { Icon: Languages,        color: "#7c3aed", bg: "#ede9fe" },
};

export function CategoryIcon({ name, size = 22 }: { name: string; size?: number }) {
  const it = map[name] ?? { Icon: Drumstick, color: "#f97316", bg: "#ffedd5" };
  const { Icon, color, bg } = it;
  return (
    <span
      className="inline-flex items-center justify-center rounded-lg"
      style={{ background: bg, color, width: size + 14, height: size + 14 }}
    >
      <Icon style={{ width: size, height: size }} />
    </span>
  );
}
