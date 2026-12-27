import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Star,
  Target,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-react';
import { db } from '../db/database';
import type { ModuleType, PeriodicReview } from '../types';
import {
  formatMonthTitleEs,
  formatShortDateEs,
  getMonthDates,
  getMonthKey,
  getMonthLeadingOffset,
  getMonthReviewId,
  getTodayKey,
  shiftMonthKey,
} from '../utils/dates';
import {
  calcAverageHabitPercent,
  calcDailyHabitPercent,
  calcFinanceSummary,
  calcGoalProgress,
  calcMealsSummary,
  calcSportSummary,
  formatCurrencyEs,
} from '../utils/metrics';

interface MonthViewProps {
  enabledModules: ModuleType[];
  onJumpToDay: (dateKey: string) => void;
}

const WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function getHeatmapClass(percent: number | null): string {
  if (percent === null) {
    return 'border-line/70 bg-paper/60 text-ink-muted dark:border-charcoal-line/70 dark:bg-charcoal/50 dark:text-stone-500';
  }
  if (percent === 0) {
    return 'border-line bg-surface-muted/80 text-ink-muted dark:border-charcoal-line dark:bg-charcoal-muted dark:text-stone-400';
  }
  if (percent < 40) {
    return 'border-sage-200 bg-sage-100 text-sage-900 dark:border-sage-900 dark:bg-sage-950/80 dark:text-sage-300';
  }
  if (percent < 80) {
    return 'border-sage-300 bg-sage-300/80 text-sage-950 dark:border-sage-700 dark:bg-sage-800/80 dark:text-sage-100';
  }
  return 'border-sage-600 bg-sage-600 text-white dark:border-sage-500 dark:bg-sage-500 dark:text-charcoal';
}

