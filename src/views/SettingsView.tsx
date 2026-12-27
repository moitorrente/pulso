import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  Archive,
  Check,
  Database,
  Download,
  Dumbbell,
  HardDrive,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Utensils,
  Wallet,
} from 'lucide-react';
import {
  exportBackupJson,
  importBackup,
  isBackupOverdue,
  validateBackupJson,
  type BackupSummary,
} from '../db/backup';
import { db, loadDemoData, toggleEnabledModule } from '../db/database';
import { formatBytes, getStorageStatus, type StorageStatus } from '../db/storage';
import { PALETTES, type PaletteId, type Theme } from '../hooks/useTheme';
import type { BackupPayload, Habit, ModuleType } from '../types';
import { createId, formatTimestampEs } from '../utils/dates';

interface SettingsViewProps {
  enabledModules: ModuleType[];
  lastBackupAt?: string;
  theme: Theme;
  onToggleTheme: () => void;
  palette: PaletteId;
  onSelectPalette: (palette: PaletteId) => void;
}

const MODULE_OPTIONS: {
  id: ModuleType;
  title: string;
  desc: string;
  icon: typeof Dumbbell;
}[] = [
  {
    id: 'sport',
    title: 'Deporte y Entrenos',
    desc: 'Tipo de sesión, minutos y totales semanales/mensuales.',
    icon: Dumbbell,
  },
  {
    id: 'meals',
    title: 'Comidas y Nutrición',
    desc: 'Resumen diario de comidas, vasos de agua y cumplimiento.',
    icon: Utensils,
  },
  {
    id: 'finance',
    title: 'Finanzas',
    desc: 'Ingresos, gastos y balance neto automático por período.',
    icon: Wallet,
  },
];

