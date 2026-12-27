import type {
  DailyEntry,
  FinanceModuleData,
  Goal,
  Habit,
  MealsModuleData,
  ModuleType,
  SportModuleData,
} from '../types';

export function getSportData(entry?: DailyEntry): SportModuleData {
  if (!entry) return {};
  if (entry.modules?.sport) return entry.modules.sport;
  if (entry.customModule?.type === 'sport') {
    return {
      workoutType: entry.customModule.workoutType,
      durationMinutes: entry.customModule.durationMinutes,
    };
  }
  return {};
}

export function getMealsData(entry?: DailyEntry): MealsModuleData {
  if (!entry) return {};
  if (entry.modules?.meals) return entry.modules.meals;
  if (entry.customModule?.type === 'meals') {
    return {
      mealsSummary: entry.customModule.mealsSummary,
      waterGlasses: entry.customModule.waterGlasses,
    };
  }
  return {};
}

export function getFinanceData(entry?: DailyEntry): FinanceModuleData {
  if (!entry) return {};
  if (entry.modules?.finance) return entry.modules.finance;
  if (entry.customModule?.type === 'finance') {
    return {
      transactions: entry.customModule.transactions ?? [],
    };
  }
  return {};
}

export function calcDailyHabitPercent(
  entry: DailyEntry | undefined,
  activeHabits: Habit[]
): number {
  if (!entry || activeHabits.length === 0) return 0;
  const activeIds = new Set(activeHabits.map((h) => h.id));
  const completedActive = entry.completedHabitIds.filter((id) => activeIds.has(id)).length;
  const raw = Math.round((completedActive / activeHabits.length) * 100);
  return Math.min(100, Math.max(0, raw));
}

export function calcAverageHabitPercent(
  entries: DailyEntry[],
  activeHabits: Habit[]
): number {
  if (entries.length === 0 || activeHabits.length === 0) return 0;
  const sum = entries.reduce((acc, entry) => acc + calcDailyHabitPercent(entry, activeHabits), 0);
  return Math.round(sum / entries.length);
}

export function calcAverageMoodEnergy(entries: DailyEntry[]): {
  avgMood: number | null;
  avgEnergy: number | null;
} {
  const moods = entries.map((e) => e.mood).filter((v): v is 1 | 2 | 3 | 4 | 5 => typeof v === 'number');
  const energies = entries
    .map((e) => e.energy)
    .filter((v): v is 1 | 2 | 3 | 4 | 5 => typeof v === 'number');

  const avgMood =
    moods.length > 0 ? Number((moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1)) : null;
  const avgEnergy =
    energies.length > 0
      ? Number((energies.reduce((a, b) => a + b, 0) / energies.length).toFixed(1))
      : null;

  return { avgMood, avgEnergy };
}

export function calcGoalProgress(goal: Goal): number {
  if (goal.mode === 'actions') {
    const actions = goal.actions ?? [];
    if (actions.length === 0) return 0;
    const done = actions.filter((a) => a.done).length;
    return Math.round((done / actions.length) * 100);
  }
  const target = goal.targetValue ?? 0;
  const current = goal.currentValue ?? 0;
  if (target <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((current / target) * 100)));
}

export interface SportSummary {
  sessions: number;
  totalMinutes: number;
}

export interface MealsSummary {
  plannedDays: number;
  completedDays: number;
  totalWater: number;
}

export interface FinanceSummary {
  income: number;
  expense: number;
  net: number;
  count: number;
}

export function calcSportSummary(entries: DailyEntry[]): SportSummary {
  let sessions = 0;
  let totalMinutes = 0;
  for (const entry of entries) {
    const sport = getSportData(entry);
    const mins = sport.durationMinutes ?? 0;
    const hasWorkout = Boolean(sport.workoutType?.trim()) || mins > 0;
    if (hasWorkout) {
      sessions += 1;
      totalMinutes += mins;
    }
  }
  return { sessions, totalMinutes };
}

export function calcMealsSummary(entries: DailyEntry[]): MealsSummary {
  let plannedDays = 0;
  let completedDays = 0;
  let totalWater = 0;
  for (const entry of entries) {
    const meals = getMealsData(entry);
    const hasSummary = Boolean(meals.mealsSummary?.trim());
    const water = meals.waterGlasses ?? 0;
    if (hasSummary || water > 0 || meals.completed) {
      plannedDays += 1;
    }
    if (meals.completed || (hasSummary && water >= 6)) {
      completedDays += 1;
    }
    totalWater += water;
  }
  return { plannedDays, completedDays, totalWater };
}

export function calcFinanceSummary(entries: DailyEntry[]): FinanceSummary {
  let income = 0;
  let expense = 0;
  let count = 0;
  for (const entry of entries) {
    const txs = getFinanceData(entry).transactions ?? [];
    for (const tx of txs) {
      count += 1;
      if (tx.kind === 'income') income += tx.amount;
      else expense += tx.amount;
    }
  }
  return {
    income: Number(income.toFixed(2)),
    expense: Number(expense.toFixed(2)),
    net: Number((income - expense).toFixed(2)),
    count,
  };
}

export function getModuleLabel(moduleType: ModuleType): string {
  switch (moduleType) {
    case 'sport':
      return 'Deporte y Entrenos';
    case 'meals':
      return 'Comidas y Nutrición';
    case 'finance':
      return 'Finanzas';
  }
}

export function formatCurrencyEs(amount: number): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(amount);
}
