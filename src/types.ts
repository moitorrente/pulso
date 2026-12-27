export type ModuleType = 'sport' | 'meals' | 'finance';

export type NavTab =
  | 'today'
  | 'week'
  | 'month'
  | 'goals'
  | 'notes'
  | 'books'
  | 'vision'
  | 'settings';

export interface Habit {
  id: string;
  name: string;
  icon?: string;
  active: boolean;
  createdAt: string; // ISO date
}

export interface DailyTask {
  id: string;
  text: string;
  done: boolean;
}

export interface FinanceTransaction {
  id: string;
  amount: number;
  category: string;
  kind: 'income' | 'expense';
  note?: string;
}

export interface SportModuleData {
  workoutType?: string;
  durationMinutes?: number;
}

export interface MealsModuleData {
  mealsSummary?: string;
  waterGlasses?: number;
  completed?: boolean;
}

export interface FinanceModuleData {
  transactions?: FinanceTransaction[];
}

export interface DailyModules {
  sport?: SportModuleData;
  meals?: MealsModuleData;
  finance?: FinanceModuleData;
}

export interface LegacyCustomModule {
  type: ModuleType;
  workoutType?: string;
  durationMinutes?: number;
  mealsSummary?: string;
  waterGlasses?: number;
  transactions?: FinanceTransaction[];
}

export interface DailyEntry {
  date: string; // "YYYY-MM-DD" (primary key)
  focus: string;
  tasks: DailyTask[];
  completedHabitIds: string[];
  mood?: 1 | 2 | 3 | 4 | 5;
  energy?: 1 | 2 | 3 | 4 | 5;
  reflection: {
    wentWell: string;
    friction: string;
    keepTomorrow: string;
  };
  modules?: DailyModules;
  customModule?: LegacyCustomModule;
}

export interface GoalAction {
  id: string;
  text: string;
  done: boolean;
}

export interface Goal {
  id: string;
  title: string;
  timeframe: 'monthly' | 'quarterly' | 'annual';
  monthKey?: string; // e.g. "2026-12"
  status: 'active' | 'completed' | 'paused';
  mode: 'actions' | 'numeric';
  actions?: GoalAction[];
  currentValue?: number;
  targetValue?: number;
  unit?: string;
  createdAt?: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  date: string; // "YYYY-MM-DD"
  goalId?: string;
  featured: boolean;
  tags: string[];
}

export interface PeriodicReview {
  id: string; // "W-2026-52" or "M-2026-12"
  type: 'weekly' | 'monthly';
  biggestWin: string;
  mainObstacle: string;
  nextAdjustment: string;
  updatedAt: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  status: 'reading' | 'completed' | 'wishlist';
  rating?: 1 | 2 | 3 | 4 | 5;
  currentPage?: number;
  totalPages?: number;
  notes?: string;
  startedAt?: string; // "YYYY-MM-DD"
  finishedAt?: string; // "YYYY-MM-DD"
  createdAt: string; // ISO timestamp
}

export type VisionTint = 'sage' | 'sand' | 'terracotta' | 'slate' | 'amber';

export interface VisionItem {
  id: string;
  title: string;
  caption?: string;
  category: string;
  horizon?: string;
  imageDataUrl?: string;
  tint?: VisionTint;
  achieved?: boolean;
  createdAt: string;
}

export interface AppMeta {
  key: 'settings';
  activeModule: ModuleType;
  enabledModules?: ModuleType[];
  schemaVersion: number;
  lastBackupAt?: string;
  initialized?: boolean;
}

export interface BackupPayload {
  app: 'planificador-personal';
  schemaVersion: number;
  exportedAt: string;
  data: {
    habits: Habit[];
    dailyEntries: DailyEntry[];
    goals: Goal[];
    notes: Note[];
    reviews: PeriodicReview[];
    books?: Book[];
    visionItems?: VisionItem[];
    meta: AppMeta[];
  };
}
