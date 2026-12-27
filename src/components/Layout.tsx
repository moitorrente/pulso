import type { ReactNode } from 'react';
import {
  AlertTriangle,
  BookMarked,
  Calendar,
  CalendarDays,
  Dumbbell,
  Moon,
  NotebookPen,
  Settings,
  Sparkles,
  Sun,
  SunMedium,
  Target,
  Utensils,
  Wallet,
} from 'lucide-react';
import type { ModuleType, NavTab } from '../types';
import { getModuleLabel } from '../utils/metrics';

interface LayoutProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  activeModule: ModuleType;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  backupOverdue: boolean;
  onDismissBackupBanner: () => void;
  backupBannerDismissed: boolean;
  children: ReactNode;
}

interface NavItem {
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: typeof SunMedium;
  group: 'plan' | 'personal' | 'system';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'today', label: 'Hoy', shortLabel: 'Hoy', icon: SunMedium, group: 'plan' },
  { id: 'week', label: 'Semana', shortLabel: 'Semana', icon: CalendarDays, group: 'plan' },
  { id: 'month', label: 'Mes', shortLabel: 'Mes', icon: Calendar, group: 'plan' },
  { id: 'goals', label: 'Metas', shortLabel: 'Metas', icon: Target, group: 'personal' },
  { id: 'notes', label: 'Notas', shortLabel: 'Notas', icon: NotebookPen, group: 'personal' },
  { id: 'books', label: 'Libros', shortLabel: 'Libros', icon: BookMarked, group: 'personal' },
  { id: 'vision', label: 'Vision Board', shortLabel: 'Vision', icon: Sparkles, group: 'personal' },
  { id: 'settings', label: 'Ajustes', shortLabel: 'Ajustes', icon: Settings, group: 'system' },
];

const SIDEBAR_GROUPS: { id: NavItem['group']; label: string }[] = [
  { id: 'plan', label: 'Planificación' },
  { id: 'personal', label: 'Espacio personal' },
  { id: 'system', label: 'Sistema' },
];

function ModuleIcon({ moduleType }: { moduleType: ModuleType }) {
  if (moduleType === 'sport') return <Dumbbell className="h-3.5 w-3.5" />;
  if (moduleType === 'meals') return <Utensils className="h-3.5 w-3.5" />;
  return <Wallet className="h-3.5 w-3.5" />;
}

export function Layout({
  activeTab,
  onTabChange,
  activeModule,
  theme,
  onToggleTheme,
  backupOverdue,
  onDismissBackupBanner,
  backupBannerDismissed,
  children,
}: LayoutProps) {
  return (
    <div className="flex min-h-dvh bg-paper text-ink dark:bg-charcoal dark:text-stone-100">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-line md:bg-surface/80 md:backdrop-blur-sm dark:md:border-charcoal-line dark:md:bg-charcoal-card/80">
        <div className="sticky top-0 flex h-dvh flex-col justify-between overflow-y-auto p-5">
          <div>
            <div className="mb-6 flex items-center gap-3 px-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-600 text-white shadow-sm dark:bg-sage-500">
                <SunMedium className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-sm font-semibold tracking-tight text-ink dark:text-stone-100">
                  Pulso
                </h1>
                <p className="text-xs text-ink-muted dark:text-stone-400">100% local · offline</p>
              </div>
            </div>

            <nav className="space-y-4" aria-label="Navegación principal">
              {SIDEBAR_GROUPS.map((group) => (
                <div key={group.id}>
                  <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-ink-muted/75 uppercase dark:text-stone-500">
                    {group.label}
                  </p>
                  <div className="space-y-0.5">
                    {NAV_ITEMS.filter((item) => item.group === group.id).map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onTabChange(item.id)}
                          className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                            active
                              ? 'bg-sage-100/90 text-sage-800 dark:bg-sage-900/60 dark:text-sage-200'
                              : 'text-ink-muted hover:bg-surface-muted hover:text-ink dark:text-stone-400 dark:hover:bg-charcoal-muted dark:hover:text-stone-100'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="h-[18px] w-[18px]" />
                            {item.label}
                          </span>
                          {item.id === 'settings' && backupOverdue && (
                            <span
                              className="h-2 w-2 rounded-full bg-amber-500"
                              title="Copia de seguridad pendiente"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-line pt-4 dark:border-charcoal-line">
            <button
              type="button"
              onClick={() => onTabChange('settings')}
              className="flex w-full items-center gap-2 rounded-xl bg-paper px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-muted dark:bg-charcoal dark:text-stone-300 dark:hover:bg-charcoal-muted"
            >
              <ModuleIcon moduleType={activeModule} />
              <span className="truncate">{getModuleLabel(activeModule)}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="flex min-h-[42px] w-full items-center justify-between rounded-xl border border-line px-3.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-muted dark:border-charcoal-line dark:text-stone-300 dark:hover:bg-charcoal-muted"
            >
              <span className="flex items-center gap-2">
                {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                {theme === 'dark' ? 'Modo oscuro' : 'Modo claro'}
              </span>
              <span className="text-[11px] opacity-70">Cambiar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur-md md:hidden dark:border-charcoal-line dark:bg-charcoal/90">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sage-600 text-white dark:bg-sage-500">
              <SunMedium className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold leading-tight text-ink dark:text-stone-100">
                Pulso
              </div>
              <div className="flex items-center gap-1 text-[11px] text-ink-muted dark:text-stone-400">
                <ModuleIcon moduleType={activeModule} />
                <span>{getModuleLabel(activeModule)}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted dark:border-charcoal-line dark:bg-charcoal-card dark:text-stone-300"
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        {/* Discrete Backup Overdue Banner */}
        {backupOverdue && !backupBannerDismissed && activeTab !== 'settings' && (
          <div className="border-b border-amber-300/60 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/35 dark:text-amber-200">
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Llevas más de 7 días sin exportar una copia de seguridad local (JSON).
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onTabChange('settings')}
                  className="rounded-lg bg-amber-600 px-2.5 py-1 font-medium text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-charcoal"
                >
                  Ir a Ajustes
                </button>
                <button
                  type="button"
                  onClick={onDismissBackupBanner}
                  className="rounded-lg px-2 py-1 text-amber-800 hover:bg-amber-200/50 dark:text-amber-300 dark:hover:bg-amber-900/40"
                >
                  Ocultar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-5 pb-24 md:px-8 md:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (smooth horizontal scroll for all tabs) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden dark:border-charcoal-line dark:bg-charcoal-card/95"
      >
        <div className="flex snap-x overflow-x-auto px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative flex min-h-[56px] min-w-[66px] flex-1 shrink-0 snap-start flex-col items-center justify-center gap-1 px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
                  active
                    ? 'text-sage-700 dark:text-sage-400'
                    : 'text-ink-muted dark:text-stone-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{item.shortLabel}</span>
                {item.id === 'settings' && backupOverdue && (
                  <span className="absolute top-2 right-3 h-2 w-2 rounded-full bg-amber-500" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
