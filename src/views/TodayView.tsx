import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Droplets,
  Dumbbell,
  FilePlus2,
  Minus,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react';
import { NoteModal } from '../components/NoteModal';
import { ProgressRing } from '../components/ProgressRing';
import { createEmptyDailyEntry, db } from '../db/database';
import type { DailyEntry, FinanceTransaction, ModuleType } from '../types';
import { addDays, createId, formatLongDateEs, getTodayKey } from '../utils/dates';
import {
  calcDailyHabitPercent,
  formatCurrencyEs,
  getFinanceData,
  getMealsData,
  getSportData,
} from '../utils/metrics';

interface TodayViewProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  enabledModules: ModuleType[];
}

const MOOD_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Bajo',
  2: 'Regular',
  3: 'Bien',
  4: 'Muy bien',
  5: 'Excelente',
};

const WORKOUT_PRESETS = ['Fuerza', 'Carrera', 'Movilidad', 'Ciclismo', 'Paseo activo'];

export function TodayView({ selectedDate, onSelectDate, enabledModules }: TodayViewProps) {
  const todayKey = getTodayKey();
  const isToday = selectedDate === todayKey;

  const habits = useLiveQuery(() => db.habits.toArray(), [], []);
  const activeHabits = habits.filter((h) => h.active);

  const dbEntry = useLiveQuery(
    () => db.dailyEntries.get(selectedDate),
    [selectedDate],
    undefined
  );

  const goals = useLiveQuery(() => db.goals.toArray(), [], []);
  const dayNotes = useLiveQuery(
    () => db.notes.where('date').equals(selectedDate).toArray(),
    [selectedDate],
    []
  );

  // Local draft state for smooth debounced text inputs
  const [focusDraft, setFocusDraft] = useState('');
  const [wentWellDraft, setWentWellDraft] = useState('');
  const [frictionDraft, setFrictionDraft] = useState('');
  const [keepTomorrowDraft, setKeepTomorrowDraft] = useState('');
  const [workoutTypeDraft, setWorkoutTypeDraft] = useState('');
  const [durationDraft, setDurationDraft] = useState('');
  const [mealsSummaryDraft, setMealsSummaryDraft] = useState('');

  const [newTaskText, setNewTaskText] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('');
  const [txKind, setTxKind] = useState<'expense' | 'income'>('expense');
  const [txNote, setTxNote] = useState('');

  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);

  const saveTimerRef = useRef<number | null>(null);
  const hydratedDateRef = useRef<string | null>(null);

  const currentEntry: DailyEntry = dbEntry ?? createEmptyDailyEntry(selectedDate);

  // Sync drafts when switching date or first hydrating from IndexedDB
  useEffect(() => {
    if (hydratedDateRef.current !== selectedDate || dbEntry) {
      const entry = dbEntry ?? createEmptyDailyEntry(selectedDate);
      const sport = getSportData(entry);
      const meals = getMealsData(entry);
      setFocusDraft(entry.focus);
      setWentWellDraft(entry.reflection.wentWell);
      setFrictionDraft(entry.reflection.friction);
      setKeepTomorrowDraft(entry.reflection.keepTomorrow);
      setWorkoutTypeDraft(sport.workoutType ?? '');
      setDurationDraft(sport.durationMinutes ? String(sport.durationMinutes) : '');
      setMealsSummaryDraft(meals.mealsSummary ?? '');
      hydratedDateRef.current = selectedDate;
    }
  }, [selectedDate, dbEntry?.date]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const persistEntry = async (updater: (base: DailyEntry) => DailyEntry) => {
    const existing = (await db.dailyEntries.get(selectedDate)) ?? createEmptyDailyEntry(selectedDate);
    const next = updater(existing);
    await db.dailyEntries.put(next);
  };

  const schedulePatch = (updater: (base: DailyEntry) => DailyEntry) => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void persistEntry(updater);
    }, 320);
  };

  const toggleHabit = async (habitId: string) => {
    await persistEntry((base) => {
      const exists = base.completedHabitIds.includes(habitId);
      const completedHabitIds = exists
        ? base.completedHabitIds.filter((id) => id !== habitId)
        : [...base.completedHabitIds, habitId];
      return { ...base, completedHabitIds };
    });
  };

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    const text = newTaskText.trim();
    if (!text) return;
    setNewTaskText('');
    await persistEntry((base) => ({
      ...base,
      tasks: [...base.tasks, { id: createId(), text, done: false }],
    }));
  };

  const toggleTask = async (taskId: string) => {
    await persistEntry((base) => ({
      ...base,
      tasks: base.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
    }));
  };

  const deleteTask = async (taskId: string) => {
    await persistEntry((base) => ({
      ...base,
      tasks: base.tasks.filter((t) => t.id !== taskId),
    }));
  };

  const setMood = async (value: 1 | 2 | 3 | 4 | 5) => {
    await persistEntry((base) => ({
      ...base,
      mood: base.mood === value ? undefined : value,
    }));
  };

  const setEnergy = async (value: 1 | 2 | 3 | 4 | 5) => {
    await persistEntry((base) => ({
      ...base,
      energy: base.energy === value ? undefined : value,
    }));
  };

  const updateWater = async (delta: number) => {
    await persistEntry((base) => {
      const meals = getMealsData(base);
      const nextWater = Math.max(0, Math.min(20, (meals.waterGlasses ?? 0) + delta));
      return {
        ...base,
        modules: {
          ...base.modules,
          meals: { ...meals, waterGlasses: nextWater },
        },
      };
    });
  };

  const toggleMealsCompleted = async () => {
    await persistEntry((base) => {
      const meals = getMealsData(base);
      return {
        ...base,
        modules: {
          ...base.modules,
          meals: { ...meals, completed: !meals.completed },
        },
      };
    });
  };

  const handleAddTransaction = async (e: FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(txAmount.replace(',', '.'));
    if (!parsedAmount || parsedAmount <= 0) return;

    const tx: FinanceTransaction = {
      id: createId(),
      amount: Number(parsedAmount.toFixed(2)),
      category: txCategory.trim() || (txKind === 'income' ? 'Ingreso' : 'General'),
      kind: txKind,
      note: txNote.trim() || undefined,
    };

    setTxAmount('');
    setTxCategory('');
    setTxNote('');

    await persistEntry((base) => {
      const finance = getFinanceData(base);
      return {
        ...base,
        modules: {
          ...base.modules,
          finance: {
            transactions: [...(finance.transactions ?? []), tx],
          },
        },
      };
    });
  };

  const deleteTransaction = async (txId: string) => {
    await persistEntry((base) => {
      const finance = getFinanceData(base);
      return {
        ...base,
        modules: {
          ...base.modules,
          finance: {
            transactions: (finance.transactions ?? []).filter((t) => t.id !== txId),
          },
        },
      };
    });
  };

  const habitPercent = calcDailyHabitPercent(currentEntry, activeHabits);
  const completedCount = activeHabits.filter((h) =>
    currentEntry.completedHabitIds.includes(h.id)
  ).length;

  const mealsData = getMealsData(currentEntry);
  const financeData = getFinanceData(currentEntry);
  const dayTransactions = financeData.transactions ?? [];
  const dayIncome = dayTransactions
    .filter((t) => t.kind === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const dayExpense = dayTransactions
    .filter((t) => t.kind === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-5">
      {/* Date Navigation Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-sage-700 uppercase dark:text-sage-400">
            {isToday ? 'Hoy' : 'Vista diaria'}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-ink dark:text-stone-100">
            {formatLongDateEs(selectedDate)}
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, -1))}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-300 dark:hover:bg-charcoal-muted"
            aria-label="Día anterior"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => onSelectDate(todayKey)}
            disabled={isToday}
            className={`min-h-[44px] rounded-xl border px-4 text-sm font-medium transition-colors ${
              isToday
                ? 'border-sage-200 bg-sage-50 text-sage-700 dark:border-sage-800 dark:bg-sage-950/60 dark:text-sage-300'
                : 'border-line bg-surface text-ink hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-200'
            }`}
          >
            Hoy
          </button>

          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, 1))}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-300 dark:hover:bg-charcoal-muted"
            aria-label="Día siguiente"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Daily Progress & Habits */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="flex items-center gap-4">
          <ProgressRing percent={habitPercent} label={`Hábitos del día ${habitPercent}%`} />
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-ink dark:text-stone-100">
              Progreso de hábitos
            </h2>
            <p className="mt-0.5 text-sm text-ink-muted dark:text-stone-400">
              {activeHabits.length === 0
                ? 'Añade hábitos activos en Ajustes para empezar.'
                : `${completedCount} de ${activeHabits.length} hábitos completados`}
            </p>
          </div>
        </div>

        {activeHabits.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeHabits.map((habit) => {
              const checked = currentEntry.completedHabitIds.includes(habit.id);
              return (
                <button
                  key={habit.id}
                  type="button"
                  onClick={() => void toggleHabit(habit.id)}
                  className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-all ${
                    checked
                      ? 'border-sage-300 bg-sage-50/90 text-sage-900 dark:border-sage-700/70 dark:bg-sage-900/35 dark:text-sage-100'
                      : 'border-line bg-paper/70 text-ink hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal/70 dark:text-stone-200 dark:hover:bg-charcoal-muted'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      checked
                        ? 'border-sage-600 bg-sage-600 text-white dark:border-sage-500 dark:bg-sage-500'
                        : 'border-line bg-surface dark:border-charcoal-line dark:bg-charcoal-card'
                    }`}
                  >
                    {checked && <Check className="h-4 w-4 stroke-[2.5]" />}
                  </span>
                  <span className={checked ? 'line-through opacity-80' : ''}>{habit.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Focus & Personal Tasks */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="mb-4">
          <label
            htmlFor="daily-focus"
            className="mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wide text-ink-muted uppercase dark:text-stone-400"
          >
            <Sparkles className="h-3.5 w-3.5 text-sage-600 dark:text-sage-400" />
            Foco principal del día
          </label>
          <input
            id="daily-focus"
            type="text"
            value={focusDraft}
            onChange={(e) => {
              const val = e.target.value;
              setFocusDraft(val);
              schedulePatch((base) => ({ ...base, focus: val }));
            }}
            placeholder="¿Cuál es la prioridad clave de hoy?"
            className="min-h-[46px] w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm font-medium text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
          />
        </div>

        <div>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-ink-muted uppercase dark:text-stone-400">
            Tareas breves
          </h3>

          <ul className="space-y-1.5">
            {currentEntry.tasks.map((task) => (
              <li
                key={task.id}
                className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-line/70 bg-paper/60 px-3 py-1.5 dark:border-charcoal-line/70 dark:bg-charcoal/60"
              >
                <button
                  type="button"
                  onClick={() => void toggleTask(task.id)}
                  className="flex min-h-[36px] flex-1 items-center gap-2.5 text-left text-sm"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      task.done
                        ? 'border-sage-600 bg-sage-600 text-white dark:border-sage-500 dark:bg-sage-500'
                        : 'border-line bg-surface dark:border-charcoal-line dark:bg-charcoal-card'
                    }`}
                  >
                    {task.done && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  </span>
                  <span
                    className={
                      task.done
                        ? 'text-ink-muted line-through dark:text-stone-500'
                        : 'text-ink dark:text-stone-100'
                    }
                  >
                    {task.text}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void deleteTask(task.id)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-red-600 dark:text-stone-500 dark:hover:bg-charcoal-muted dark:hover:text-red-400"
                  aria-label="Eliminar tarea"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>

          <form onSubmit={handleAddTask} className="mt-2.5 flex gap-2">
            <input
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="Añadir tarea rápida..."
              className="min-h-[44px] flex-1 rounded-xl border border-line bg-paper px-3.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
            <button
              type="submit"
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sage-600 px-4 text-sm font-medium text-white hover:bg-sage-700 dark:bg-sage-500 dark:hover:bg-sage-600"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Añadir</span>
            </button>
          </form>
        </div>
      </section>

      {/* Mood & Energy */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase dark:text-stone-400">
              Ánimo
            </span>
            <span className="text-xs font-medium text-sage-700 dark:text-sage-400">
              {currentEntry.mood ? `${currentEntry.mood}/5 · ${MOOD_LABELS[currentEntry.mood]}` : 'Sin marcar'}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {([1, 2, 3, 4, 5] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => void setMood(v)}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors ${
                  currentEntry.mood === v
                    ? 'border-sage-600 bg-sage-600 text-white dark:border-sage-500 dark:bg-sage-500'
                    : 'border-line bg-paper text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-300'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink-muted uppercase dark:text-stone-400">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              Energía
            </span>
            <span className="text-xs font-medium text-sage-700 dark:text-sage-400">
              {currentEntry.energy
                ? `${currentEntry.energy}/5 · ${MOOD_LABELS[currentEntry.energy]}`
                : 'Sin marcar'}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {([1, 2, 3, 4, 5] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => void setEnergy(v)}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors ${
                  currentEntry.energy === v
                    ? 'border-amber-500 bg-amber-500 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-charcoal'
                    : 'border-line bg-paper text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-300'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Custom Modules (Sport, Meals, Finance) */}
      {enabledModules.includes('sport') && (
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-5 w-5 text-sage-600 dark:text-sage-400" />
              <h2 className="text-base font-semibold text-ink dark:text-stone-100">
                Deporte y Entreno
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {WORKOUT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setWorkoutTypeDraft(preset);
                    void persistEntry((base) => ({
                      ...base,
                      modules: {
                        ...base.modules,
                        sport: { ...getSportData(base), workoutType: preset },
                      },
                    }));
                  }}
                  className={`min-h-[36px] rounded-full border px-3 text-xs font-medium transition-colors ${
                    workoutTypeDraft === preset
                      ? 'border-sage-500 bg-sage-100 text-sage-800 dark:border-sage-600 dark:bg-sage-900/50 dark:text-sage-200'
                      : 'border-line bg-paper text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-300'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                  Tipo de entrenamiento
                </label>
                <input
                  type="text"
                  value={workoutTypeDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    setWorkoutTypeDraft(val);
                    schedulePatch((base) => ({
                      ...base,
                      modules: {
                        ...base.modules,
                        sport: { ...getSportData(base), workoutType: val },
                      },
                    }));
                  }}
                  placeholder="Ej: Fuerza tren superior, 5 km..."
                  className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                  Duración (min)
                </label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={durationDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDurationDraft(val);
                    const parsed = val === '' ? undefined : Math.max(0, Number(val));
                    schedulePatch((base) => ({
                      ...base,
                      modules: {
                        ...base.modules,
                        sport: { ...getSportData(base), durationMinutes: parsed },
                      },
                    }));
                  }}
                  placeholder="45"
                  className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {enabledModules.includes('meals') && (
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Utensils className="h-5 w-5 text-sage-600 dark:text-sage-400" />
                <h2 className="text-base font-semibold text-ink dark:text-stone-100">
                  Comidas y Nutrición
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void toggleMealsCompleted()}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                  mealsData.completed
                    ? 'border-sage-500 bg-sage-100 text-sage-800 dark:border-sage-600 dark:bg-sage-900/50 dark:text-sage-200'
                    : 'border-line bg-paper text-ink-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-300'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {mealsData.completed ? 'Plan cumplido' : 'Marcar cumplido'}
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                Resumen de comidas del día
              </label>
              <textarea
                rows={2}
                value={mealsSummaryDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setMealsSummaryDraft(val);
                  schedulePatch((base) => ({
                    ...base,
                    modules: {
                      ...base.modules,
                      meals: { ...getMealsData(base), mealsSummary: val },
                    },
                  }));
                }}
                placeholder="Desayuno · Comida · Cena..."
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-paper/70 px-4 py-3 dark:border-charcoal-line dark:bg-charcoal/70">
              <div className="flex items-center gap-2.5">
                <Droplets className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                <div>
                  <div className="text-sm font-medium text-ink dark:text-stone-100">
                    Vasos de agua
                  </div>
                  <div className="text-xs text-ink-muted dark:text-stone-400">
                    Objetivo orientativo: 8 vasos
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void updateWater(-1)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-200"
                  aria-label="Restar vaso de agua"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-base font-semibold tabular-nums">
                  {mealsData.waterGlasses ?? 0}
                </span>
                <button
                  type="button"
                  onClick={() => void updateWater(1)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-600 text-white hover:bg-sage-700 dark:bg-sage-500"
                  aria-label="Sumar vaso de agua"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {enabledModules.includes('finance') && (
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-sage-600 dark:text-sage-400" />
                <h2 className="text-base font-semibold text-ink dark:text-stone-100">
                  Finanzas del día
                </h2>
              </div>
              <div className="flex items-center gap-3 text-xs font-medium tabular-nums">
                <span className="text-emerald-700 dark:text-emerald-400">
                  +{formatCurrencyEs(dayIncome)}
                </span>
                <span className="text-rose-700 dark:text-rose-400">
                  -{formatCurrencyEs(dayExpense)}
                </span>
              </div>
            </div>

            <form onSubmit={handleAddTransaction} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <div className="flex rounded-xl border border-line bg-paper p-1 sm:col-span-3 dark:border-charcoal-line dark:bg-charcoal">
                <button
                  type="button"
                  onClick={() => setTxKind('expense')}
                  className={`min-h-[36px] flex-1 rounded-lg text-xs font-medium ${
                    txKind === 'expense'
                      ? 'bg-rose-600 text-white'
                      : 'text-ink-muted dark:text-stone-400'
                  }`}
                >
                  Gasto
                </button>
                <button
                  type="button"
                  onClick={() => setTxKind('income')}
                  className={`min-h-[36px] flex-1 rounded-lg text-xs font-medium ${
                    txKind === 'income'
                      ? 'bg-sage-600 text-white'
                      : 'text-ink-muted dark:text-stone-400'
                  }`}
                >
                  Ingreso
                </button>
              </div>
              <input
                type="number"
                step="0.01"
                min="0"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="Importe (€)"
                className="min-h-[44px] rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 sm:col-span-2 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
              <input
                type="text"
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                placeholder="Categoría"
                className="min-h-[44px] rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 sm:col-span-3 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
              <input
                type="text"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                placeholder="Nota (opcional)"
                className="min-h-[44px] rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-sage-500 sm:col-span-2 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-sage-600 px-3 text-sm font-medium text-white hover:bg-sage-700 sm:col-span-2 dark:bg-sage-500"
              >
                Añadir
              </button>
            </form>

            {dayTransactions.length > 0 && (
              <ul className="space-y-1.5">
                {dayTransactions.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex min-h-[44px] items-center justify-between rounded-xl border border-line/70 bg-paper/70 px-3.5 py-2 text-sm dark:border-charcoal-line/70 dark:bg-charcoal/70"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-ink dark:text-stone-100">
                        {tx.category}
                      </span>
                      {tx.note && (
                        <span className="ml-2 text-xs text-ink-muted dark:text-stone-400">
                          · {tx.note}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-semibold tabular-nums ${
                          tx.kind === 'income'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {tx.kind === 'income' ? '+' : '-'}
                        {formatCurrencyEs(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void deleteTransaction(tx.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:text-red-600 dark:text-stone-500 dark:hover:text-red-400"
                        aria-label="Eliminar movimiento"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* Collapsible Micro-reflection */}
      <section className="rounded-2xl border border-line bg-surface shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <button
          type="button"
          onClick={() => setReflectionOpen((o) => !o)}
          className="flex min-h-[54px] w-full items-center justify-between px-5 py-3 text-left"
        >
          <div>
            <h2 className="text-base font-semibold text-ink dark:text-stone-100">
              Microreflexión del día
            </h2>
            <p className="text-xs text-ink-muted dark:text-stone-400">
              Qué salió bien · Fricción · Qué mantener mañana
            </p>
          </div>
          {reflectionOpen ? (
            <ChevronUp className="h-5 w-5 text-ink-muted" />
          ) : (
            <ChevronDown className="h-5 w-5 text-ink-muted" />
          )}
        </button>

        {reflectionOpen && (
          <div className="space-y-3 border-t border-line px-5 py-4 dark:border-charcoal-line">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                ¿Qué salió bien hoy?
              </label>
              <textarea
                rows={2}
                value={wentWellDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setWentWellDraft(val);
                  schedulePatch((base) => ({
                    ...base,
                    reflection: { ...base.reflection, wentWell: val },
                  }));
                }}
                placeholder="Un logro o hábito que funcionó..."
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                ¿Dónde hubo fricción?
              </label>
              <textarea
                rows={2}
                value={frictionDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setFrictionDraft(val);
                  schedulePatch((base) => ({
                    ...base,
                    reflection: { ...base.reflection, friction: val },
                  }));
                }}
                placeholder="Distracciones, cansancio o bloqueos..."
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
                ¿Qué quiero mantener o ajustar mañana?
              </label>
              <textarea
                rows={2}
                value={keepTomorrowDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setKeepTomorrowDraft(val);
                  schedulePatch((base) => ({
                    ...base,
                    reflection: { ...base.reflection, keepTomorrow: val },
                  }));
                }}
                placeholder="Un ajuste concreto para mañana..."
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
              />
            </div>
          </div>
        )}
      </section>

      {/* Quick Note Linked to Today */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink dark:text-stone-100">
              Notas de este día
            </h2>
            <p className="text-xs text-ink-muted dark:text-stone-400">
              {dayNotes.length === 0
                ? 'Captura ideas o aprendizajes vinculados a esta fecha.'
                : `${dayNotes.length} ${dayNotes.length === 1 ? 'nota vinculada' : 'notas vinculadas'}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNoteModalOpen(true)}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-sage-300 bg-sage-50 px-3.5 text-sm font-medium text-sage-800 hover:bg-sage-100 dark:border-sage-700 dark:bg-sage-900/40 dark:text-sage-200 dark:hover:bg-sage-900/60"
          >
            <FilePlus2 className="h-4 w-4" />
            Nueva nota
          </button>
        </div>

        {dayNotes.length > 0 && (
          <div className="mt-3 space-y-2">
            {dayNotes.map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-line/80 bg-paper/70 p-3 dark:border-charcoal-line/80 dark:bg-charcoal/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-ink dark:text-stone-100">
                    {n.title}
                  </span>
                  {n.featured && (
                    <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500" />
                  )}
                </div>
                {n.content && (
                  <p className="mt-1 line-clamp-2 text-xs text-ink-muted dark:text-stone-400">
                    {n.content}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {noteModalOpen && (
        <NoteModal
          defaultDate={selectedDate}
          goals={goals}
          onClose={() => setNoteModalOpen(false)}
        />
      )}
    </div>
  );
}
