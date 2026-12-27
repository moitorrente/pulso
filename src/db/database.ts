import Dexie, { type Table } from 'dexie';
import type {
  AppMeta,
  Book,
  DailyEntry,
  Goal,
  Habit,
  ModuleType,
  Note,
  PeriodicReview,
  VisionItem,
} from '../types';
import { addDays, createId, getIsoWeekId, getMonthKey, getTodayKey } from '../utils/dates';

export const CURRENT_SCHEMA_VERSION = 3;

export class PlannerDatabase extends Dexie {
  habits!: Table<Habit, string>;
  dailyEntries!: Table<DailyEntry, string>;
  goals!: Table<Goal, string>;
  notes!: Table<Note, string>;
  reviews!: Table<PeriodicReview, string>;
  books!: Table<Book, string>;
  visionItems!: Table<VisionItem, string>;
  meta!: Table<AppMeta, string>;

  constructor() {
    super('planificador-personal-db');
    this.version(1).stores({
      habits: 'id, active, createdAt',
      dailyEntries: 'date',
      goals: 'id, timeframe, monthKey, status',
      notes: 'id, date, goalId, featured, *tags',
      reviews: 'id, type',
      meta: 'key',
    });
    this.version(2).stores({
      habits: 'id, active, createdAt',
      dailyEntries: 'date',
      goals: 'id, timeframe, monthKey, status',
      notes: 'id, date, goalId, featured, *tags',
      reviews: 'id, type',
      books: 'id, status, rating, createdAt',
      meta: 'key',
    });
    this.version(3).stores({
      habits: 'id, active, createdAt',
      dailyEntries: 'date',
      goals: 'id, timeframe, monthKey, status',
      notes: 'id, date, goalId, featured, *tags',
      reviews: 'id, type',
      books: 'id, status, rating, createdAt',
      visionItems: 'id, category, achieved, createdAt',
      meta: 'key',
    });
  }
}

export const db = new PlannerDatabase();

const DEFAULT_HABITS: Omit<Habit, 'id' | 'createdAt'>[] = [
  { name: 'Leer 20 minutos', icon: 'book', active: true },
  { name: 'Hidratación (8 vasos)', icon: 'droplets', active: true },
  { name: 'Movimiento o paseo', icon: 'activity', active: true },
  { name: 'Planificar el día siguiente', icon: 'compass', active: true },
  { name: 'Desconexión antes de dormir', icon: 'moon', active: true },
];

export function createEmptyDailyEntry(date: string): DailyEntry {
  return {
    date,
    focus: '',
    tasks: [],
    completedHabitIds: [],
    reflection: {
      wentWell: '',
      friction: '',
      keepTomorrow: '',
    },
    modules: {},
  };
}

let initPromise: Promise<void> | null = null;

export function ensureInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = db.transaction('rw', db.meta, db.habits, async () => {
      const existingMeta = await db.meta.get('settings');
      if (!existingMeta) {
        await db.meta.put({
          key: 'settings',
          activeModule: 'sport',
          schemaVersion: CURRENT_SCHEMA_VERSION,
          initialized: true,
        });
      }
      const habitCount = await db.habits.count();
      if (habitCount === 0 && !existingMeta?.initialized) {
        const now = new Date().toISOString();
        await db.habits.bulkAdd(
          DEFAULT_HABITS.map((h) => ({
            ...h,
            id: createId(),
            createdAt: now,
          }))
        );
      }
    });
  }
  return initPromise;
}

export const ALL_MODULES: ModuleType[] = ['sport', 'meals', 'finance'];

export async function toggleEnabledModule(moduleType: ModuleType): Promise<void> {
  const current = await db.meta.get('settings');
  const currentList = current?.enabledModules ?? ALL_MODULES;
  const exists = currentList.includes(moduleType);
  const nextList = exists
    ? currentList.filter((m) => m !== moduleType)
    : [...currentList, moduleType];

  await db.meta.put({
    key: 'settings',
    activeModule: nextList[0] ?? current?.activeModule ?? 'sport',
    enabledModules: nextList,
    schemaVersion: current?.schemaVersion ?? CURRENT_SCHEMA_VERSION,
    lastBackupAt: current?.lastBackupAt,
    initialized: true,
  });
}

