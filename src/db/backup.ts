import type {
  AppMeta,
  BackupPayload,
  Book,
  DailyEntry,
  Goal,
  Habit,
  Note,
  PeriodicReview,
  VisionItem,
} from '../types';
import { getTodayKey } from '../utils/dates';
import { CURRENT_SCHEMA_VERSION, db } from './database';

export const BACKUP_APP_ID = 'planificador-personal' as const;

export interface BackupSummary {
  habits: number;
  dailyEntries: number;
  goals: number;
  notes: number;
  reviews: number;
  books: number;
  visionItems: number;
  exportedAt: string;
  schemaVersion: number;
}

export type BackupValidationResult =
  | { valid: true; payload: BackupPayload; summary: BackupSummary }
  | { valid: false; error: string };

export async function exportBackupJson(): Promise<{ filename: string; exportedAt: string }> {
  const exportedAt = new Date().toISOString();
  const [habits, dailyEntries, goals, notes, reviews, books, visionItems, meta] = await Promise.all([
    db.habits.toArray(),
    db.dailyEntries.toArray(),
    db.goals.toArray(),
    db.notes.toArray(),
    db.reviews.toArray(),
    db.books.toArray(),
    db.visionItems.toArray(),
    db.meta.toArray(),
  ]);

  const updatedMeta: AppMeta[] =
    meta.length > 0
      ? meta.map((m) => (m.key === 'settings' ? { ...m, lastBackupAt: exportedAt } : m))
      : [
          {
            key: 'settings',
            activeModule: 'sport',
            schemaVersion: CURRENT_SCHEMA_VERSION,
            lastBackupAt: exportedAt,
            initialized: true,
          },
        ];

  const payload: BackupPayload = {
    app: BACKUP_APP_ID,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt,
    data: {
      habits,
      dailyEntries,
      goals,
      notes,
      reviews,
      books,
      visionItems,
      meta: updatedMeta,
    },
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const filename = `planificador-backup-${getTodayKey()}.json`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  await db.meta.put(updatedMeta.find((m) => m.key === 'settings')!);
  return { filename, exportedAt };
}

function normalizeEntry(entry: DailyEntry): DailyEntry {
  const modules = { ...(entry.modules ?? {}) };
  if (entry.customModule) {
    if (entry.customModule.type === 'sport' && !modules.sport) {
      modules.sport = {
        workoutType: entry.customModule.workoutType,
        durationMinutes: entry.customModule.durationMinutes,
      };
    } else if (entry.customModule.type === 'meals' && !modules.meals) {
      modules.meals = {
        mealsSummary: entry.customModule.mealsSummary,
        waterGlasses: entry.customModule.waterGlasses,
      };
    } else if (entry.customModule.type === 'finance' && !modules.finance) {
      modules.finance = {
        transactions: entry.customModule.transactions ?? [],
      };
    }
  }
  return {
    date: String(entry.date),
    focus: typeof entry.focus === 'string' ? entry.focus : '',
    tasks: Array.isArray(entry.tasks) ? entry.tasks : [],
    completedHabitIds: Array.isArray(entry.completedHabitIds) ? entry.completedHabitIds : [],
    mood: entry.mood,
    energy: entry.energy,
    reflection: {
      wentWell: entry.reflection?.wentWell ?? '',
      friction: entry.reflection?.friction ?? '',
      keepTomorrow: entry.reflection?.keepTomorrow ?? '',
    },
    modules,
  };
}

export function validateBackupJson(rawText: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'El archivo no es un JSON válido.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'Estructura JSON inválida.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== BACKUP_APP_ID) {
    return {
      valid: false,
      error: `El archivo no pertenece a "${BACKUP_APP_ID}".`,
    };
  }

  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > CURRENT_SCHEMA_VERSION) {
    return {
      valid: false,
      error: `Versión de esquema no soportada (${String(obj.schemaVersion)}).`,
    };
  }

  const data = obj.data as Record<string, unknown> | undefined;
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Falta el bloque "data" en el archivo de copia.' };
  }

  const requiredTables = ['habits', 'dailyEntries', 'goals', 'notes', 'reviews', 'meta'] as const;
  for (const key of requiredTables) {
    if (!Array.isArray(data[key])) {
      return { valid: false, error: `La tabla "${key}" falta o no es una lista válida.` };
    }
  }

  const habits = data.habits as Habit[];
  const dailyEntries = (data.dailyEntries as DailyEntry[]).map(normalizeEntry);
  const goals = data.goals as Goal[];
  const notes = data.notes as Note[];
  const reviews = data.reviews as PeriodicReview[];
  const books = Array.isArray(data.books) ? (data.books as Book[]) : [];
  const visionItems = Array.isArray(data.visionItems) ? (data.visionItems as VisionItem[]) : [];
  const meta = data.meta as AppMeta[];

  if (habits.some((h) => !h || typeof h.id !== 'string')) {
    return { valid: false, error: 'Hay hábitos sin identificador válido.' };
  }
  if (dailyEntries.some((d) => !d || !/^\d{4}-\d{2}-\d{2}$/.test(d.date))) {
    return { valid: false, error: 'Hay registros diarios con fecha inválida (esperado YYYY-MM-DD).' };
  }
  if (goals.some((g) => !g || typeof g.id !== 'string')) {
    return { valid: false, error: 'Hay metas sin identificador válido.' };
  }
  if (notes.some((n) => !n || typeof n.id !== 'string')) {
    return { valid: false, error: 'Hay notas sin identificador válido.' };
  }
  if (reviews.some((r) => !r || typeof r.id !== 'string')) {
    return { valid: false, error: 'Hay revisiones sin identificador válido.' };
  }
  if (books.some((b) => !b || typeof b.id !== 'string')) {
    return { valid: false, error: 'Hay libros sin identificador válido.' };
  }
  if (visionItems.some((v) => !v || typeof v.id !== 'string')) {
    return { valid: false, error: 'Hay elementos del Vision Board sin identificador válido.' };
  }

  const payload: BackupPayload = {
    app: BACKUP_APP_ID,
    schemaVersion: obj.schemaVersion,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    data: { habits, dailyEntries, goals, notes, reviews, books, visionItems, meta },
  };

  return {
    valid: true,
    payload,
    summary: {
      habits: habits.length,
      dailyEntries: dailyEntries.length,
      goals: goals.length,
      notes: notes.length,
      reviews: reviews.length,
      books: books.length,
      visionItems: visionItems.length,
      exportedAt: payload.exportedAt,
      schemaVersion: payload.schemaVersion,
    },
  };
}

