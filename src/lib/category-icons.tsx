import {
  Cat, Tv, Trophy, User, Car, Gamepad2, BookOpen, Globe2, MapPin,
  UtensilsCrossed, Apple, Palette, Languages, Music2, Dumbbell,
  Film, Microscope, Heart, Star, BookMarked, Sparkles, Landmark, Cpu, ScrollText,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const map: Record<string, { Icon: LucideIcon; color: string; bg: string }> = {
  // v2.0 Built-in Arabic Bank Categories
  "السعودية والخليج": { Icon: Landmark,        color: "#10b981", bg: "rgba(16, 185, 129, 0.16)" },
  "الرياضة":          { Icon: Trophy,          color: "#f59e0b", bg: "rgba(245, 158, 11, 0.16)" },
  "الجغرافيا":        { Icon: Globe2,          color: "#38bdf8", bg: "rgba(56, 189, 248, 0.16)" },
  "التاريخ":          { Icon: ScrollText,      color: "#d97706", bg: "rgba(217, 119, 6, 0.16)" },
  "الأفلام والمسلسلات": { Icon: Film,          color: "#f43f5e", bg: "rgba(244, 63, 94, 0.16)" },
  "التقنية والعلوم":  { Icon: Cpu,             color: "#818cf8", bg: "rgba(129, 140, 248, 0.16)" },
  "الطعام والمطابخ":  { Icon: UtensilsCrossed, color: "#fb923c", bg: "rgba(251, 146, 60, 0.16)" },
  "الثقافة العامة":   { Icon: Sparkles,        color: "#eab308", bg: "rgba(234, 179, 8, 0.16)" },

  // Legacy Supabase Categories
  "أنمي":            { Icon: Sparkles,         color: "#a78bfa", bg: "rgba(167, 139, 250, 0.16)" },
  "كرتون":           { Icon: Tv,               color: "#f59e0b", bg: "rgba(245, 158, 11, 0.16)" },
  "كرة القدم":       { Icon: Trophy,           color: "#ec4899", bg: "rgba(236, 72, 153, 0.16)" },
  "لاعبون عرب":      { Icon: User,             color: "#38bdf8", bg: "rgba(56, 189, 248, 0.16)" },
  "سيارات":          { Icon: Car,              color: "#a78bfa", bg: "rgba(167, 139, 250, 0.16)" },
  "ألعاب فيديو":     { Icon: Gamepad2,         color: "#8b5cf6", bg: "rgba(139, 92, 246, 0.16)" },
  "ثقافة عامة":      { Icon: BookOpen,         color: "#fb923c", bg: "rgba(251, 146, 60, 0.16)" },
  "حيوانات":         { Icon: Cat,              color: "#22d3ee", bg: "rgba(34, 211, 238, 0.16)" },
  "فواكه وخضار":     { Icon: Apple,            color: "#4ade80", bg: "rgba(74, 222, 128, 0.16)" },
  "ألوان":           { Icon: Palette,          color: "#22d3ee", bg: "rgba(34, 211, 238, 0.16)" },
  "دول العالم":      { Icon: Globe2,           color: "#fb923c", bg: "rgba(251, 146, 60, 0.16)" },
  "عواصم الدول":     { Icon: MapPin,           color: "#4ade80", bg: "rgba(74, 222, 128, 0.16)" },
  "أكلات":           { Icon: UtensilsCrossed,  color: "#ec4899", bg: "rgba(236, 72, 153, 0.16)" },
  "سور القرآن":      { Icon: BookMarked,       color: "#ec4899", bg: "rgba(236, 72, 153, 0.16)" },
  "أنبياء ورسل":     { Icon: Star,             color: "#38bdf8", bg: "rgba(56, 189, 248, 0.16)" },
  "صحابة وخلفاء":    { Icon: Heart,            color: "#a78bfa", bg: "rgba(167, 139, 250, 0.16)" },
  "علماء واختراعات": { Icon: Microscope,       color: "#f59e0b", bg: "rgba(245, 158, 11, 0.16)" },
  "أفلام عربية":     { Icon: Film,             color: "#38bdf8", bg: "rgba(56, 189, 248, 0.16)" },
  "مغنون عرب":       { Icon: Music2,           color: "#22d3ee", bg: "rgba(34, 211, 238, 0.16)" },
  "رياضات أخرى":     { Icon: Dumbbell,         color: "#4ade80", bg: "rgba(74, 222, 128, 0.16)" },
  "لغات":            { Icon: Languages,        color: "#a78bfa", bg: "rgba(167, 139, 250, 0.16)" },
};

export function CategoryIcon({ name, size = 22 }: { name: string; size?: number }) {
  const it = map[name] ?? { Icon: Sparkles, color: "#eab308", bg: "rgba(234, 179, 8, 0.16)" };
  const { Icon, color, bg } = it;
  return (
    <span
      className="inline-flex items-center justify-center rounded-xl border border-white/10"
      style={{ background: bg, color, width: size + 18, height: size + 18 }}
    >
      <Icon style={{ width: size, height: size }} />
    </span>
  );
}
