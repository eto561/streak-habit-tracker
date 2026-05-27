import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, DailyReminder } from './types';

export const DEFAULT_DAILY_REMINDERS: DailyReminder[] = [
  { hour: 8,  minute: 0, enabled: true, message: "Good morning! Ready to crush your habits today? 🌅" },
  { hour: 12, minute: 0, enabled: true, message: "Halfway through the day — have you checked in on your habits? ⚡" },
  { hour: 20, minute: 0, enabled: true, message: "Evening check-in: how are your habits going? Don't let them slip 🔥" },
];

const KEY = '@habitapp_v3';

export const defaultState = (): AppState => ({
  habits: [],
  logs: [],
  challenges: [],
  dailyReminders: DEFAULT_DAILY_REMINDERS,
  onboardingComplete: false,
  userName: '',
});

export const loadState = async (): Promise<AppState> => {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    // migrate old single challenge field
    if ('challenge' in parsed && !('challenges' in parsed)) {
      parsed.challenges = parsed.challenge ? [{ ...parsed.challenge, title: '3-Day Kickstart', habitIds: [] }] : [];
      delete parsed.challenge;
    }
    // migrate habits missing reminderMessage field
    if (Array.isArray(parsed.habits)) {
      parsed.habits = parsed.habits.map((h: any) =>
        'reminderMessage' in h ? h : { ...h, reminderMessage: null }
      );
    }
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
};

export const saveState = async (state: AppState): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
};

export const todayStr = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
