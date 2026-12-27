import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Layout } from './components/Layout';
import { isBackupOverdue } from './db/backup';
import { db, ensureInitialized } from './db/database';
import { getStorageStatus } from './db/storage';
import { useTheme } from './hooks/useTheme';
import type { NavTab } from './types';
import { getTodayKey } from './utils/dates';
import { LibraryView } from './views/LibraryView';
import { MonthView } from './views/MonthView';
import { SettingsView } from './views/SettingsView';
import { TodayView } from './views/TodayView';
import { WeekView } from './views/WeekView';

export function App() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [backupBannerDismissed, setBackupBannerDismissed] = useState(false);

  const { theme, toggleTheme, palette, setPalette } = useTheme();

  useEffect(() => {
    let mounted = true;
    void ensureInitialized().then(() => {
      if (mounted) setReady(true);
    });
    // Check & request persistent storage on startup
    void getStorageStatus(true);
    return () => {
      mounted = false;
    };
  }, []);

  const meta = useLiveQuery(() => db.meta.get('settings'), [], undefined);
  const activeModule = meta?.activeModule ?? 'sport';
  const backupOverdue = isBackupOverdue(meta?.lastBackupAt);

  const handleJumpToDay = (dateKey: string) => {
    setSelectedDate(dateKey);
    setActiveTab('today');
  };

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper text-sm text-ink-muted dark:bg-charcoal dark:text-stone-400">
        Cargando planificador local...
      </div>
    );
  }

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      activeModule={activeModule}
      theme={theme}
      onToggleTheme={toggleTheme}
      backupOverdue={backupOverdue}
      backupBannerDismissed={backupBannerDismissed}
      onDismissBackupBanner={() => setBackupBannerDismissed(true)}
    >
      {activeTab === 'today' && (
        <TodayView
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          activeModule={activeModule}
        />
      )}

      {activeTab === 'week' && (
        <WeekView
          activeModule={activeModule}
          onJumpToDay={handleJumpToDay}
          onOpenLibrary={() => setActiveTab('goals')}
        />
      )}

      {activeTab === 'month' && (
        <MonthView activeModule={activeModule} onJumpToDay={handleJumpToDay} />
      )}

      {(activeTab === 'goals' ||
        activeTab === 'notes' ||
        activeTab === 'books' ||
        activeTab === 'vision') && <LibraryView section={activeTab} />}

      {activeTab === 'settings' && (
        <SettingsView
          activeModule={activeModule}
          lastBackupAt={meta?.lastBackupAt}
          theme={theme}
          onToggleTheme={toggleTheme}
          palette={palette}
          onSelectPalette={setPalette}
        />
      )}
    </Layout>
  );
}

export default App;
