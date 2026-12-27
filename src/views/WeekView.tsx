import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Smile,
  Target,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { db } from '../db/database';
import type { ModuleType, PeriodicReview } from '../types';
import {
  addDays,
  formatWeekRangeEs,
  getIsoWeekId,
  getMondayOfWeek,
  getShortWeekday,
  getTodayKey,
  getWeekDates,
} from '../utils/dates';
import {
  calcAverageHabitPercent,
  calcAverageMoodEnergy,
  calcDailyHabitPercent,
  calcFinanceSummary,
  calcGoalProgress,
  calcMealsSummary,
  calcSportSummary,
  formatCurrencyEs,
} from '../utils/metrics';

interface WeekViewProps {
  enabledModules: ModuleType[];
  onJumpToDay: (dateKey: string) => void;
  onOpenLibrary: () => void;
}

export function WeekView({ enabledModules, onJumpToDay, onOpenLibrary }: WeekViewProps) {
  const todayKey = getTodayKey();
  const [weekRefDate, setWeekRefDate] = useState(() => getMondayOfWeek(todayKey));
  const [showMoodEnergy, setShowMoodEnergy] = useState(false);

  const weekDates = getWeekDates(weekRefDate);
  const weekId = getIsoWeekId(weekRefDate);
  const isCurrentWeek = weekRefDate === getMondayOfWeek(todayKey);

  const habits = useLiveQuery(() => db.habits.toArray(), [], []);
  const activeHabits = habits.filter((h) => h.active);

  const weekEntries = useLiveQuery(
    () => db.dailyEntries.where('date').anyOf(weekDates).toArray(),
    [weekRefDate],
    []
  );

  const goals = useLiveQuery(() => db.goals.toArray(), [], []);
  const activeGoals = goals.filter((g) => g.status === 'active');

  const review = useLiveQuery(() => db.reviews.get(weekId), [weekId], undefined);

  const [biggestWin, setBiggestWin] = useState('');
  const [mainObstacle, setMainObstacle] = useState('');
  const [nextAdjustment, setNextAdjustment] = useState('');
  const hydratedIdRef = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (hydratedIdRef.current !== weekId || review) {
      setBiggestWin(review?.biggestWin ?? '');
      setMainObstacle(review?.mainObstacle ?? '');
      setNextAdjustment(review?.nextAdjustment ?? '');
      hydratedIdRef.current = weekId;
    }
  }, [weekId, review?.id]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleReviewSave = (patch: Partial<PeriodicReview>) => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(async () => {
      const existing = await db.reviews.get(weekId);
      await db.reviews.put({
        id: weekId,
        type: 'weekly',
        biggestWin: patch.biggestWin ?? existing?.biggestWin ?? '',
        mainObstacle: patch.mainObstacle ?? existing?.mainObstacle ?? '',
        nextAdjustment: patch.nextAdjustment ?? existing?.nextAdjustment ?? '',
        updatedAt: new Date().toISOString(),
      });
    }, 320);
  };

  const entryByDate = new Map(weekEntries.map((e) => [e.date, e]));

  const chartData = weekDates.map((dateKey) => {
    const entry = entryByDate.get(dateKey);
    return {
      dateKey,
      day: getShortWeekday(dateKey),
      habits: entry ? calcDailyHabitPercent(entry, activeHabits) : null,
      mood: entry?.mood ?? null,
      energy: entry?.energy ?? null,
    };
  });

  const avgHabits = calcAverageHabitPercent(weekEntries, activeHabits);
  const { avgMood, avgEnergy } = calcAverageMoodEnergy(weekEntries);
  const sportSummary = calcSportSummary(weekEntries);
  const mealsSummary = calcMealsSummary(weekEntries);
  const financeSummary = calcFinanceSummary(weekEntries);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-sage-700 uppercase dark:text-sage-400">
            Semana · {weekId}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-ink dark:text-stone-100">
            {formatWeekRangeEs(weekDates)}
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWeekRefDate((d) => addDays(d, -7))}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-300"
            aria-label="Semana anterior"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setWeekRefDate(getMondayOfWeek(todayKey))}
            disabled={isCurrentWeek}
            className={`min-h-[44px] rounded-xl border px-4 text-sm font-medium ${
              isCurrentWeek
                ? 'border-sage-200 bg-sage-50 text-sage-700 dark:border-sage-800 dark:bg-sage-950/60 dark:text-sage-300'
                : 'border-line bg-surface text-ink hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-200'
            }`}
          >
            Actual
          </button>
          <button
            type="button"
            onClick={() => setWeekRefDate((d) => addDays(d, 7))}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-300"
            aria-label="Semana siguiente"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted dark:text-stone-400">
            <span>Media de hábitos</span>
            <TrendingUp className="h-4 w-4 text-sage-600 dark:text-sage-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-ink dark:text-stone-100">
            {avgHabits}%
          </div>
          <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
            {weekEntries.length} de 7 días registrados
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted dark:text-stone-400">
            <span>Ánimo y Energía</span>
            <Smile className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-3 text-xl font-semibold tabular-nums text-ink dark:text-stone-100">
            <span>{avgMood !== null ? `${avgMood}/5` : '—'}</span>
            <span className="text-sm font-normal text-ink-muted dark:text-stone-400">ánimo</span>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
            Energía media: {avgEnergy !== null ? `${avgEnergy}/5` : 'Sin datos'}
          </p>
        </div>
      </section>

      {enabledModules.length > 0 && (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {enabledModules.includes('sport') && (
            <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted dark:text-stone-400">
                <span>Deporte</span>
                <Dumbbell className="h-4 w-4 text-sage-600 dark:text-sage-400" />
              </div>
              <div className="mt-2 text-2xl font-semibold tabular-nums text-ink dark:text-stone-100">
                {sportSummary.sessions}{' '}
                <span className="text-sm font-normal text-ink-muted dark:text-stone-400">
                  {sportSummary.sessions === 1 ? 'sesión' : 'sesiones'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
                {sportSummary.totalMinutes} minutos acumulados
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
                Cumplidos / planif. · {mealsSummary.totalWater} vasos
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
      )}

      {/* Weekly Line Chart */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-ink dark:text-stone-100">
              Evolución de hábitos (Lun – Dom)
            </h2>
            <p className="text-xs text-ink-muted dark:text-stone-400">
              Pulsa un día debajo para abrir su registro diario.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMoodEnergy((v) => !v)}
            className={`min-h-[38px] rounded-xl border px-3 text-xs font-medium transition-colors ${
              showMoodEnergy
                ? 'border-amber-400/70 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-200'
                : 'border-line bg-paper text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-300'
            }`}
          >
            {showMoodEnergy ? 'Ocultar ánimo y energía' : '+ Ánimo y energía'}
          </button>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: showMoodEnergy ? 8 : 16, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,113,108,0.18)" />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 12, fill: '#78716c' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: '#78716c' }}
                tickFormatter={(v) => `${v}%`}
                axisLine={false}
                tickLine={false}
              />
              {showMoodEnergy && (
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  tick={{ fontSize: 11, fill: '#d97706' }}
                  axisLine={false}
                  tickLine={false}
                />
              )}
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid rgba(120,113,108,0.25)',
                  fontSize: '12px',
                }}
                formatter={(value, name) => {
                  if (value === null || value === undefined) return ['Sin registro', String(name)];
                  if (name === 'habits') return [`${value}%`, 'Hábitos'];
                  if (name === 'mood') return [`${value}/5`, 'Ánimo'];
                  return [`${value}/5`, 'Energía'];
                }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="habits"
                name="habits"
                stroke="var(--color-sage-600)"
                strokeWidth={2.5}
                dot={{ r: 4, fill: 'var(--color-sage-600)', strokeWidth: 0 }}
                activeDot={{ r: 6 }}
                connectNulls
              />
              {showMoodEnergy && (
                <>
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="mood"
                    name="mood"
                    stroke="#d97706"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 3, fill: '#d97706', strokeWidth: 0 }}
                    connectNulls
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="energy"
                    name="energy"
                    stroke="#0284c7"
                    strokeWidth={2}
                    strokeDasharray="2 3"
                    dot={{ r: 3, fill: '#0284c7', strokeWidth: 0 }}
                    connectNulls
                  />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Quick day pills */}
        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {chartData.map((d) => (
            <button
              key={d.dateKey}
              type="button"
              onClick={() => onJumpToDay(d.dateKey)}
              className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border text-xs transition-colors ${
                d.dateKey === todayKey
                  ? 'border-sage-500 bg-sage-50 font-semibold text-sage-800 dark:border-sage-500 dark:bg-sage-900/40 dark:text-sage-200'
                  : 'border-line bg-paper text-ink-muted hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-300'
              }`}
            >
              <span>{d.day}</span>
              <span className="text-[10px] tabular-nums opacity-80">
                {d.habits !== null ? `${d.habits}%` : '—'}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Compact Active Goals */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-sage-600 dark:text-sage-400" />
            <h2 className="text-base font-semibold text-ink dark:text-stone-100">
              Metas activas
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="text-xs font-medium text-sage-700 hover:underline dark:text-sage-400"
          >
            Gestionar metas
          </button>
        </div>

        {activeGoals.length === 0 ? (
          <p className="text-sm text-ink-muted dark:text-stone-400">
            No tienes metas activas todavía. Crea una desde Metas y Notas.
          </p>
        ) : (
          <div className="space-y-3">
            {activeGoals.slice(0, 5).map((goal) => {
              const pct = calcGoalProgress(goal);
              return (
                <div key={goal.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium text-ink dark:text-stone-100">
                      {goal.title}
                    </span>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-sage-700 dark:text-sage-400">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted dark:bg-charcoal-muted">
                    <div
                      className="h-full rounded-full bg-sage-600 transition-all dark:bg-sage-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Weekly Review */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <h2 className="mb-1 text-base font-semibold text-ink dark:text-stone-100">
          Revisión semanal
        </h2>
        <p className="mb-4 text-xs text-ink-muted dark:text-stone-400">
          Se guarda automáticamente para la semana {weekId}.
        </p>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Mayor avance
            </label>
            <textarea
              rows={2}
              value={biggestWin}
              onChange={(e) => {
                const v = e.target.value;
                setBiggestWin(v);
                scheduleReviewSave({ biggestWin: v });
              }}
              placeholder="¿Qué logro o progreso destacas esta semana?"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Hábito más difícil y causa
            </label>
            <textarea
              rows={2}
              value={mainObstacle}
              onChange={(e) => {
                const v = e.target.value;
                setMainObstacle(v);
                scheduleReviewSave({ mainObstacle: v });
              }}
              placeholder="¿Qué costó más mantener y por qué?"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted dark:text-stone-400">
              Ajuste para la próxima semana
            </label>
            <textarea
              rows={2}
              value={nextAdjustment}
              onChange={(e) => {
                const v = e.target.value;
                setNextAdjustment(v);
                scheduleReviewSave({ nextAdjustment: v });
              }}
              placeholder="Un cambio concreto y realista para la semana que entra..."
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