export async function importBackup(
  payload: BackupPayload,
  mode: 'merge' | 'replace'
): Promise<void> {
  await db.transaction(
    'rw',
    [db.habits, db.dailyEntries, db.goals, db.notes, db.reviews, db.books, db.visionItems, db.meta],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.habits.clear(),
          db.dailyEntries.clear(),
          db.goals.clear(),
          db.notes.clear(),
          db.reviews.clear(),
          db.books.clear(),
          db.visionItems.clear(),
          db.meta.clear(),
        ]);
      }

      const {
        habits,
        dailyEntries,
        goals,
        notes,
        reviews,
        books = [],
        visionItems = [],
        meta,
      } = payload.data;

      if (habits.length > 0) await db.habits.bulkPut(habits);
      if (dailyEntries.length > 0) await db.dailyEntries.bulkPut(dailyEntries);
      if (goals.length > 0) await db.goals.bulkPut(goals);
      if (notes.length > 0) await db.notes.bulkPut(notes);
      if (reviews.length > 0) await db.reviews.bulkPut(reviews);
      if (books.length > 0) await db.books.bulkPut(books);
      if (visionItems.length > 0) await db.visionItems.bulkPut(visionItems);

      if (meta.length > 0) {
        const settings = meta.find((m) => m.key === 'settings');
        if (settings) {
          await db.meta.put({ ...settings, initialized: true });
        }
      } else if (mode === 'replace') {
        await db.meta.put({
          key: 'settings',
          activeModule: 'sport',
          schemaVersion: CURRENT_SCHEMA_VERSION,
          initialized: true,
        });
      }
    }
  );
}

export function isBackupOverdue(lastBackupAt?: string): boolean {
  if (!lastBackupAt) return true;
  const last = new Date(lastBackupAt).getTime();
  if (Number.isNaN(last)) return true;
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  return Date.now() - last > sevenDaysMs;
}