export function MonthView({ enabledModules, onJumpToDay }: MonthViewProps) {
  const todayKey = getTodayKey();
  const currentMonthKey = getMonthKey(todayKey);
  const [monthKey, setMonthKey] = useState(currentMonthKey);

  const monthDates = getMonthDates(monthKey);
  const leadingOffset = getMonthLeadingOffset(monthKey);
  const reviewId = getMonthReviewId(monthKey);
  const isCurrentMonth = monthKey === currentMonthKey;

  const habits = useLiveQuery(() => db.habits.toArray(), [], []);
  const activeHabits = habits.filter((h) => h.active);

  const monthEntries = useLiveQuery(
    () => db.dailyEntries.where('date').between(`${monthKey}-01`, `${monthKey}-31`, true, true).toArray(),
    [monthKey],
    []
  );

  const allGoals = useLiveQuery(() => db.goals.toArray(), [], []);
  const monthGoals = allGoals.filter(
    (g) => (g.timeframe === 'monthly' && g.monthKey === monthKey) || (g.timeframe !== 'monthly' && g.status === 'active')
  );

  const allNotes = useLiveQuery(() => db.notes.toArray(), [], []);
  const featuredNotes = allNotes
    .filter((n) => n.featured && n.date.startsWith(monthKey))
    .sort((a, b) => b.date.localeCompare(a.date));

  const review = useLiveQuery(() => db.reviews.get(reviewId), [reviewId], undefined);

  const [biggestWin, setBiggestWin] = useState('');
  const [mainObstacle, setMainObstacle] = useState('');
  const [nextAdjustment, setNextAdjustment] = useState('');
  const hydratedRef = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (hydratedRef.current !== reviewId || review) {
      setBiggestWin(review?.biggestWin ?? '');
      setMainObstacle(review?.mainObstacle ?? '');
      setNextAdjustment(review?.nextAdjustment ?? '');
      hydratedRef.current = reviewId;
    }
  }, [reviewId, review?.id]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleReviewSave = (patch: Partial<PeriodicReview>) => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(async () => {
      const existing = await db.reviews.get(reviewId);
      await db.reviews.put({
        id: reviewId,
        type: 'monthly',
        biggestWin: patch.biggestWin ?? existing?.biggestWin ?? '',
        mainObstacle: patch.mainObstacle ?? existing?.mainObstacle ?? '',
        nextAdjustment: patch.nextAdjustment ?? existing?.nextAdjustment ?? '',
        updatedAt: new Date().toISOString(),
      });
    }, 320);
  };

  const entryByDate = new Map(monthEntries.map((e) => [e.date, e]));
  const avgHabits = calcAverageHabitPercent(monthEntries, activeHabits);
  const sportSummary = calcSportSummary(monthEntries);
  const mealsSummary = calcMealsSummary(monthEntries);
  const financeSummary = calcFinanceSummary(monthEntries);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-sage-700 uppercase dark:text-sage-400">
            Vista mensual
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-ink dark:text-stone-100">
            {formatMonthTitleEs(monthKey)}
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-300"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setMonthKey(currentMonthKey)}
            disabled={isCurrentMonth}
            className={`min-h-[44px] rounded-xl border px-4 text-sm font-medium ${
              isCurrentMonth
                ? 'border-sage-200 bg-sage-50 text-sage-700 dark:border-sage-800 dark:bg-sage-950/60 dark:text-sage-300'
                : 'border-line bg-surface text-ink hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-200'
            }`}
          >
            Mes actual
          </button>
          <button
            type="button"
            onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-300"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted dark:text-stone-400">
            <span>Hábitos</span>
            <TrendingUp className="h-4 w-4 text-sage-600 dark:text-sage-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-ink dark:text-stone-100">
            {avgHabits}%
          </div>
          <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
            {monthEntries.length} / {monthDates.length} días
          </p>
        </div>

        {enabledModules.includes('sport') && (
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted dark:text-stone-400">
              <span>Deporte</span>
              <Dumbbell className="h-4 w-4 text-sage-600 dark:text-sage-400" />
            </div>
            <div className="mt-2 text-2xl font-semibold tabular-nums text-ink dark:text-stone-100">
              {sportSummary.sessions}{' '}
              <span className="text-sm font-normal text-ink-muted dark:text-stone-400">
                ses.
              </span>
            </div>
            <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
              {sportSummary.totalMinutes} min ({(sportSummary.totalMinutes / 60).toFixed(1)} h)
            </p>
          </div>
        )}

        {enabledModules.includes('meals') && (
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted dark:text-stone-400">
              <span>Comidas</span>
              <Utensils className="h-4 w-4 text-sage-600 dark:text-sage-400" />
            </div>
            <div className="mt-2 text-2xl font-semibold tabular-nums text-ink dark:text-stone-100">
              {mealsSummary.completedDays} / {mealsSummary.plannedDays}
            </div>
            <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
              Cumplidos · {mealsSummary.totalWater} vasos
            </p>
          </div>
        )}

        {enabledModules.includes('finance') && (
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted dark:text-stone-400">
              <span>Finanzas</span>
              <Wallet className="h-4 w-4 text-sage-600 dark:text-sage-400" />
            </div>
            <div
              className={`mt-2 text-2xl font-semibold tabular-nums ${
                financeSummary.net >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {financeSummary.net >= 0 ? '+' : ''}
              {formatCurrencyEs(financeSummary.net)}
            </div>
            <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
              +{formatCurrencyEs(financeSummary.income)} · -{formatCurrencyEs(financeSummary.expense)}
            </p>
          </div>
        )}
      </section>

      {/* Heatmap Calendar */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-ink dark:text-stone-100">
              Mapa de calor de hábitos
            </h2>
            <p className="text-xs text-ink-muted dark:text-stone-400">
              Toca cualquier día para consultarlo o editarlo en Hoy.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-ink-muted dark:text-stone-400">
            <span>0%</span>
            <span className="h-3.5 w-3.5 rounded border border-line bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-muted" />
            <span className="h-3.5 w-3.5 rounded bg-sage-100 dark:bg-sage-950" />
            <span className="h-3.5 w-3.5 rounded bg-sage-300 dark:bg-sage-800" />
            <span className="h-3.5 w-3.5 rounded bg-sage-600 dark:bg-sage-500" />
            <span>100%</span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-ink-muted dark:text-stone-400">
          {WEEKDAY_HEADERS.map((h) => (
            <div key={h} className="pb-1">
              {h}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: leadingOffset }).map((_, idx) => (
            <div key={`empty-${idx}`} className="aspect-square" />
          ))}

          {monthDates.map((dateKey) => {
            const entry = entryByDate.get(dateKey);
            const pct = entry ? calcDailyHabitPercent(entry, activeHabits) : null;
            const dayNumber = Number(dateKey.slice(8, 10));
            const isToday = dateKey === todayKey;

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => onJumpToDay(dateKey)}
                title={`${dateKey}: ${pct !== null ? `${pct}% hábitos` : 'Sin registro'}`}
                className={`flex aspect-square min-h-[40px] flex-col items-center justify-center rounded-xl border text-xs font-medium transition-transform hover:scale-[1.03] ${getHeatmapClass(pct)} ${
                  isToday ? 'ring-2 ring-sage-600 ring-offset-1 dark:ring-sage-400 dark:ring-offset-charcoal-card' : ''
                }`}
              >
                <span className="tabular-nums">{dayNumber}</span>
                {pct !== null && (
                  <span className="hidden text-[10px] opacity-85 sm:inline">{pct}%</span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Monthly Goals */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="mb-3 flex items-center gap-2">
          <Target className="h-4 w-4 text-sage-600 dark:text-sage-400" />
          <h2 className="text-base font-semibold text-ink dark:text-stone-100">
            Metas del mes y activas
          </h2>
        </div>

        {monthGoals.length === 0 ? (
          <p className="text-sm text-ink-muted dark:text-stone-400">
            No hay metas asignadas a este mes.
          </p>
        ) : (
          <div className="space-y-3">
            {monthGoals.map((goal) => {
              const pct = calcGoalProgress(goal);
              const statusLabel =
                goal.status === 'completed'
                  ? 'Completada'
                  : goal.status === 'paused'
                    ? 'Pausada'
                    : 'Activa';
              return (
                <div
                  key={goal.id}
                  className="rounded-xl border border-line/70 bg-paper/70 p-3.5 dark:border-charcoal-line/70 dark:bg-charcoal/70"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-ink dark:text-stone-100">
                      {goal.title}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] text-ink-muted dark:bg-charcoal-muted dark:text-stone-300">
                        {statusLabel}
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-sage-700 dark:text-sage-400">
                        {pct}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-muted dark:bg-charcoal-muted">
                    <div
                      className="h-full rounded-full bg-sage-600 dark:bg-sage-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Featured Notes of the Month */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="mb-3 flex items-center gap-2">
          <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
          <h2 className="text-base font-semibold text-ink dark:text-stone-100">
            Notas destacadas del mes
          </h2>
        </div>

        {featuredNotes.length === 0 ? (
          <p className="text-sm text-ink-muted dark:text-stone-400">
            Marca cualquier nota como destacada para revisarla aquí en tu cierre mensual.
          </p>
        ) : (
          <div className="space-y-2.5">
            {featuredNotes.map((note) => (
              <article
                key={note.id}
                className="rounded-xl border border-line/80 bg-paper/70 p-3.5 dark:border-charcoal-line/80 dark:bg-charcoal/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink dark:text-stone-100">
                    {note.title}
                  </h3>
                  <span className="text-xs text-ink-muted dark:text-stone-400">
                    {formatShortDateEs(note.date)}
                  </span>
                </div>
                {note.content && (
                  <p className="mt-1 text-sm text-ink-muted dark:text-stone-300">{note.content}</p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Monthly Closing */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <h2 className="mb-1 text-base font-semibold text-ink dark:text-stone-100">
          Cierre mensual
        </h2>
        <p className="mb-4 text-xs text-ink-muted dark:text-stone-400">
          Guardado automático para {formatMonthTitleEs(monthKey)}.
        </p>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Mayor avance del mes
            </label>
            <textarea
              rows={2}
              value={biggestWin}
              onChange={(e) => {
                const v = e.target.value;
                setBiggestWin(v);
                scheduleReviewSave({ biggestWin: v });
              }}
              placeholder="¿De qué te sientes más satisfecho este mes?"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Principal obstáculo
            </label>
            <textarea
              rows={2}
              value={mainObstacle}
              onChange={(e) => {
                const v = e.target.value;
                setMainObstacle(v);
                scheduleReviewSave({ mainObstacle: v });
              }}
              placeholder="¿Qué te frenó o restó consistencia?"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Ajuste para el próximo mes
            </label>
            <textarea
              rows={2}
              value={nextAdjustment}
              onChange={(e) => {
                const v = e.target.value;
                setNextAdjustment(v);
                scheduleReviewSave({ nextAdjustment: v });
              }}
              placeholder="Prioridad o cambio de sistema para el mes siguiente..."
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
