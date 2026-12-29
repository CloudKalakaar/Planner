export type ThemeId = 'winter' | 'spring' | 'summer' | 'autumn';

export type PageId =
  | 'home'
  | 'calendar'
  | 'todo'
  | 'goals'
  | 'habits'
  | 'health'
  | 'fitness'
  | 'finances'
  | 'notes'
  | 'journal'
  | 'settings';

export type EventColor = 'sage' | 'blush' | 'butter' | 'lavender' | 'sky';

export interface ScheduleEvent {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  title: string;
  color: EventColor;
  completed?: boolean;
  notes?: string;
}

export interface TodoList {
  id: string;
  name: string;
  system?: boolean;
}

export interface TodoItem {
  id: string;
  listId: string;
  title: string;
  dueDate?: string; // YYYY-MM-DD
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export type GoalCategory = 'Personal' | 'Career' | 'Health' | 'Learning' | 'Finance';

export interface GoalItem {
  id: string;
  title: string;
  category: GoalCategory;
  targetDate: string; // YYYY-MM-DD
  notes: string;
  status: 'in_progress' | 'completed' | 'paused';
  milestones: GoalMilestone[];
}

export interface HabitItem {
  id: string;
  name: string;
  category: string;
  targetDaysPerWeek: number;
  color: string;
  completedDates: string[]; // YYYY-MM-DD
}

export type MoodValue = 1 | 2 | 3 | 4 | 5;

export interface HealthDayLog {
  date: string; // YYYY-MM-DD
  steps: number;
  waterCups: number;
  mood: MoodValue | null;
  sleepHours: number;
  bedtime?: string;
  wakeTime?: string;
  sleepQuality?: 1 | 2 | 3 | 4 | 5;
  checkInNote?: string;
}

export interface FitnessWorkout {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'Pilates' | 'Strength' | 'Running' | 'Yoga' | 'Cycling' | 'Walking' | 'Swimming' | 'Other';
  title: string;
  durationMin: number;
  intensity: 'low' | 'moderate' | 'high';
  calories?: number;
  notes?: string;
}

export type TransactionType = 'income' | 'expense';

export interface FinanceTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
}

export interface FinanceBudget {
  category: string;
  limit: number;
  color: string;
}

export interface NetWorthAccount {
  id: string;
  name: string;
  kind: 'asset' | 'liability';
  category: string;
  balance: number;
}

export interface NoteItem {
  id: string;
  title: string;
  folder: string;
  body: string;
  pinned: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  body: string;
  mood?: MoodValue | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlannerSettings {
  userName: string;
  year: number;
  timeFormat: '12h' | '24h';
  currency: string;
  weekStartsOn: 'sunday' | 'monday';
  stepsGoal: number;
  waterGoal: number;
  theme: ThemeId;
  ambientMotion: boolean;
  journalReminderEnabled: boolean;
  journalReminderTime: string; // HH:mm
  sidebarCollapsed: boolean;
}

export interface PlannerState {
  version: number;
  lastSavedAt: string;
  settings: PlannerSettings;
  events: ScheduleEvent[];
  todoLists: TodoList[];
  todos: TodoItem[];
  goals: GoalItem[];
  habits: HabitItem[];
  healthLogs: Record<string, HealthDayLog>; // keyed by YYYY-MM-DD
  workouts: FitnessWorkout[];
  transactions: FinanceTransaction[];
  budgets: FinanceBudget[];
  netWorthAccounts: NetWorthAccount[];
  notes: NoteItem[];
  journalEntries: JournalEntry[];
}
