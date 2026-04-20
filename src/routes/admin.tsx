import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useIsAdmin } from "@/lib/use-role";
import { invalidateQuestionsCache } from "@/lib/questions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { CategoryIcon } from "@/lib/category-icons";
import {
  ArrowRight,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Shield,
  ChevronLeft,
  Save,
  AlertTriangle,
  ListChecks,
  Edit3,
  Users as UsersIcon,
  Gamepad2,
  Bolt,
  FolderOpen,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

type QRow = {
  id: string;
  category: string;
  difficulty: number;
  prompt: string;
  answers: string[];
  min_count: number;
  is_limited: boolean;
};

function AdminPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: roleLoading } = useIsAdmin();

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth" });
  }, [authLoading, user, navigate]);

  if (authLoading || roleLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-gold">جارٍ التحميل...</div>
      </div>
    );
  }

  if (!user) return null;

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <Card className="max-w-md p-8 text-center shadow-gold">
          <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-destructive" />
          <h1 className="mb-2 text-2xl font-bold text-destructive">غير مصرح</h1>
          <p className="mb-6 text-muted-foreground">هذه الصفحة مخصصة للمشرفين فقط.</p>
          <Link to="/">
            <Button variant="outline" className="gap-2">
              <ArrowRight className="h-4 w-4" /> العودة للرئيسية
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return <AdminDashboard />;
}

function StatCard({
  label,
  value,
  icon,
  tone = "default",
}: {
  label: string;
  value: number | null;
  icon: React.ReactNode;
  tone?: "default" | "warn";
}) {
  const toneClass =
    tone === "warn"
      ? "border-destructive/30 text-destructive"
      : "border-gold/30 text-gold";
  return (
    <Card className={`flex items-center justify-between gap-4 p-4 shadow-gold ${toneClass}`}>
      <div className="text-right">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-2xl font-black">
          {value === null ? <span className="opacity-50">—</span> : value.toLocaleString("ar-EG")}
        </div>
      </div>
      <div className="rounded-full bg-secondary p-2">{icon}</div>
    </Card>
  );
}

