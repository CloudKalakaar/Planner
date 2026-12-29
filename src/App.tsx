import React from 'react';
import { Bell, X } from 'lucide-react';
import { JournalBadgeArt } from './components/artwork/JournalBadgeArt';
import { SeasonalBackdrop } from './components/artwork/SeasonalBackdrop';
import { MobileNav } from './components/layout/MobileNav';
import { Sidebar } from './components/layout/Sidebar';
import { CommandPalette } from './components/ui/CommandPalette';
import { OnboardingModal } from './components/ui/OnboardingModal';
import { ToastStack } from './components/ui/ToastStack';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { CalendarView } from './views/CalendarView';
import { FinancesView } from './views/FinancesView';
import { FitnessView } from './views/FitnessView';
import { GoalsView } from './views/GoalsView';
import { HabitsView } from './views/HabitsView';
import { HealthView } from './views/HealthView';
import { HomeView } from './views/HomeView';
import { JournalView } from './views/JournalView';
import { NotesView } from './views/NotesView';
import { SettingsView } from './views/SettingsView';
import { TodoView } from './views/TodoView';

const PlannerShell: React.FC = () => {
  const {
    state,
    activePage,
    setActivePage,
    reminderBannerVisible,
    dismissReminderBanner,
  } = usePlanner();

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return <HomeView />;
      case 'calendar':
        return <CalendarView />;
      case 'todo':
        return <TodoView />;
      case 'goals':
        return <GoalsView />;
      case 'habits':
        return <HabitsView />;
      case 'health':
        return <HealthView />;
      case 'fitness':
        return <FitnessView />;
      case 'finances':
        return <FinancesView />;
      case 'notes':
        return <NotesView />;
      case 'journal':
        return <JournalView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col lg:block">
      <SeasonalBackdrop
        theme={state.settings.theme}
        ambientMotion={state.settings.ambientMotion}
      />

      <MobileNav />

      <div className="relative z-10 max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-5 pt-4 lg:py-4 flex gap-5 items-start">
        <Sidebar />

        <main className="flex-1 min-w-0 pb-mobile-dock lg:pr-4">
          {reminderBannerVisible && (
            <div className="mb-4 rounded-2xl bg-amber-50/95 border border-amber-200 px-4 py-3 flex items-center justify-between gap-3 shadow-sm animate-rise">
              <div className="flex items-center gap-2.5 text-sm text-amber-950">
                <Bell className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Time for your daily journal reflection.</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    dismissReminderBanner();
                    setActivePage('journal');
                  }}
                  className="px-3 py-1 rounded-lg bg-amber-900 text-white text-xs font-medium cursor-pointer"
                >
                  Open Journal
                </button>
                <button
                  type="button"
                  onClick={dismissReminderBanner}
                  aria-label="Dismiss reminder"
                  className="p-1 text-amber-800 hover:bg-amber-100 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <div key={activePage} className="animate-page-enter">
            {renderPage()}
          </div>
        </main>
      </div>

      {/* Desktop Floating Bottom-Right Journal Button */}
      <div className="hidden lg:block fixed bottom-5 right-5 z-30">
        <JournalBadgeArt
          theme={state.settings.theme}
          active={activePage === 'journal'}
          onClick={() => setActivePage('journal')}
        />
      </div>

      <OnboardingModal />
      <CommandPalette />
      <ToastStack />
    </div>
  );
};

export function App() {
  return (
    <PlannerProvider>
      <PlannerShell />
    </PlannerProvider>
  );
}

export default App;
