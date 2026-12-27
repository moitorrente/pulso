import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookMarked,
  Check,
  Edit3,
  FilePlus2,
  Minus,
  Plus,
  Search,
  Sparkles,
  Star,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { BookModal } from '../components/BookModal';
import { NoteModal } from '../components/NoteModal';
import { VisionModal } from '../components/VisionModal';
import { db } from '../db/database';
import type { Book, Goal, GoalAction, Note, VisionItem, VisionTint } from '../types';
import { createId, formatShortDateEs, getMonthKey, getTodayKey } from '../utils/dates';
import { calcGoalProgress } from '../utils/metrics';

interface GoalModalProps {
  initialGoal?: Goal;
  onClose: () => void;
}

function GoalModal({ initialGoal, onClose }: GoalModalProps) {
  const [title, setTitle] = useState(initialGoal?.title ?? '');
  const [timeframe, setTimeframe] = useState<Goal['timeframe']>(
    initialGoal?.timeframe ?? 'monthly'
  );
  const [monthKey, setMonthKey] = useState(
    initialGoal?.monthKey ?? getMonthKey(getTodayKey())
  );
  const [status, setStatus] = useState<Goal['status']>(initialGoal?.status ?? 'active');
  const [mode, setMode] = useState<Goal['mode']>(initialGoal?.mode ?? 'actions');
  const [actions, setActions] = useState<GoalAction[]>(initialGoal?.actions ?? []);
  const [newActionText, setNewActionText] = useState('');
  const [currentValue, setCurrentValue] = useState(String(initialGoal?.currentValue ?? 0));
  const [targetValue, setTargetValue] = useState(String(initialGoal?.targetValue ?? 10));
  const [unit, setUnit] = useState(initialGoal?.unit ?? 'sesiones');

  const addAction = () => {
    const text = newActionText.trim();
    if (!text) return;
    setActions((prev) => [...prev, { id: createId(), text, done: false }]);
    setNewActionText('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const goal: Goal = {
      id: initialGoal?.id ?? createId(),
      title: title.trim(),
      timeframe,
      monthKey: timeframe === 'monthly' ? monthKey : undefined,
      status,
      mode,
      actions: mode === 'actions' ? actions : undefined,
      currentValue: mode === 'numeric' ? Math.max(0, Number(currentValue) || 0) : undefined,
      targetValue: mode === 'numeric' ? Math.max(1, Number(targetValue) || 1) : undefined,
      unit: mode === 'numeric' ? unit.trim() || 'unidades' : undefined,
      createdAt: initialGoal?.createdAt ?? new Date().toISOString(),
    };

    await db.goals.put(goal);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialGoal ? 'Editar meta' : 'Nueva meta'}
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 shadow-xl sm:rounded-2xl dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink dark:text-stone-100">
            {initialGoal ? 'Editar meta' : 'Nueva meta'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-muted dark:text-stone-400 dark:hover:bg-charcoal-muted"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Título de la meta
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Completar 12 sesiones de entrenamiento"
              autoFocus
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                Horizonte
              </label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as Goal['timeframe'])}
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              >
                <option value="monthly">Mensual</option>
                <option value="quarterly">Trimestral</option>
                <option value="annual">Anual</option>
              </select>
            </div>

            {timeframe === 'monthly' ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                  Mes
                </label>
                <input
                  type="month"
                  value={monthKey}
                  onChange={(e) => setMonthKey(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                  Estado
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Goal['status'])}
                  className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
                >
                  <option value="active">Activa</option>
                  <option value="completed">Completada</option>
                  <option value="paused">Pausada</option>
                </select>
              </div>
            )}
          </div>

          {timeframe === 'monthly' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                Estado
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as Goal['status'])}
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              >
                <option value="active">Activa</option>
                <option value="completed">Completada</option>
                <option value="paused">Pausada</option>
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Tipo de medición
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('actions')}
                className={`min-h-[44px] rounded-xl border text-sm font-medium ${
                  mode === 'actions'
                    ? 'border-sage-600 bg-sage-50 text-sage-800 dark:border-sage-500 dark:bg-sage-900/40 dark:text-sage-200'
                    : 'border-line bg-paper text-ink-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-400'
                }`}
              >
                Por acciones
              </button>
              <button
                type="button"
                onClick={() => setMode('numeric')}
                className={`min-h-[44px] rounded-xl border text-sm font-medium ${
                  mode === 'numeric'
                    ? 'border-sage-600 bg-sage-50 text-sage-800 dark:border-sage-500 dark:bg-sage-900/40 dark:text-sage-200'
                    : 'border-line bg-paper text-ink-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-400'
                }`}
              >
                Numérica
              </button>
            </div>
          </div>

          {mode === 'actions' ? (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-ink-muted dark:text-stone-400">
                Acciones / Hitos
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newActionText}
                  onChange={(e) => setNewActionText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addAction();
                    }
                  }}
                  placeholder="Añadir paso..."
                  className="min-h-[44px] flex-1 rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
                />
                <button
                  type="button"
                  onClick={addAction}
                  className="min-h-[44px] rounded-xl bg-surface-muted px-3.5 text-sm font-medium text-ink hover:bg-line dark:bg-charcoal-muted dark:text-stone-200"
                >
                  Añadir
                </button>
              </div>

              {actions.length > 0 && (
                <ul className="space-y-1.5">
                  {actions.map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center justify-between rounded-xl border border-line/70 bg-paper/70 px-3 py-2 text-sm dark:border-charcoal-line/70 dark:bg-charcoal/70"
                    >
                      <span className="truncate">{a.text}</span>
                      <button
                        type="button"
                        onClick={() => setActions((prev) => prev.filter((item) => item.id !== a.id))}
                        className="text-ink-muted hover:text-red-600"
                        aria-label="Eliminar acción"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                  Actual
                </label>
                <input
                  type="number"
                  min={0}
                  value={currentValue}
                  onChange={(e) => setCurrentValue(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                  Objetivo
                </label>
                <input
                  type="number"
                  min={1}
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                  Unidad
                </label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="sesiones, €..."
                  className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-ink-muted hover:bg-surface-muted dark:text-stone-400 dark:hover:bg-charcoal-muted"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-sage-600 px-5 text-sm font-medium text-white hover:bg-sage-700 dark:bg-sage-500"
            >
              Guardar meta
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const TIMEFRAME_LABEL: Record<Goal['timeframe'], string> = {
  monthly: 'Mensual',
  quarterly: 'Trimestral',
  annual: 'Anual',
};

const VISION_TINT_CARD: Record<VisionTint, string> = {
  sage: 'bg-sage-50/90 border-sage-200/80 dark:bg-sage-950/50 dark:border-sage-800/70',
  sand: 'bg-stone-100/80 border-stone-200/90 dark:bg-stone-900/60 dark:border-stone-700/70',
  amber: 'bg-amber-50/80 border-amber-200/80 dark:bg-amber-950/35 dark:border-amber-800/50',
  terracotta: 'bg-orange-50/80 border-orange-200/80 dark:bg-orange-950/35 dark:border-orange-900/60',
  slate: 'bg-slate-100/80 border-slate-200/80 dark:bg-slate-900/60 dark:border-slate-700/70',
};

interface LibraryViewProps {
  section: 'goals' | 'notes' | 'books' | 'vision';
}

const SECTION_META: Record<
  LibraryViewProps['section'],
  { kicker: string; title: string }
> = {
  goals: { kicker: 'Objetivos y proyectos', title: 'Metas' },
  notes: { kicker: 'Ideas y reflexiones', title: 'Notas' },
  books: { kicker: 'Lecturas y valoraciones', title: 'Libros' },
  vision: { kicker: 'Tablero de inspiración', title: 'Vision Board' },
};

export function LibraryView({ section }: LibraryViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | Goal['status']>('all');
  const [editingGoal, setEditingGoal] = useState<Goal | undefined>(undefined);
  const [goalModalOpen, setGoalModalOpen] = useState(false);

  const [noteQuery, setNoteQuery] = useState('');
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState<Note | undefined>(undefined);
  const [noteModalOpen, setNoteModalOpen] = useState(false);

  const [bookQuery, setBookQuery] = useState('');
  const [bookStatusFilter, setBookStatusFilter] = useState<'all' | Book['status']>('all');
  const [editingBook, setEditingBook] = useState<Book | undefined>(undefined);
  const [bookModalOpen, setBookModalOpen] = useState(false);

  const [visionCategory, setVisionCategory] = useState<string | null>(null);
  const [editingVision, setEditingVision] = useState<VisionItem | undefined>(undefined);
  const [visionModalOpen, setVisionModalOpen] = useState(false);

  const goals = useLiveQuery(() => db.goals.toArray(), [], []);
  const notes = useLiveQuery(() => db.notes.toArray(), [], []);
  const books = useLiveQuery(() => db.books.orderBy('createdAt').reverse().toArray(), [], []);
  const visionItems = useLiveQuery(
    () => db.visionItems.orderBy('createdAt').reverse().toArray(),
    [],
    []
  );

  const goalById = new Map(goals.map((g) => [g.id, g]));

  const filteredGoals = goals.filter((g) =>
    statusFilter === 'all' ? true : g.status === statusFilter
  );

  const allTags = Array.from(new Set(notes.flatMap((n) => n.tags))).sort();

  const filteredNotes = notes
    .filter((n) => {
      if (onlyFeatured && !n.featured) return false;
      if (selectedTag && !n.tags.includes(selectedTag)) return false;
      if (noteQuery.trim()) {
        const q = noteQuery.toLowerCase();
        const hit =
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const toggleGoalAction = async (goal: Goal, actionId: string) => {
    const updatedActions = (goal.actions ?? []).map((a) =>
      a.id === actionId ? { ...a, done: !a.done } : a
    );
    const allDone = updatedActions.length > 0 && updatedActions.every((a) => a.done);
    await db.goals.put({
      ...goal,
      actions: updatedActions,
      status: allDone ? 'completed' : goal.status === 'completed' ? 'active' : goal.status,
    });
  };

  const stepGoalValue = async (goal: Goal, delta: number) => {
    const nextVal = Math.max(0, (goal.currentValue ?? 0) + delta);
    const target = goal.targetValue ?? 1;
    await db.goals.put({
      ...goal,
      currentValue: nextVal,
      status: nextVal >= target ? 'completed' : goal.status === 'completed' ? 'active' : goal.status,
    });
  };

  const toggleGoalComplete = async (goal: Goal) => {
    await db.goals.put({
      ...goal,
      status: goal.status === 'completed' ? 'active' : 'completed',
    });
  };

  const deleteGoal = async (id: string) => {
    await db.goals.delete(id);
  };

  const toggleNoteFeatured = async (note: Note) => {
    await db.notes.put({ ...note, featured: !note.featured });
  };

  const deleteNote = async (id: string) => {
    await db.notes.delete(id);
  };

  const rateBook = async (book: Book, star: 1 | 2 | 3 | 4 | 5) => {
    await db.books.put({
      ...book,
      rating: book.rating === star ? undefined : star,
    });
  };

  const stepBookPages = async (book: Book, delta: number) => {
    const total = book.totalPages ?? 0;
    if (total <= 0) return;
    const nextPage = Math.min(total, Math.max(0, (book.currentPage ?? 0) + delta));
    const reachedEnd = nextPage >= total;
    await db.books.put({
      ...book,
      currentPage: nextPage,
      status: reachedEnd ? 'completed' : book.status === 'wishlist' && nextPage > 0 ? 'reading' : book.status,
      finishedAt: reachedEnd ? book.finishedAt ?? getTodayKey() : book.finishedAt,
    });
  };

  const deleteBook = async (id: string) => {
    await db.books.delete(id);
  };

  const toggleVisionAchieved = async (item: VisionItem) => {
    await db.visionItems.put({ ...item, achieved: !item.achieved });
  };

  const deleteVisionItem = async (id: string) => {
    await db.visionItems.delete(id);
  };

  const visionCategories = Array.from(new Set(visionItems.map((v) => v.category))).sort();
  const filteredVision = visionItems.filter((v) =>
    visionCategory ? v.category === visionCategory : true
  );

  const filteredBooks = books.filter((b) => {
    if (bookStatusFilter !== 'all' && b.status !== bookStatusFilter) return false;
    if (bookQuery.trim()) {
      const q = bookQuery.toLowerCase();
      const hit =
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.notes ?? '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const completedBooksCount = books.filter((b) => b.status === 'completed').length;
  const readingBooksCount = books.filter((b) => b.status === 'reading').length;
  const ratedValues = books
    .map((b) => b.rating)
    .filter((r): r is 1 | 2 | 3 | 4 | 5 => typeof r === 'number');
  const avgBookRating =
    ratedValues.length > 0
      ? (ratedValues.reduce((acc, r) => acc + r, 0) / ratedValues.length).toFixed(1)
      : null;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-medium tracking-wide text-sage-700 uppercase dark:text-sage-400">
          {SECTION_META[section].kicker}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-ink dark:text-stone-100">
          {SECTION_META[section].title}
        </h1>
      </div>

      {/* GOALS SECTION */}
      {section === 'goals' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', 'Todas'],
                  ['active', 'Activas'],
                  ['completed', 'Completadas'],
                  ['paused', 'Pausadas'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`min-h-[38px] rounded-full border px-3.5 text-xs font-medium transition-colors ${
                    statusFilter === key
                      ? 'border-sage-600 bg-sage-100 text-sage-900 dark:border-sage-500 dark:bg-sage-900/50 dark:text-sage-200'
                      : 'border-line bg-surface text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingGoal(undefined);
                setGoalModalOpen(true);
              }}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sage-600 px-4 text-sm font-medium text-white hover:bg-sage-700 dark:bg-sage-500"
            >
              <Plus className="h-4 w-4" />
              Nueva meta
            </button>
          </div>

          {filteredGoals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface/60 p-8 text-center dark:border-charcoal-line dark:bg-charcoal-card/50">
              <Target className="mx-auto h-8 w-8 text-ink-muted/60" />
              <p className="mt-2 text-sm text-ink-muted dark:text-stone-400">
                No hay metas en esta vista todavía.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredGoals.map((goal) => {
                const pct = calcGoalProgress(goal);
                return (
                  <article
                    key={goal.id}
                    className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-ink-muted dark:bg-charcoal-muted dark:text-stone-300">
                            {TIMEFRAME_LABEL[goal.timeframe]}
                            {goal.monthKey ? ` · ${goal.monthKey}` : ''}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              goal.status === 'completed'
                                ? 'bg-sage-100 text-sage-800 dark:bg-sage-900/60 dark:text-sage-200'
                                : goal.status === 'paused'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                  : 'bg-paper text-ink-muted dark:bg-charcoal dark:text-stone-300'
                            }`}
                          >
                            {goal.status === 'completed'
                              ? 'Completada'
                              : goal.status === 'paused'
                                ? 'Pausada'
                                : 'Activa'}
                          </span>
                        </div>
                        <h2 className="mt-2 text-base font-semibold text-ink dark:text-stone-100">
                          {goal.title}
                        </h2>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void toggleGoalComplete(goal)}
                          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                            goal.status === 'completed'
                              ? 'border-sage-600 bg-sage-600 text-white'
                              : 'border-line text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:text-stone-400'
                          }`}
                          title="Marcar como completada"
                          aria-label="Completar meta"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGoal(goal);
                            setGoalModalOpen(true);
                          }}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted dark:text-stone-400 dark:hover:bg-charcoal-muted"
                          aria-label="Editar meta"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteGoal(goal.id)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-red-600 dark:text-stone-400 dark:hover:text-red-400"
                          aria-label="Eliminar meta"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-muted dark:bg-charcoal-muted">
                        <div
                          className="h-full rounded-full bg-sage-600 transition-all dark:bg-sage-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-sage-700 dark:text-sage-400">
                        {pct}%
                      </span>
                    </div>

                    {/* Mode-specific controls */}
                    {goal.mode === 'numeric' ? (
                      <div className="mt-3 flex items-center justify-between rounded-xl border border-line/70 bg-paper/70 px-3.5 py-2 dark:border-charcoal-line/70 dark:bg-charcoal/70">
                        <span className="text-sm tabular-nums text-ink dark:text-stone-200">
                          <strong>{goal.currentValue ?? 0}</strong> / {goal.targetValue ?? 0}{' '}
                          {goal.unit}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void stepGoalValue(goal, -1)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-ink hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-200"
                            aria-label="Restar 1"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void stepGoalValue(goal, 1)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg bg-sage-600 text-white hover:bg-sage-700 dark:bg-sage-500"
                            aria-label="Sumar 1"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      goal.actions &&
                      goal.actions.length > 0 && (
                        <ul className="mt-3 space-y-1.5">
                          {goal.actions.map((action) => (
                            <li key={action.id}>
                              <button
                                type="button"
                                onClick={() => void toggleGoalAction(goal, action.id)}
                                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl border border-line/60 bg-paper/60 px-3 py-1.5 text-left text-sm hover:bg-surface-muted dark:border-charcoal-line/60 dark:bg-charcoal/60 dark:hover:bg-charcoal-muted"
                              >
                                <span
                                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                    action.done
                                      ? 'border-sage-600 bg-sage-600 text-white dark:border-sage-500 dark:bg-sage-500'
                                      : 'border-line bg-surface dark:border-charcoal-line dark:bg-charcoal-card'
                                  }`}
                                >
                                  {action.done && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                                </span>
                                <span
                                  className={
                                    action.done
                                      ? 'text-ink-muted line-through dark:text-stone-500'
                                      : 'text-ink dark:text-stone-100'
                                  }
                                >
                                  {action.text}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* NOTES SECTION */}
      {section === 'notes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={noteQuery}
                onChange={(e) => setNoteQuery(e.target.value)}
                placeholder="Buscar notas o etiquetas..."
                className="min-h-[44px] w-full rounded-xl border border-line bg-surface pr-3.5 pl-10 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-100"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyFeatured((v) => !v)}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium ${
                onlyFeatured
                  ? 'border-amber-400/70 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-200'
                  : 'border-line bg-surface text-ink-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-300'
              }`}
            >
              <Star className={`h-4 w-4 ${onlyFeatured ? 'fill-amber-400 text-amber-500' : ''}`} />
              Destacadas
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingNote(undefined);
                setNoteModalOpen(true);
              }}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sage-600 px-4 text-sm font-medium text-white hover:bg-sage-700 dark:bg-sage-500"
            >
              <FilePlus2 className="h-4 w-4" />
              Nueva nota
            </button>
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className={`min-h-[34px] rounded-full border px-3 text-xs font-medium ${
                  selectedTag === null
                    ? 'border-sage-600 bg-sage-100 text-sage-900 dark:border-sage-500 dark:bg-sage-900/50 dark:text-sage-200'
                    : 'border-line bg-surface text-ink-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-400'
                }`}
              >
                Todas las etiquetas
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag((prev) => (prev === tag ? null : tag))}
                  className={`min-h-[34px] rounded-full border px-3 text-xs font-medium ${
                    selectedTag === tag
                      ? 'border-sage-600 bg-sage-100 text-sage-900 dark:border-sage-500 dark:bg-sage-900/50 dark:text-sage-200'
                      : 'border-line bg-surface text-ink-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-400'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}

          {filteredNotes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface/60 p-8 text-center dark:border-charcoal-line dark:bg-charcoal-card/50">
              <p className="text-sm text-ink-muted dark:text-stone-400">
                No se encontraron notas con estos filtros.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filteredNotes.map((note) => {
                const linkedGoal = note.goalId ? goalById.get(note.goalId) : undefined;
                return (
                  <article
                    key={note.id}
                    className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs text-ink-muted dark:text-stone-400">
                            {formatShortDateEs(note.date)}
                          </span>
                          <h3 className="mt-0.5 text-base font-semibold text-ink dark:text-stone-100">
                            {note.title}
                          </h3>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => void toggleNoteFeatured(note)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted dark:hover:bg-charcoal-muted"
                            aria-label="Destacar nota"
                          >
                            <Star
                              className={`h-4 w-4 ${
                                note.featured ? 'fill-amber-400 text-amber-500' : ''
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNote(note);
                              setNoteModalOpen(true);
                            }}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted dark:hover:bg-charcoal-muted"
                            aria-label="Editar nota"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteNote(note.id)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-red-600 dark:hover:text-red-400"
                            aria-label="Eliminar nota"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {note.content && (
                        <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm text-ink-muted dark:text-stone-300">
                          {note.content}
                        </p>
                      )}
                    </div>

                    {(linkedGoal || note.tags.length > 0) && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line/70 pt-2.5 dark:border-charcoal-line/70">
                        {linkedGoal && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sage-50 px-2.5 py-0.5 text-[11px] font-medium text-sage-800 dark:bg-sage-900/50 dark:text-sage-200">
                            <Target className="h-3 w-3" />
                            {linkedGoal.title}
                          </span>
                        )}
                        {note.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] text-ink-muted dark:bg-charcoal-muted dark:text-stone-300"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BOOKS SECTION */}
      {section === 'books' && (
        <div className="space-y-4">
          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-line bg-surface p-3.5 text-center shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
              <div className="text-xs text-ink-muted dark:text-stone-400">Leídos</div>
              <div className="mt-1 text-xl font-semibold tabular-nums text-ink dark:text-stone-100">
                {completedBooksCount}
              </div>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-3.5 text-center shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
              <div className="text-xs text-ink-muted dark:text-stone-400">Leyendo</div>
              <div className="mt-1 text-xl font-semibold tabular-nums text-ink dark:text-stone-100">
                {readingBooksCount}
              </div>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-3.5 text-center shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
              <div className="text-xs text-ink-muted dark:text-stone-400">Nota media</div>
              <div className="mt-1 flex items-center justify-center gap-1 text-xl font-semibold tabular-nums text-ink dark:text-stone-100">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                <span>{avgBookRating ?? '—'}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={bookQuery}
                onChange={(e) => setBookQuery(e.target.value)}
                placeholder="Buscar libro o autor..."
                className="min-h-[44px] w-full rounded-xl border border-line bg-surface pr-3.5 pl-10 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-100"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingBook(undefined);
                setBookModalOpen(true);
              }}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sage-600 px-4 text-sm font-medium text-white hover:bg-sage-700 dark:bg-sage-500"
            >
              <Plus className="h-4 w-4" />
              Nuevo libro
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Todos'],
                ['reading', 'Leyendo'],
                ['completed', 'Leídos'],
                ['wishlist', 'Pendientes'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setBookStatusFilter(key)}
                className={`min-h-[38px] rounded-full border px-3.5 text-xs font-medium transition-colors ${
                  bookStatusFilter === key
                    ? 'border-sage-600 bg-sage-100 text-sage-900 dark:border-sage-500 dark:bg-sage-900/50 dark:text-sage-200'
                    : 'border-line bg-surface text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredBooks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface/60 p-8 text-center dark:border-charcoal-line dark:bg-charcoal-card/50">
              <BookMarked className="mx-auto h-8 w-8 text-ink-muted/60" />
              <p className="mt-2 text-sm text-ink-muted dark:text-stone-400">
                No hay libros en esta lista todavía.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filteredBooks.map((book) => (
                <article
                  key={book.id}
                  className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            book.status === 'completed'
                              ? 'bg-sage-100 text-sage-800 dark:bg-sage-900/60 dark:text-sage-200'
                              : book.status === 'reading'
                                ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                                : 'bg-surface-muted text-ink-muted dark:bg-charcoal-muted dark:text-stone-300'
                          }`}
                        >
                          {book.status === 'completed'
                            ? 'Leído'
                            : book.status === 'reading'
                              ? 'Leyendo'
                              : 'Pendiente'}
                        </span>
                        <h3 className="mt-1.5 text-base font-semibold text-ink dark:text-stone-100">
                          {book.title}
                        </h3>
                        {book.author && (
                          <p className="text-xs text-ink-muted dark:text-stone-400">
                            {book.author}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBook(book);
                            setBookModalOpen(true);
                          }}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted dark:hover:bg-charcoal-muted"
                          aria-label="Editar libro"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteBook(book.id)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-red-600 dark:hover:text-red-400"
                          aria-label="Eliminar libro"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {book.notes && (
                      <p className="mt-2.5 line-clamp-3 whitespace-pre-wrap text-sm text-ink-muted dark:text-stone-300">
                        {book.notes}
                      </p>
                    )}

                    {/* Reading progress bar */}
                    {typeof book.totalPages === 'number' && book.totalPages > 0 && (() => {
                      const current = Math.min(book.currentPage ?? 0, book.totalPages);
                      const pct = Math.min(100, Math.max(0, Math.round((current / book.totalPages) * 100)));
                      return (
                        <div className="mt-3 rounded-xl border border-line/70 bg-paper/70 p-2.5 dark:border-charcoal-line/70 dark:bg-charcoal/70">
                          <div className="flex items-center justify-between text-xs">
                            <span className="tabular-nums text-ink-muted dark:text-stone-400">
                              {current} / {book.totalPages} págs.
                            </span>
                            <span className="font-semibold tabular-nums text-sage-700 dark:text-sage-400">
                              {pct}%
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-muted dark:bg-charcoal-muted">
                            <div
                              className="h-full rounded-full bg-sage-600 transition-all dark:bg-sage-400"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          {book.status !== 'completed' && (
                            <div className="mt-2 flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => void stepBookPages(book, -10)}
                                className="min-h-[30px] rounded-lg border border-line bg-surface px-2 text-xs font-medium text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-300"
                              >
                                -10
                              </button>
                              <button
                                type="button"
                                onClick={() => void stepBookPages(book, 10)}
                                className="min-h-[30px] rounded-lg bg-sage-600 px-2.5 text-xs font-medium text-white hover:bg-sage-700 dark:bg-sage-500"
                              >
                                +10 págs.
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Interactive 1-5 star rating */}
                  <div className="mt-3.5 flex items-center justify-between border-t border-line/70 pt-2.5 dark:border-charcoal-line/70">
                    <div className="flex items-center gap-0.5" role="group" aria-label="Puntuación">
                      {([1, 2, 3, 4, 5] as const).map((star) => {
                        const filled = book.rating !== undefined && star <= book.rating;
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => void rateBook(book, star)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-surface-muted dark:hover:bg-charcoal-muted"
                            aria-label={`Puntuar ${book.title} con ${star} estrellas`}
                          >
                            <Star
                              className={`h-4 w-4 transition-colors ${
                                filled
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-ink-muted/35 dark:text-stone-600'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>

                    <span className="text-xs text-ink-muted dark:text-stone-400">
                      {book.finishedAt
                        ? `Fin: ${formatShortDateEs(book.finishedAt)}`
                        : book.rating
                          ? `${book.rating}/5`
                          : 'Toca para puntuar'}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VISION BOARD SECTION */}
      {section === 'vision' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setVisionCategory(null)}
                className={`min-h-[38px] rounded-full border px-3.5 text-xs font-medium transition-colors ${
                  visionCategory === null
                    ? 'border-sage-600 bg-sage-100 text-sage-900 dark:border-sage-500 dark:bg-sage-900/50 dark:text-sage-200'
                    : 'border-line bg-surface text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-400'
                }`}
              >
                Todas
              </button>
              {visionCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setVisionCategory((prev) => (prev === cat ? null : cat))}
                  className={`min-h-[38px] rounded-full border px-3.5 text-xs font-medium transition-colors ${
                    visionCategory === cat
                      ? 'border-sage-600 bg-sage-100 text-sage-900 dark:border-sage-500 dark:bg-sage-900/50 dark:text-sage-200'
                      : 'border-line bg-surface text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingVision(undefined);
                setVisionModalOpen(true);
              }}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sage-600 px-4 text-sm font-medium text-white hover:bg-sage-700 dark:bg-sage-500"
            >
              <Plus className="h-4 w-4" />
              Nueva tarjeta
            </button>
          </div>

          {filteredVision.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface/60 p-10 text-center dark:border-charcoal-line dark:bg-charcoal-card/50">
              <Sparkles className="mx-auto h-8 w-8 text-sage-600/70 dark:text-sage-400/70" />
              <p className="mt-2 text-sm font-medium text-ink dark:text-stone-200">
                Tu Vision Board está listo para inspirarte
              </p>
              <p className="mt-1 text-xs text-ink-muted dark:text-stone-400">
                Añade fotos o tarjetas de intención con tus metas vitales, viajes o proyectos.
              </p>
            </div>
          ) : (
            <div className="columns-1 gap-4 space-y-4 sm:columns-2">
              {filteredVision.map((item) => {
                const tintClass = item.imageDataUrl
                  ? 'border-line bg-surface dark:border-charcoal-line dark:bg-charcoal-card'
                  : VISION_TINT_CARD[item.tint ?? 'sage'];
                return (
                  <article
                    key={item.id}
                    className={`break-inside-avoid overflow-hidden rounded-2xl border shadow-xs transition-all ${tintClass} ${
                      item.achieved ? 'ring-2 ring-sage-500/60' : ''
                    }`}
                  >
                    {item.imageDataUrl && (
                      <div className="relative">
                        <img
                          src={item.imageDataUrl}
                          alt={item.title}
                          loading="lazy"
                          className="max-h-72 w-full object-cover"
                        />
                        {item.achieved && (
                          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-sage-600/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                            Logrado
                          </span>
                        )}
                      </div>
                    )}

                    <div className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-surface/85 px-2.5 py-0.5 text-[11px] font-medium text-ink-muted dark:bg-charcoal/70 dark:text-stone-300">
                            {item.category}
                          </span>
                          {item.horizon && (
                            <span className="rounded-full bg-surface/65 px-2 py-0.5 text-[11px] text-ink-muted dark:bg-charcoal/50 dark:text-stone-400">
                              {item.horizon}
                            </span>
                          )}
                          {!item.imageDataUrl && item.achieved && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sage-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                              <Check className="h-3 w-3 stroke-[2.5]" />
                              Logrado
                            </span>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => void toggleVisionAchieved(item)}
                            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                              item.achieved
                                ? 'bg-sage-600 text-white'
                                : 'text-ink-muted hover:bg-surface/80 dark:text-stone-400 dark:hover:bg-charcoal/70'
                            }`}
                            title={item.achieved ? 'Marcar como pendiente' : 'Marcar como logrado'}
                            aria-label="Cambiar estado logrado"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingVision(item);
                              setVisionModalOpen(true);
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface/80 dark:text-stone-400 dark:hover:bg-charcoal/70"
                            aria-label="Editar tarjeta"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteVisionItem(item.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface/80 hover:text-red-600 dark:text-stone-400 dark:hover:text-red-400"
                            aria-label="Eliminar tarjeta"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <h3 className="mt-2.5 text-base font-semibold leading-snug text-ink dark:text-stone-100">
                        {item.title}
                      </h3>
                      {item.caption && (
                        <p className="mt-1.5 whitespace-pre-wrap text-sm text-ink-muted dark:text-stone-300">
                          {item.caption}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {goalModalOpen && (
        <GoalModal initialGoal={editingGoal} onClose={() => setGoalModalOpen(false)} />
      )}

      {noteModalOpen && (
        <NoteModal
          initialNote={editingNote}
          goals={goals}
          onClose={() => setNoteModalOpen(false)}
        />
      )}

      {bookModalOpen && (
        <BookModal initialBook={editingBook} onClose={() => setBookModalOpen(false)} />
      )}

      {visionModalOpen && (
        <VisionModal initialItem={editingVision} onClose={() => setVisionModalOpen(false)} />
      )}
    </div>
  );
}