function AdminDashboard() {
  const [rows, setRows] = useState<QRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"categories" | "questions" | "lightning">("categories");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<QRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<QRow | null>(null);
  const [bulkSelected, setBulkSelected] = useState<Set<string>>(new Set());
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [renamingCat, setRenamingCat] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deletingCat, setDeletingCat] = useState<string | null>(null);
  const [userCount, setUserCount] = useState<number | null>(null);
  const [gameCount, setGameCount] = useState<number | null>(null);

  const loadAll = async () => {
    setLoading(true);
    const all: QRow[] = [];
    const PAGE = 1000;
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from("questions")
        .select("id,category,difficulty,prompt,answers,min_count,is_limited")
        .range(from, from + PAGE - 1);
      if (error || !data || data.length === 0) break;
      for (const r of data) {
        all.push({
          id: r.id,
          category: r.category,
          difficulty: r.difficulty,
          prompt: r.prompt,
          answers: Array.isArray(r.answers) ? (r.answers as string[]) : [],
          min_count: r.min_count,
          is_limited: !!r.is_limited,
        });
      }
      if (data.length < PAGE) break;
    }
    setRows(all);
    setLoading(false);
  };

  useEffect(() => {
    void loadAll();
    // Load stats: registered users + games played (admin-only via RLS)
    void (async () => {
      const [usersRes, gamesRes] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("game_sessions").select("*", { count: "exact", head: true }),
      ]);
      setUserCount(usersRes.count ?? 0);
      setGameCount(gamesRes.count ?? 0);
    })();
  }, []);

  const categories = useMemo(() => {
    const map = new Map<string, { count: number; lowAnswers: number }>();
    for (const r of rows) {
      const cur = map.get(r.category) ?? { count: 0, lowAnswers: 0 };
      cur.count += 1;
      if (r.answers.length < 15) cur.lowAnswers += 1;
      map.set(r.category, cur);
    }
    return Array.from(map.entries())
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => a.name.localeCompare(b.name, "ar"));
  }, [rows]);

  const totalQuestions = rows.length;
  const totalLow = useMemo(() => rows.filter((r) => r.answers.length < 15).length, [rows]);

  const categoryQuestions = useMemo(() => {
    if (!activeCategory) return [];
    const q = rows.filter((r) => r.category === activeCategory);
    if (!search.trim()) return q.sort((a, b) => a.difficulty - b.difficulty);
    const needle = search.trim().toLowerCase();
    return q
      .filter(
        (r) =>
          r.prompt.toLowerCase().includes(needle) ||
          r.answers.some((a) => a.toLowerCase().includes(needle)),
      )
      .sort((a, b) => a.difficulty - b.difficulty);
  }, [rows, activeCategory, search]);

  const openCategory = (c: string) => {
    setActiveCategory(c);
    setView("questions");
    setSearch("");
    setBulkSelected(new Set());
  };

  const goBack = () => {
    setView("categories");
    setActiveCategory(null);
    setBulkSelected(new Set());
  };

  const handleDelete = async (q: QRow) => {
    const { error } = await supabase.from("questions").delete().eq("id", q.id);
    if (error) {
      toast.error("فشل الحذف: " + error.message);
      return;
    }
    invalidateQuestionsCache();
    setRows((prev) => prev.filter((r) => r.id !== q.id));
    setDeleting(null);
    toast.success("تم حذف السؤال");
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(bulkSelected);
    if (ids.length === 0) return;
    const { error } = await supabase.from("questions").delete().in("id", ids);
    if (error) {
      toast.error("فشل الحذف الجماعي: " + error.message);
      return;
    }
    invalidateQuestionsCache();
    setRows((prev) => prev.filter((r) => !bulkSelected.has(r.id)));
    setBulkSelected(new Set());
    setBulkConfirm(false);
    toast.success(`تم حذف ${ids.length} سؤال`);
  };

  const handleSave = async (draft: QRow, isNew: boolean) => {
    if (!draft.prompt.trim()) {
      toast.error("نص السؤال مطلوب");
      return;
    }
    if (!draft.category.trim()) {
      toast.error("الفئة مطلوبة");
      return;
    }
    const cleaned = {
      category: draft.category.trim(),
      difficulty: draft.difficulty,
      prompt: draft.prompt.trim(),
      answers: draft.answers.map((a) => a.trim()).filter(Boolean),
      min_count: Math.max(1, Number(draft.min_count) || 3),
      is_limited: !!draft.is_limited,
    };
    if (isNew) {
      const { data, error } = await supabase
        .from("questions")
        .insert(cleaned)
        .select("id,category,difficulty,prompt,answers,min_count,is_limited")
        .single();
      if (error || !data) {
        toast.error("فشل الإضافة: " + (error?.message ?? ""));
        return;
      }
      invalidateQuestionsCache();
      setRows((prev) => [
        ...prev,
        {
          id: data.id,
          category: data.category,
          difficulty: data.difficulty,
          prompt: data.prompt,
          answers: Array.isArray(data.answers) ? (data.answers as string[]) : [],
          min_count: data.min_count,
          is_limited: !!data.is_limited,
        },
      ]);
      setCreating(false);
      toast.success("تمت إضافة السؤال");
    } else {
      const { error } = await supabase.from("questions").update(cleaned).eq("id", draft.id);
      if (error) {
        toast.error("فشل التعديل: " + error.message);
        return;
      }
      invalidateQuestionsCache();
      setRows((prev) =>
        prev.map((r) => (r.id === draft.id ? { ...r, ...cleaned } : r)),
      );
      setEditing(null);
      toast.success("تم حفظ التعديل");
    }
  };

  const handleRenameCategory = async () => {
    if (!renamingCat || !renameValue.trim() || renameValue.trim() === renamingCat) {
      setRenamingCat(null);
      return;
    }
    const newName = renameValue.trim();
    const ids = rows.filter((r) => r.category === renamingCat).map((r) => r.id);
    const { error } = await supabase
      .from("questions")
      .update({ category: newName })
      .in("id", ids);
    if (error) {
      toast.error("فشل إعادة التسمية: " + error.message);
      return;
    }
    invalidateQuestionsCache();
    setRows((prev) =>
      prev.map((r) => (r.category === renamingCat ? { ...r, category: newName } : r)),
    );
    if (activeCategory === renamingCat) setActiveCategory(newName);
    setRenamingCat(null);
    toast.success(`تمت إعادة التسمية إلى "${newName}"`);
  };

  const handleDeleteCategory = async () => {
    if (!deletingCat) return;
    const ids = rows.filter((r) => r.category === deletingCat).map((r) => r.id);
    if (ids.length === 0) {
      setDeletingCat(null);
      return;
    }
    const { error } = await supabase.from("questions").delete().in("id", ids);
    if (error) {
      toast.error("فشل حذف الفئة: " + error.message);
      return;
    }
    invalidateQuestionsCache();
    setRows((prev) => prev.filter((r) => r.category !== deletingCat));
    toast.success(`تم حذف الفئة "${deletingCat}" مع ${ids.length} سؤال`);
    setDeletingCat(null);
  };

  return (
    <div className="min-h-screen px-4 py-6 md:px-8">
      <header className="mx-auto mb-6 flex max-w-7xl items-center justify-between animate-fade-in">
        <div className="flex items-center gap-3">
          <Shield className="h-8 w-8 text-gold" />
          <div>
            <h1 className="text-2xl font-black text-gold-gradient md:text-3xl">لوحة الإدارة</h1>
            <p className="text-xs text-muted-foreground">
              {totalQuestions} سؤال · {categories.length} فئة · {totalLow} سؤال أقل من 15 إجابة
            </p>
          </div>
        </div>
        <Link to="/">
          <Button variant="ghost" size="sm" className="gap-2 hover-scale">
            <ArrowRight className="h-4 w-4" /> العودة للعبة
          </Button>
        </Link>
      </header>

      {/* Stats cards */}
      <section className="mx-auto mb-6 grid max-w-7xl gap-3 sm:grid-cols-2 lg:grid-cols-4 animate-fade-in">
        <StatCard label="المستخدمون المسجلون" value={userCount} icon={<UsersIcon className="h-5 w-5" />} />
        <StatCard label="الألعاب المُلعَبة" value={gameCount} icon={<Gamepad2 className="h-5 w-5" />} />
        <StatCard label="إجمالي الأسئلة" value={totalQuestions} icon={<ListChecks className="h-5 w-5" />} />
        <StatCard label="أسئلة ناقصة" value={totalLow} icon={<AlertTriangle className="h-5 w-5" />} tone="warn" />
      </section>

      {/* Main view tabs */}
      <nav className="mx-auto mb-4 flex max-w-7xl flex-wrap gap-2 animate-fade-in">
        <Button
          onClick={() => { setView("categories"); setActiveCategory(null); setBulkSelected(new Set()); }}
          variant={view === "categories" ? "default" : "outline"}
          size="sm"
          className={`gap-2 ${view === "categories" ? "bg-gold-gradient text-primary-foreground font-bold" : ""}`}
        >
          <FolderOpen className="h-4 w-4" /> الفئات والأسئلة
        </Button>
        <Button
          onClick={() => { setView("lightning"); setActiveCategory(null); setBulkSelected(new Set()); setSearch(""); }}
          variant={view === "lightning" ? "default" : "outline"}
          size="sm"
          className={`gap-2 ${view === "lightning" ? "bg-gold-gradient text-primary-foreground font-bold" : ""}`}
        >
          <Bolt className="h-4 w-4" /> التحدي السريع
        </Button>
      </nav>

      <main className="mx-auto max-w-7xl">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-pulse text-gold">جارٍ تحميل البيانات...</div>
          </div>
        ) : view === "lightning" ? (
          <LightningView
            rows={rows}
            search={search}
            onSearch={setSearch}
            onEdit={setEditing}
            onDelete={setDeleting}
            onAdd={() => setCreating(true)}
          />
        ) : view === "categories" ? (
          <CategoriesView
            categories={categories}
            onOpen={openCategory}
            onRename={(c) => {
              setRenamingCat(c);
              setRenameValue(c);
            }}
            onDelete={(c) => setDeletingCat(c)}
            onAdd={() => setCreating(true)}
          />
        ) : (
          <QuestionsView
            category={activeCategory!}
            questions={categoryQuestions}
            search={search}
            onSearch={setSearch}
            onBack={goBack}
            onAdd={() => setCreating(true)}
            onEdit={setEditing}
            onDelete={setDeleting}
            bulkSelected={bulkSelected}
            onToggleBulk={(id) => {
              setBulkSelected((prev) => {
                const next = new Set(prev);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              });
            }}
            onClearBulk={() => setBulkSelected(new Set())}
            onBulkDelete={() => setBulkConfirm(true)}
            onSelectAll={() => setBulkSelected(new Set(categoryQuestions.map((q) => q.id)))}
          />
        )}
      </main>

      {/* Edit dialog */}
      {editing && (
        <QuestionEditor
          initial={editing}
          allCategories={categories.map((c) => c.name)}
          onClose={() => setEditing(null)}
          onSave={(d) => handleSave(d, false)}
        />
      )}

      {/* Create dialog */}
      {creating && (
        <QuestionEditor
          initial={{
            id: "",
            category: activeCategory ?? categories[0]?.name ?? "",
            difficulty: 200,
            prompt: "",
            answers: [],
            min_count: 3,
            is_limited: false,
          }}
          allCategories={categories.map((c) => c.name)}
          isNew
          onClose={() => setCreating(false)}
          onSave={(d) => handleSave(d, true)}
        />
      )}

      {/* Delete single */}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent className="border-destructive/40 bg-card text-right">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive text-xl flex items-center gap-2 justify-end">
              حذف السؤال
              <Trash2 className="h-5 w-5" />
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              هل أنت متأكد من حذف هذا السؤال؟ لا يمكن التراجع عن هذا الإجراء.
              {deleting && (
                <span className="mt-3 block rounded-md bg-destructive/10 p-3 text-foreground">
                  {deleting.prompt}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2 sm:flex-row-reverse sm:space-x-0">
            <AlertDialogAction
              onClick={() => deleting && handleDelete(deleting)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              نعم، احذف
            </AlertDialogAction>
            <AlertDialogCancel className="mt-0">تراجع</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk delete confirm */}
      <AlertDialog open={bulkConfirm} onOpenChange={setBulkConfirm}>
        <AlertDialogContent className="border-destructive/40 bg-card text-right">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive text-xl flex items-center gap-2 justify-end">
              حذف جماعي
              <Trash2 className="h-5 w-5" />
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              سيتم حذف <span className="font-bold text-destructive">{bulkSelected.size}</span> سؤال
              نهائيًا. لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2 sm:flex-row-reverse sm:space-x-0">
            <AlertDialogAction
              onClick={handleBulkDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              نعم، احذف الكل
            </AlertDialogAction>
            <AlertDialogCancel className="mt-0">تراجع</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rename category */}
      <Dialog open={!!renamingCat} onOpenChange={(o) => !o && setRenamingCat(null)}>
        <DialogContent className="border-gold/30 bg-card text-right">
          <DialogHeader>
            <DialogTitle className="text-gold-gradient text-xl flex items-center gap-2 justify-end">
              إعادة تسمية الفئة
              <Edit3 className="h-5 w-5 text-gold" />
            </DialogTitle>
            <DialogDescription>
              سيتم تحديث جميع الأسئلة المنتمية لهذه الفئة لاستخدام الاسم الجديد.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>الاسم الجديد</Label>
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="bg-background text-right"
              dir="rtl"
            />
          </div>
          <DialogFooter className="flex-row-reverse gap-2 sm:flex-row-reverse sm:space-x-0">
            <Button onClick={handleRenameCategory} className="bg-gold-gradient text-primary-foreground">
              حفظ
            </Button>
            <Button variant="outline" onClick={() => setRenamingCat(null)}>
              إلغاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete category */}
      <AlertDialog open={!!deletingCat} onOpenChange={(o) => !o && setDeletingCat(null)}>
        <AlertDialogContent className="border-destructive/40 bg-card text-right">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive text-xl flex items-center gap-2 justify-end">
              حذف الفئة بالكامل
              <Trash2 className="h-5 w-5" />
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              سيتم حذف الفئة <span className="font-bold text-foreground">"{deletingCat}"</span> مع
              جميع أسئلتها (
              {deletingCat ? rows.filter((r) => r.category === deletingCat).length : 0} سؤال).
              <span className="mt-2 block font-semibold text-destructive">
                ⚠️ لا يمكن التراجع عن هذا الإجراء.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2 sm:flex-row-reverse sm:space-x-0">
            <AlertDialogAction
              onClick={handleDeleteCategory}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              نعم، احذف الفئة
            </AlertDialogAction>
            <AlertDialogCancel className="mt-0">تراجع</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CategoriesView({
  categories,
  onOpen,
  onRename,
  onDelete,
  onAdd,
}: {
  categories: { name: string; count: number; lowAnswers: number }[];
  onOpen: (c: string) => void;
  onRename: (c: string) => void;
  onDelete: (c: string) => void;
  onAdd: () => void;
}) {
  return (
    <div className="animate-fade-in">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold text-foreground">الفئات</h2>
        <Button onClick={onAdd} className="gap-2 bg-gold-gradient text-primary-foreground hover-scale">
          <Plus className="h-4 w-4" /> سؤال جديد
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <Card
            key={c.name}
            className="group relative overflow-hidden border-border bg-card p-4 shadow transition-all hover:border-gold/50 hover:shadow-gold cursor-pointer"
            onClick={() => onOpen(c.name)}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-gold/10 p-2 text-gold">
                  <CategoryIcon name={c.name} size={22} />
                </div>
                <div>
                  <div className="font-bold text-foreground">{c.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {c.count} سؤال
                    {c.lowAnswers > 0 && (
                      <span className="mr-2 text-amber-500">· {c.lowAnswers} ناقص</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRename(c.name);
                  }}
                  title="إعادة تسمية"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:bg-destructive/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(c.name);
                  }}
                  title="حذف الفئة"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function QuestionsView({
  category,
  questions,
  search,
  onSearch,
  onBack,
  onAdd,
  onEdit,
  onDelete,
  bulkSelected,
  onToggleBulk,
  onClearBulk,
  onBulkDelete,
  onSelectAll,
}: {
  category: string;
  questions: QRow[];
  search: string;
  onSearch: (v: string) => void;
  onBack: () => void;
  onAdd: () => void;
  onEdit: (q: QRow) => void;
  onDelete: (q: QRow) => void;
  bulkSelected: Set<string>;
  onToggleBulk: (id: string) => void;
  onClearBulk: () => void;
  onBulkDelete: () => void;
  onSelectAll: () => void;
}) {
  return (
    <div className="animate-fade-in">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-2">
          <ChevronLeft className="h-4 w-4" /> الفئات
        </Button>
        <div className="flex items-center gap-2">
          <CategoryIcon name={category} size={22} />
          <h2 className="text-xl font-bold text-gold">{category}</h2>
          <span className="text-sm text-muted-foreground">({questions.length})</span>
        </div>
        <div className="ms-auto flex flex-1 items-center gap-2 sm:flex-initial">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="بحث في السؤال أو الإجابات..."
              className="bg-background pr-9 text-right"
              dir="rtl"
            />
          </div>
          <Button onClick={onAdd} className="gap-2 bg-gold-gradient text-primary-foreground">
            <Plus className="h-4 w-4" /> إضافة
          </Button>
        </div>
      </div>

      {bulkSelected.size > 0 && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-gold/30 bg-gold/10 p-3 animate-fade-in">
          <div className="text-sm font-semibold text-gold">
            تم اختيار {bulkSelected.size} سؤال
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={onClearBulk}>
              إلغاء التحديد
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={onBulkDelete}
              className="gap-2"
            >
              <Trash2 className="h-4 w-4" /> حذف الكل
            </Button>
          </div>
        </div>
      )}

      {questions.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground">
          <ListChecks className="mx-auto mb-3 h-10 w-10 opacity-50" />
          لا توجد أسئلة مطابقة
        </Card>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2 px-2 text-xs text-muted-foreground">
            <button
              onClick={onSelectAll}
              className="rounded border border-border px-2 py-0.5 hover:border-gold hover:text-gold"
            >
              تحديد الكل
            </button>
          </div>
          {questions.map((q) => {
            const selected = bulkSelected.has(q.id);
            const low = q.answers.length < 15;
            return (
              <Card
                key={q.id}
                className={`group flex items-start gap-3 p-4 transition-colors ${
                  selected ? "border-gold bg-gold/5" : "border-border"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => onToggleBulk(q.id)}
                  className="mt-1 h-4 w-4 cursor-pointer accent-gold"
                />
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded bg-gold/15 px-2 py-0.5 text-xs font-bold text-gold">
                      {q.difficulty}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-bold ${
                        low
                          ? "bg-amber-500/15 text-amber-500"
                          : "bg-emerald-500/15 text-emerald-500"
                      }`}
                    >
                      {q.answers.length} إجابة
                    </span>
                    {q.is_limited && (
                      <span className="rounded bg-blue-500/15 px-2 py-0.5 text-xs font-bold text-blue-400">
                        محدود ({q.min_count})
                      </span>
                    )}
                  </div>
                  <div className="text-right text-sm font-medium leading-relaxed text-foreground" dir="rtl">
                    {q.prompt}
                  </div>
                  {q.answers.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5" dir="rtl">
                      {q.answers.slice(0, 8).map((a, i) => (
                        <span
                          key={i}
                          className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground"
                        >
                          {a}
                        </span>
                      ))}
                      {q.answers.length > 8 && (
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                          +{q.answers.length - 8}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onEdit(q)}
                    title="تعديل"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:bg-destructive/10"
                    onClick={() => onDelete(q)}
                    title="حذف"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function QuestionEditor({
  initial,
  allCategories,
  isNew = false,
  onClose,
  onSave,
}: {
  initial: QRow;
  allCategories: string[];
  isNew?: boolean;
  onClose: () => void;
  onSave: (q: QRow) => void;
}) {
  const [draft, setDraft] = useState<QRow>(initial);
  const [newAnswer, setNewAnswer] = useState("");
  const [customCategory, setCustomCategory] = useState(
    isNew && allCategories.includes(initial.category) ? false : isNew ? false : false,
  );

  const addAnswer = () => {
    const v = newAnswer.trim();
    if (!v) return;
    if (draft.answers.some((a) => a.trim().toLowerCase() === v.toLowerCase())) {
      toast.warning("الإجابة موجودة مسبقًا");
      setNewAnswer("");
      return;
    }
    setDraft({ ...draft, answers: [...draft.answers, v] });
    setNewAnswer("");
  };

  const removeAnswer = (i: number) => {
    setDraft({ ...draft, answers: draft.answers.filter((_, idx) => idx !== i) });
  };

  const onAnswerKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addAnswer();
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-gold/30 bg-card text-right">
        <DialogHeader>
          <DialogTitle className="text-gold-gradient text-xl flex items-center gap-2 justify-end">
            {isNew ? "إضافة سؤال جديد" : "تعديل السؤال"}
            {isNew ? <Plus className="h-5 w-5 text-gold" /> : <Pencil className="h-5 w-5 text-gold" />}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>الفئة</Label>
            {!customCategory ? (
              <div className="mt-1 flex gap-2">
                <Select
                  value={draft.category}
                  onValueChange={(v) => setDraft({ ...draft, category: v })}
                >
                  <SelectTrigger className="bg-background text-right" dir="rtl">
                    <SelectValue placeholder="اختر فئة" />
                  </SelectTrigger>
                  <SelectContent>
                    {allCategories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => setCustomCategory(true)}
                >
                  جديدة
                </Button>
              </div>
            ) : (
              <div className="mt-1 flex gap-2">
                <Input
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  placeholder="اسم فئة جديدة..."
                  className="bg-background text-right"
                  dir="rtl"
                />
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => setCustomCategory(false)}
                >
                  من القائمة
                </Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>الصعوبة (النقاط)</Label>
              <Select
                value={String(draft.difficulty)}
                onValueChange={(v) => setDraft({ ...draft, difficulty: Number(v) })}
              >
                <SelectTrigger className="mt-1 bg-background text-right" dir="rtl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="200">200</SelectItem>
                  <SelectItem value="400">400</SelectItem>
                  <SelectItem value="600">600</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>الحد الأدنى للإجابات (min_count)</Label>
              <Input
                type="number"
                min={1}
                value={draft.min_count}
                onChange={(e) => setDraft({ ...draft, min_count: Number(e.target.value) || 1 })}
                className="mt-1 bg-background text-right"
                dir="rtl"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Label htmlFor="is_limited" className="cursor-pointer">
              سؤال محدود (يستخدم min_count كحد أقصى للإجابات)
            </Label>
            <input
              id="is_limited"
              type="checkbox"
              checked={draft.is_limited}
              onChange={(e) => setDraft({ ...draft, is_limited: e.target.checked })}
              className="h-4 w-4 cursor-pointer accent-gold"
            />
          </div>

          <div>
            <Label>نص السؤال</Label>
            <Textarea
              value={draft.prompt}
              onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
              className="mt-1 min-h-[80px] bg-background text-right"
              dir="rtl"
              placeholder="اكتب نص السؤال هنا..."
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {draft.answers.length} إجابة
                {draft.answers.length < 15 && (
                  <span className="mr-1 text-amber-500">(يوصى بـ 15 على الأقل)</span>
                )}
              </span>
              <Label>الإجابات</Label>
            </div>
            <div className="flex gap-2">
              <Input
                value={newAnswer}
                onChange={(e) => setNewAnswer(e.target.value)}
                onKeyDown={onAnswerKeyDown}
                placeholder="اكتب إجابة واضغط Enter..."
                className="bg-background text-right"
                dir="rtl"
              />
              <Button type="button" onClick={addAnswer} className="gap-1">
                <Plus className="h-4 w-4" /> إضافة
              </Button>
            </div>
            {draft.answers.length > 0 && (
              <div
                className="mt-3 flex max-h-48 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-border bg-background/50 p-2"
                dir="rtl"
              >
                {draft.answers.map((a, i) => (
                  <span
                    key={i}
                    className="group flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-xs text-foreground"
                  >
                    {a}
                    <button
                      type="button"
                      onClick={() => removeAnswer(i)}
                      className="rounded-full p-0.5 text-muted-foreground hover:bg-destructive/20 hover:text-destructive"
                      title="حذف"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="flex-row-reverse gap-2 sm:flex-row-reverse sm:space-x-0">
          <Button
            onClick={() => onSave(draft)}
            className="gap-2 bg-gold-gradient text-primary-foreground"
          >
            <Save className="h-4 w-4" /> {isNew ? "إضافة" : "حفظ"}
          </Button>
          <Button variant="outline" onClick={onClose}>
            إلغاء
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// =============== LIGHTNING VIEW ===============
const LIGHTNING_MIN_ANSWERS = 30;
const LIGHTNING_TARGET_PER_CAT = 15;

function LightningView({
  rows,
  search,
  onSearch,
  onEdit,
  onDelete,
  onAdd,
}: {
  rows: QRow[];
  search: string;
  onSearch: (v: string) => void;
  onEdit: (q: QRow) => void;
  onDelete: (q: QRow) => void;
  onAdd: () => void;
}) {
  const [openCat, setOpenCat] = useState<string | null>(null);

  const eligible = useMemo(
    () => rows.filter((r) => r.answers.length >= LIGHTNING_MIN_ANSWERS),
    [rows],
  );

  const byCategory = useMemo(() => {
    const map = new Map<string, QRow[]>();
    for (const r of eligible) {
      const arr = map.get(r.category) ?? [];
      arr.push(r);
      map.set(r.category, arr);
    }
    return Array.from(map.entries())
      .map(([name, qs]) => ({ name, qs }))
      .sort((a, b) => b.qs.length - a.qs.length);
  }, [eligible]);

  const totalEligible = eligible.length;
  const readyCats = byCategory.filter((c) => c.qs.length >= LIGHTNING_TARGET_PER_CAT).length;

  const filteredQs = useMemo(() => {
    if (!openCat) return [];
    const list = eligible.filter((r) => r.category === openCat);
    const needle = search.trim().toLowerCase();
    if (!needle) return list.sort((a, b) => b.answers.length - a.answers.length);
    return list
      .filter((r) => r.prompt.toLowerCase().includes(needle))
      .sort((a, b) => b.answers.length - a.answers.length);
  }, [openCat, eligible, search]);

  if (openCat) {
    return (
      <Card className="bg-card p-4 shadow-gold animate-fade-in">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Button onClick={() => { setOpenCat(null); onSearch(""); }} variant="ghost" size="sm" className="gap-2">
            <ChevronLeft className="h-4 w-4" /> رجوع لكل الفئات
          </Button>
          <div className="flex items-center gap-2">
            <CategoryIcon name={openCat} size={20} />
            <h2 className="text-lg font-bold text-gold">{openCat}</h2>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
              {filteredQs.length} سؤال
            </span>
          </div>
          <Button onClick={onAdd} size="sm" className="gap-2 bg-gold-gradient text-primary-foreground font-bold hover-scale">
            <Plus className="h-4 w-4" /> إضافة سؤال
          </Button>
        </div>

        <div className="relative mb-3">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="ابحث في أسئلة هذه الفئة..."
            className="bg-background pr-9 text-right"
            dir="rtl"
          />
        </div>

        <div className="space-y-2">
          {filteredQs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-muted-foreground">
              لا توجد أسئلة مطابقة.
            </div>
          ) : (
            filteredQs.map((q) => (
              <div
                key={q.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-background/40 p-3 transition-all hover:border-gold/50"
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-gold-gradient px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
                      {q.answers.length} إجابة
                    </span>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
                      صعوبة {q.difficulty}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-foreground">{q.prompt}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button onClick={() => onEdit(q)} variant="outline" size="sm" className="gap-1 hover-scale">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    onClick={() => onDelete(q)}
                    variant="outline"
                    size="sm"
                    className="gap-1 border-destructive/40 text-destructive hover:bg-destructive/10 hover-scale"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <Card className="border-gold/30 bg-card p-4 shadow-gold">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Bolt className="h-6 w-6 text-gold" />
            <div className="text-right">
              <h2 className="text-lg font-black text-gold">أسئلة التحدي السريع</h2>
              <p className="text-xs text-muted-foreground">
                الأسئلة المؤهلة (30+ إجابة) — {totalEligible} سؤال · {readyCats}/{byCategory.length} فئة جاهزة (15+ سؤال)
              </p>
            </div>
          </div>
          <Button onClick={onAdd} size="sm" className="gap-2 bg-gold-gradient text-primary-foreground font-bold hover-scale">
            <Plus className="h-4 w-4" /> إضافة سؤال
          </Button>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {byCategory.map((c) => {
          const ready = c.qs.length >= LIGHTNING_TARGET_PER_CAT;
          return (
            <button
              key={c.name}
              onClick={() => setOpenCat(c.name)}
              className={`flex items-center justify-between gap-3 rounded-xl border-2 p-4 text-right transition-all hover-scale ${
                ready
                  ? "border-gold/60 bg-background/40 hover:shadow-gold"
                  : "border-destructive/30 bg-background/30 hover:border-destructive/60"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <CategoryIcon name={c.name} size={24} />
                <div className="min-w-0">
                  <div className="truncate font-bold text-foreground">{c.name}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {ready ? "✓ جاهزة للتحدي" : `ينقص ${LIGHTNING_TARGET_PER_CAT - c.qs.length}`}
                  </div>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-sm font-black ${
                  ready
                    ? "bg-gold-gradient text-primary-foreground"
                    : "bg-destructive/20 text-destructive"
                }`}
              >
                {c.qs.length}
              </span>
            </button>
          );
        })}
        {byCategory.length === 0 && (
          <div className="col-span-full rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
            لا توجد أسئلة بـ 30 إجابة أو أكثر بعد.
          </div>
        )}
      </div>
    </div>
  );
}
