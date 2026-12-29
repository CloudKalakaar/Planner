import {
  Calendar,
  CheckSquare,
  Dumbbell,
  Flag,
  Heart,
  Home,
  LayoutGrid,
  NotebookPen,
  PieChart,
  SlidersHorizontal,
  StickyNote,
} from 'lucide-react';
import { PageId } from '../../types/planner';

export interface NavItemConfig {
  id: PageId;
  label: string;
  icon: typeof Home;
}

export const SIDEBAR_NAV_ITEMS: NavItemConfig[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'todo', label: 'To-do', icon: CheckSquare },
  { id: 'goals', label: 'Goals', icon: Flag },
  { id: 'habits', label: 'Habits', icon: LayoutGrid },
  { id: 'health', label: 'Health', icon: Heart },
  { id: 'fitness', label: 'Fitness', icon: Dumbbell },
  { id: 'finances', label: 'Finances', icon: PieChart },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'settings', label: 'Settings and backup', icon: SlidersHorizontal },
];

export const JOURNAL_NAV_ITEM: NavItemConfig = {
  id: 'journal',
  label: 'Journal',
  icon: NotebookPen,
};