export function SettingsView({
  enabledModules,
  lastBackupAt,
  theme,
  onToggleTheme,
  palette,
  onSelectPalette,
}: SettingsViewProps) {
  const habits = useLiveQuery(() => db.habits.orderBy('createdAt').toArray(), [], []);
  const activeHabits = habits.filter((h) => h.active);
  const archivedHabits = habits.filter((h) => !h.active);

  const [newHabitName, setNewHabitName] = useState('');
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [editingHabitName, setEditingHabitName] = useState('');

  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const [pendingImport, setPendingImport] = useState<{
    payload: BackupPayload;
    summary: BackupSummary;
  } | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void getStorageStatus(false).then(setStorage);
  }, []);

  const showFeedback = (kind: 'ok' | 'error', text: string) => {
    setFeedback({ kind, text });
  };

  const handleAddHabit = async (e: FormEvent) => {
    e.preventDefault();
    const name = newHabitName.trim();
    if (!name) return;
    setNewHabitName('');
    await db.habits.add({
      id: createId(),
      name,
      active: true,
      createdAt: new Date().toISOString(),
    });
  };

  const saveRename = async (habit: Habit) => {
    const trimmed = editingHabitName.trim();
    if (trimmed) {
      await db.habits.put({ ...habit, name: trimmed });
    }
    setEditingHabitId(null);
  };

  const toggleArchiveHabit = async (habit: Habit) => {
    await db.habits.put({ ...habit, active: !habit.active });
  };

  const deleteHabit = async (id: string) => {
    await db.habits.delete(id);
  };

  const handleExport = async () => {
    try {
      const { filename } = await exportBackupJson();
      showFeedback('ok', `Copia exportada correctamente (${filename}).`);
    } catch {
      showFeedback('error', 'No se pudo generar el archivo de copia de seguridad.');
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = validateBackupJson(text);
      if (!result.valid) {
        setPendingImport(null);
        showFeedback('error', result.error);
        return;
      }
      setConfirmReplace(false);
      setPendingImport({ payload: result.payload, summary: result.summary });
      setFeedback(null);
    } catch {
      showFeedback('error', 'No se pudo leer el archivo seleccionado.');
    }
  };

  const executeImport = async (mode: 'merge' | 'replace') => {
    if (!pendingImport) return;
    try {
      await importBackup(pendingImport.payload, mode);
      setPendingImport(null);
      setConfirmReplace(false);
      showFeedback(
        'ok',
        mode === 'merge'
          ? 'Datos fusionados correctamente con tu base local.'
          : 'Base de datos restaurada completamente desde el backup.'
      );
      void getStorageStatus(false).then(setStorage);
    } catch {
      showFeedback('error', 'Error al importar la copia de seguridad.');
    }
  };

  const handleRequestPersist = async () => {
    const status = await getStorageStatus(true);
    setStorage(status);
    showFeedback(
      status.persisted ? 'ok' : 'error',
      status.persisted
        ? 'Almacenamiento persistente activado por el navegador.'
        : 'El navegador no concedió persistencia automática todavía (suele concederse al instalar la PWA).'
    );
  };

  const handleLoadDemo = async () => {
    await loadDemoData();
    showFeedback('ok', 'Datos de prueba cargados (últimos 14 días, metas, notas y revisión).');
    void getStorageStatus(false).then(setStorage);
  };

  const overdue = isBackupOverdue(lastBackupAt);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium tracking-wide text-sage-700 uppercase dark:text-sage-400">
          Configuración local
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-ink dark:text-stone-100">
          Ajustes
        </h1>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm ${
            feedback.kind === 'ok'
              ? 'border-sage-300 bg-sage-50 text-sage-900 dark:border-sage-700 dark:bg-sage-950/60 dark:text-sage-200'
              : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Appearance & Color Palettes */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink dark:text-stone-100">
              <Palette className="h-5 w-5 text-sage-600 dark:text-sage-400" />
              Apariencia y paleta de color
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
              Todas las paletas funcionan en modo claro y modo oscuro.
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex min-h-[40px] items-center gap-2 rounded-xl border border-line bg-paper px-3.5 text-xs font-medium text-ink hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-200"
          >
            {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            {theme === 'dark' ? 'Modo oscuro' : 'Modo claro'}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {PALETTES.map((opt) => {
            const selected = palette === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectPalette(opt.id)}
                className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition-colors ${
                  selected
                    ? 'border-sage-600 bg-sage-50/90 dark:border-sage-400 dark:bg-sage-900/35'
                    : 'border-line bg-paper/70 hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal/70 dark:hover:bg-charcoal-muted'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {opt.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="h-5 w-5 rounded-full border border-black/15 shadow-2xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {selected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sage-600 text-white dark:bg-sage-500">
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-ink dark:text-stone-100">
                  {opt.name}
                </span>
                <span className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
                  {opt.vibe}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Visible Modules Selector */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <h2 className="text-base font-semibold text-ink dark:text-stone-100">
          Secciones visibles en Hoy, Semana y Mes
        </h2>
        <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
          Los tres módulos se muestran juntos por defecto. Puedes ocultar cualquiera sin perder sus datos.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {MODULE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = enabledModules.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => void toggleEnabledModule(opt.id)}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                  selected
                    ? 'border-sage-600 bg-sage-50/90 dark:border-sage-500 dark:bg-sage-900/35'
                    : 'border-line bg-paper/70 opacity-75 hover:opacity-100 dark:border-charcoal-line dark:bg-charcoal/70'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <Icon
                    className={`h-5 w-5 ${
                      selected
                        ? 'text-sage-700 dark:text-sage-400'
                        : 'text-ink-muted dark:text-stone-400'
                    }`}
                  />
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      selected
                        ? 'bg-sage-600 text-white dark:bg-sage-500'
                        : 'bg-surface-muted text-ink-muted dark:bg-charcoal-muted dark:text-stone-400'
                    }`}
                  >
                    {selected ? 'Visible' : 'Oculto'}
                  </span>
                </div>
                <span className="mt-2.5 text-sm font-semibold text-ink dark:text-stone-100">
                  {opt.title}
                </span>
                <span className="mt-1 text-xs text-ink-muted dark:text-stone-400">{opt.desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Habits Management */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-ink dark:text-stone-100">
              Hábitos activos ({activeHabits.length})
            </h2>
            <p className="text-xs text-ink-muted dark:text-stone-400">
              Recomendado: entre 5 y 7 hábitos activos para mantener foco.
            </p>
          </div>
        </div>

        {activeHabits.length > 7 && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Tienes {activeHabits.length} hábitos activos. Superar 7 suele reducir la consistencia;
              considera archivar alguno temporalmente.
            </span>
          </div>
        )}

        <form onSubmit={handleAddHabit} className="mt-4 flex gap-2">
          <input
            type="text"
            value={newHabitName}
            onChange={(e) => setNewHabitName(e.target.value)}
            placeholder="Nuevo hábito diario..."
            className="min-h-[44px] flex-1 rounded-xl border border-line bg-paper px-3.5 text-sm text-ink outline-none focus:border-sage-500 dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100"
          />
          <button
            type="submit"
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sage-600 px-4 text-sm font-medium text-white hover:bg-sage-700 dark:bg-sage-500"
          >
            <Plus className="h-4 w-4" />
            Añadir
          </button>
        </form>

        <ul className="mt-4 space-y-2">
          {activeHabits.map((habit) => (
            <li
              key={habit.id}
              className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-line/80 bg-paper/70 px-3.5 py-2 dark:border-charcoal-line/80 dark:bg-charcoal/70"
            >
              {editingHabitId === habit.id ? (
                <div className="flex flex-1 items-center gap-2">
                  <input
                    type="text"
                    value={editingHabitName}
                    onChange={(e) => setEditingHabitName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void saveRename(habit);
                      if (e.key === 'Escape') setEditingHabitId(null);
                    }}
                    autoFocus
                    className="min-h-[36px] flex-1 rounded-lg border border-sage-500 bg-surface px-2.5 text-sm text-ink outline-none dark:bg-charcoal-card dark:text-stone-100"
                  />
                  <button
                    type="button"
                    onClick={() => void saveRename(habit)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-sage-600 text-white"
                    aria-label="Guardar nombre"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingHabitId(habit.id);
                      setEditingHabitName(habit.name);
                    }}
                    className="flex-1 text-left text-sm font-medium text-ink hover:text-sage-700 dark:text-stone-100 dark:hover:text-sage-400"
                    title="Pulsa para renombrar"
                  >
                    {habit.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleArchiveHabit(habit)}
                    className="flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs text-ink-muted hover:bg-surface-muted dark:text-stone-400 dark:hover:bg-charcoal-muted"
                    title="Archivar hábito"
                  >
                    <Archive className="h-4 w-4" />
                    <span className="hidden sm:inline">Archivar</span>
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>

        {archivedHabits.length > 0 && (
          <div className="mt-5 border-t border-line pt-4 dark:border-charcoal-line">
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-ink-muted uppercase dark:text-stone-400">
              Archivados ({archivedHabits.length})
            </h3>
            <ul className="space-y-1.5">
              {archivedHabits.map((habit) => (
                <li
                  key={habit.id}
                  className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-line/60 bg-paper/40 px-3.5 py-1.5 text-sm text-ink-muted dark:border-charcoal-line/60 dark:bg-charcoal/40 dark:text-stone-400"
                >
                  <span className="truncate line-through">{habit.name}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void toggleArchiveHabit(habit)}
                      className="flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs hover:bg-surface-muted dark:hover:bg-charcoal-muted"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restaurar
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteHabit(habit.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg hover:text-red-600 dark:hover:text-red-400"
                      aria-label="Eliminar hábito definitivamente"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* JSON Backup & Local Storage */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-sage-600 dark:text-sage-400" />
          <h2 className="text-base font-semibold text-ink dark:text-stone-100">
            Copia de seguridad y datos locales
          </h2>
        </div>
        <p className="mt-1 text-xs text-ink-muted dark:text-stone-400">
          Todos tus datos viven en IndexedDB en este dispositivo. Exporta un JSON periódicamente
          para tener respaldo en la nube o moverlo a otro dispositivo.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-paper/70 px-4 py-3 text-sm dark:border-charcoal-line dark:bg-charcoal/70">
          <div>
            <div className="text-xs text-ink-muted dark:text-stone-400">Última copia exportada</div>
            <div className="font-medium text-ink dark:text-stone-100">
              {formatTimestampEs(lastBackupAt)}
            </div>
          </div>
          {overdue && (
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
              Recomendado exportar (&gt;7 días)
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="flex min-h-[44px] items-center gap-2 rounded-xl bg-sage-600 px-4 text-sm font-medium text-white hover:bg-sage-700 dark:bg-sage-500"
          >
            <Download className="h-4 w-4" />
            Exportar backup JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-paper px-4 text-sm font-medium text-ink hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal dark:text-stone-100 dark:hover:bg-charcoal-muted"
          >
            <Upload className="h-4 w-4" />
            Importar backup JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
        </div>

        {/* Import Validation Summary & Mode Picker */}
        {pendingImport && (
          <div className="mt-4 space-y-3 rounded-2xl border border-sage-300 bg-sage-50/70 p-4 dark:border-sage-800 dark:bg-sage-950/40">
            <div>
              <h3 className="text-sm font-semibold text-ink dark:text-stone-100">
                Backup válido listo para importar
              </h3>
              <p className="text-xs text-ink-muted dark:text-stone-400">
                Exportado el {formatTimestampEs(pendingImport.summary.exportedAt)} · Esquema v
                {pendingImport.summary.schemaVersion}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-surface px-2.5 py-2 dark:bg-charcoal-card">
                <div className="text-ink-muted dark:text-stone-400">Hábitos</div>
                <div className="font-semibold">{pendingImport.summary.habits}</div>
              </div>
              <div className="rounded-lg bg-surface px-2.5 py-2 dark:bg-charcoal-card">
                <div className="text-ink-muted dark:text-stone-400">Días</div>
                <div className="font-semibold">{pendingImport.summary.dailyEntries}</div>
              </div>
              <div className="rounded-lg bg-surface px-2.5 py-2 dark:bg-charcoal-card">
                <div className="text-ink-muted dark:text-stone-400">Metas</div>
                <div className="font-semibold">{pendingImport.summary.goals}</div>
              </div>
              <div className="rounded-lg bg-surface px-2.5 py-2 dark:bg-charcoal-card">
                <div className="text-ink-muted dark:text-stone-400">Notas</div>
                <div className="font-semibold">{pendingImport.summary.notes}</div>
              </div>
              <div className="rounded-lg bg-surface px-2.5 py-2 dark:bg-charcoal-card">
                <div className="text-ink-muted dark:text-stone-400">Libros</div>
                <div className="font-semibold">{pendingImport.summary.books}</div>
              </div>
              <div className="rounded-lg bg-surface px-2.5 py-2 dark:bg-charcoal-card">
                <div className="text-ink-muted dark:text-stone-400">Vision</div>
                <div className="font-semibold">{pendingImport.summary.visionItems}</div>
              </div>
              <div className="rounded-lg bg-surface px-2.5 py-2 dark:bg-charcoal-card">
                <div className="text-ink-muted dark:text-stone-400">Revisiones</div>
                <div className="font-semibold">{pendingImport.summary.reviews}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => void executeImport('merge')}
                className="min-h-[42px] rounded-xl bg-sage-600 px-4 text-xs font-semibold text-white hover:bg-sage-700"
              >
                Fusionar (mantener existentes)
              </button>

              {!confirmReplace ? (
                <button
                  type="button"
                  onClick={() => setConfirmReplace(true)}
                  className="min-h-[42px] rounded-xl border border-rose-300 bg-rose-50 px-4 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
                >
                  Reemplazar todo...
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void executeImport('replace')}
                  className="min-h-[42px] rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Confirmar reemplazo total
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setPendingImport(null);
                  setConfirmReplace(false);
                }}
                className="min-h-[42px] rounded-xl px-3 text-xs font-medium text-ink-muted hover:bg-surface-muted dark:text-stone-400"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Storage Persistence & Estimate */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2 dark:border-charcoal-line">
          <div className="flex items-start justify-between gap-2 rounded-xl border border-line/70 bg-paper/60 p-3.5 dark:border-charcoal-line/70 dark:bg-charcoal/60">
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  storage?.persisted
                    ? 'text-sage-600 dark:text-sage-400'
                    : 'text-ink-muted dark:text-stone-500'
                }`}
              />
              <div>
                <div className="text-xs font-semibold text-ink dark:text-stone-100">
                  Almacenamiento persistente
                </div>
                <div className="text-xs text-ink-muted dark:text-stone-400">
                  {storage === null
                    ? 'Comprobando...'
                    : storage.persisted
                      ? 'Protegido contra borrado automático'
                      : 'No garantizado por el navegador'}
                </div>
              </div>
            </div>
            {storage && !storage.persisted && storage.supported && (
              <button
                type="button"
                onClick={() => void handleRequestPersist()}
                className="shrink-0 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-200"
              >
                Solicitar
              </button>
            )}
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-line/70 bg-paper/60 p-3.5 dark:border-charcoal-line/70 dark:bg-charcoal/60">
            <HardDrive className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted dark:text-stone-400" />
            <div>
              <div className="text-xs font-semibold text-ink dark:text-stone-100">
                Espacio local estimado
              </div>
              <div className="text-xs tabular-nums text-ink-muted dark:text-stone-400">
                {storage
                  ? `${formatBytes(storage.usage)} usados${storage.quota ? ` de ${formatBytes(storage.quota)}` : ''}`
                  : 'Calculando...'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Optional Demo Data Seeder */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs dark:border-charcoal-line dark:bg-charcoal-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink dark:text-stone-100">
              <Sparkles className="h-4 w-4 text-sage-600 dark:text-sage-400" />
              Datos de prueba
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
              Carga 14 días de ejemplo, metas y notas para probar gráficos y mapa de calor al instante.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleLoadDemo()}
            className="min-h-[44px] rounded-xl border border-sage-300 bg-sage-50 px-4 text-sm font-medium text-sage-800 hover:bg-sage-100 dark:border-sage-700 dark:bg-sage-900/40 dark:text-sage-200 dark:hover:bg-sage-900/60"
          >
            Cargar datos de prueba
          </button>
        </div>
      </section>
    </div>
  );
}