export async function loadDemoData(): Promise<void> {
  const today = getTodayKey();
  const currentMonth = getMonthKey(today);
  const nowIso = new Date().toISOString();

  await db.transaction(
    'rw',
    [db.habits, db.dailyEntries, db.goals, db.notes, db.reviews, db.books, db.visionItems, db.meta],
    async () => {
      let habits = await db.habits.where('active').equals(1).toArray();
      if (habits.length === 0) {
        // Dexie boolean indexing fallback
        habits = (await db.habits.toArray()).filter((h) => h.active);
      }
      if (habits.length === 0) {
        habits = DEFAULT_HABITS.map((h) => ({
          ...h,
          id: createId(),
          createdAt: nowIso,
        }));
        await db.habits.bulkPut(habits);
      }

      const habitIds = habits.map((h) => h.id);
      const workouts = [
        { type: 'Fuerza tren superior', mins: 50 },
        { type: 'Carrera suave 6 km', mins: 38 },
        { type: 'Movilidad y core', mins: 25 },
        { type: 'Fuerza pierna', mins: 55 },
        { type: 'Ciclismo / Cardio', mins: 45 },
      ];
      const focuses = [
        'Cerrar bloque de trabajo profundo antes de las 12:00',
        'Revisar objetivos del mes y despejar bandeja',
        'Entrenar por la mañana y cocinar base semanal',
        'Avanzar proyecto personal sin distracciones',
        'Ordenar finanzas y preparar semana siguiente',
      ];
      const mealPlans = [
        'Avena con fruta · Pollo al horno con boniato · Crema de calabacín',
        'Tostadas con aguacate · Ensalada de garbanzos · Salmón con verduras',
        'Yogur con nueces · Lentejas estofadas · Tortilla francesa',
        'Huevos revueltos · Arroz con pavo y brócoli · Ensalada templada',
      ];

      const entries: DailyEntry[] = [];
      for (let i = 13; i >= 0; i--) {
        const dateKey = addDays(today, -i);
        const ratio = ((14 - i) % 5 === 0 ? 0.6 : (14 - i) % 3 === 0 ? 0.8 : 1);
        const takeCount = Math.max(1, Math.round(habitIds.length * ratio));
        const completedHabitIds = habitIds.slice(0, takeCount);
        const hasWorkout = i % 2 === 0;
        const w = workouts[i % workouts.length];
        const mood = ([3, 4, 4, 5, 4, 3, 5][i % 7]) as 1 | 2 | 3 | 4 | 5;
        const energy = ([3, 4, 3, 5, 4, 4, 4][i % 7]) as 1 | 2 | 3 | 4 | 5;

        const transactions =
          i % 2 === 0
            ? [
                {
                  id: createId(),
                  amount: 14.5 + (i % 4) * 6,
                  category: i % 4 === 0 ? 'Supermercado' : 'Café / Comida',
                  kind: 'expense' as const,
                  note: 'Compra del día',
                },
              ]
            : i === 7
              ? [
                  {
                    id: createId(),
                    amount: 240,
                    category: 'Ingreso extra',
                    kind: 'income' as const,
                    note: 'Proyecto puntual',
                  },
                ]
              : [];

        entries.push({
          date: dateKey,
          focus: focuses[i % focuses.length],
          tasks: [
            { id: createId(), text: 'Bloque principal de 90 min', done: i > 0 },
            { id: createId(), text: 'Responder mensajes pendientes', done: i > 1 },
            { id: createId(), text: 'Preparar ropa y agenda de mañana', done: i > 0 },
          ],
          completedHabitIds,
          mood,
          energy,
          reflection: {
            wentWell: 'Mantuve el ritmo en la primera mitad del día.',
            friction: i % 3 === 0 ? 'Demasiadas interrupciones a media tarde.' : 'Poca fricción hoy.',
            keepTomorrow: 'Empezar con la prioridad antes de abrir el correo.',
          },
          modules: {
            sport: hasWorkout ? { workoutType: w.type, durationMinutes: w.mins } : {},
            meals: {
              mealsSummary: mealPlans[i % mealPlans.length],
              waterGlasses: 6 + (i % 3),
              completed: i % 3 !== 0,
            },
            finance: { transactions },
          },
        });
      }
      await db.dailyEntries.bulkPut(entries);

      const goal1Id = createId();
      const goal2Id = createId();
      const goal3Id = createId();

      const goals: Goal[] = [
        {
          id: goal1Id,
          title: 'Completar 12 sesiones de entrenamiento este mes',
          timeframe: 'monthly',
          monthKey: currentMonth,
          status: 'active',
          mode: 'numeric',
          currentValue: 8,
          targetValue: 12,
          unit: 'sesiones',
          createdAt: nowIso,
        },
        {
          id: goal2Id,
          title: 'Organizar sistema personal y finanzas del mes',
          timeframe: 'monthly',
          monthKey: currentMonth,
          status: 'active',
          mode: 'actions',
          actions: [
            { id: createId(), text: 'Revisar suscripciones activas', done: true },
            { id: createId(), text: 'Definir presupuesto semanal', done: true },
            { id: createId(), text: 'Automatizar ahorro mensual', done: false },
          ],
          createdAt: nowIso,
        },
        {
          id: goal3Id,
          title: 'Leer 12 libros durante el año',
          timeframe: 'annual',
          status: 'active',
          mode: 'numeric',
          currentValue: 9,
          targetValue: 12,
          unit: 'libros',
          createdAt: nowIso,
        },
      ];
      await db.goals.bulkPut(goals);

      const notes: Note[] = [
        {
          id: createId(),
          title: 'Aprendizaje sobre energía matinal',
          content:
            'Cuando entreno antes de las 9:00 y dejo el móvil fuera del dormitorio, mi foco en la mañana sube notablemente.',
          date: addDays(today, -2),
          goalId: goal1Id,
          featured: true,
          tags: ['hábitos', 'energía'],
        },
        {
          id: createId(),
          title: 'Ideas para simplificar cenas entre semana',
          content:
            'Dejar preparadas dos bases (verduras asadas y proteína) el domingo ahorra 30 minutos cada noche.',
          date: addDays(today, -5),
          featured: true,
          tags: ['comidas', 'sistema'],
        },
        {
          id: createId(),
          title: 'Revisión de suscripciones',
          content: 'Canceladas dos suscripciones que no usaba desde hace meses (+28 €/mes).',
          date: addDays(today, -8),
          goalId: goal2Id,
          featured: false,
          tags: ['finanzas'],
        },
      ];
      await db.notes.bulkPut(notes);

      const weekId = getIsoWeekId(today);
      await db.reviews.put({
        id: weekId,
        type: 'weekly',
        biggestWin: 'Constancia en los entrenos y 5 días seguidos con foco definido.',
        mainObstacle: 'Desconexión nocturna los días con cenas tardías.',
        nextAdjustment: 'Poner alarma de cierre de pantallas a las 22:30.',
        updatedAt: nowIso,
      });

      const demoBooks: Book[] = [
        {
          id: createId(),
          title: 'Hábitos Atómicos',
          author: 'James Clear',
          status: 'completed',
          rating: 5,
          currentPage: 320,
          totalPages: 320,
          notes: 'Muy práctico para diseñar sistemas diarios sin depender de la fuerza de voluntad.',
          finishedAt: addDays(today, -10),
          createdAt: nowIso,
        },
        {
          id: createId(),
          title: 'Deep Work (Enfócate)',
          author: 'Cal Newport',
          status: 'reading',
          rating: 4,
          currentPage: 145,
          totalPages: 304,
          notes: 'Aplicando bloques de 90 minutos sin notificaciones por la mañana.',
          startedAt: addDays(today, -4),
          createdAt: nowIso,
        },
        {
          id: createId(),
          title: 'Meditaciones',
          author: 'Marco Aurelio',
          status: 'wishlist',
          currentPage: 0,
          totalPages: 240,
          createdAt: nowIso,
        },
      ];
      await db.books.bulkPut(demoBooks);

      const demoVision: VisionItem[] = [
        {
          id: createId(),
          title: 'Media maratón disfrutando cada kilómetro',
          caption: 'Entrenar con constancia 3-4 días por semana, cuidando descanso y fuerza.',
          category: 'Salud',
          horizon: '2027',
          tint: 'sage',
          achieved: false,
          createdAt: nowIso,
        },
        {
          id: createId(),
          title: 'Escapada de otoño por los Pirineos',
          caption: 'Desconectar una semana entera entre montaña, rutas largas y lectura sin prisas.',
          category: 'Viajes',
          horizon: 'Próximo año',
          tint: 'amber',
          achieved: false,
          createdAt: nowIso,
        },
        {
          id: createId(),
          title: 'Fondo de tranquilidad de 6 meses',
          caption: 'Ahorro automático cada principio de mes y gastos conscientes.',
          category: 'Finanzas',
          horizon: 'Largo plazo',
          tint: 'sand',
          achieved: false,
          createdAt: nowIso,
        },
      ];
      await db.visionItems.bulkPut(demoVision);
    }
  );
}
