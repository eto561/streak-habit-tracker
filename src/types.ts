export type HabitType = 'binary' | 'volume';

export type ReminderTime = { hour: number; minute: number };

export type Habit = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  type: HabitType;
  target: number;
  createdAt: string;
  reminderTime: ReminderTime | null;
  reminderMessage: string | null; // null = use standard message
};

export type DayLog = {
  date: string; // YYYY-MM-DD
  habitId: string;
  count: number;
};

export type Challenge = {
  id: string;
  title: string;
  durationDays: number;
  startDate: string; // YYYY-MM-DD
  habitIds: string[]; // empty = all habits
  completed: boolean;
  completedAt?: string;
};

export type DailyReminder = {
  hour: number;
  minute: number;
  enabled: boolean;
  message: string;
};

export type AppState = {
  habits: Habit[];
  logs: DayLog[];
  challenges: Challenge[];
  dailyReminders: DailyReminder[];
  onboardingComplete: boolean;
  userName: string;
};

export type RootStackParamList = {
  Onboarding: undefined;
  Main: undefined;
  CreateHabit: { habitId?: string } | undefined;
  CreateChallenge: undefined;
  Celebration: undefined;
};

export type MainTabParamList = {
  Today: undefined;
  Manage: undefined;
  Stats: undefined;
  Dev: undefined;
};
