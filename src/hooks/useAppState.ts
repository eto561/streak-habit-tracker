import { useState, useEffect, useCallback } from 'react';
import { AppState, Habit, DayLog, Challenge, DailyReminder } from '../types';
import { loadState, saveState, defaultState, todayStr } from '../storage';

const getLog = (s: AppState, habitId: string, date: string): DayLog | undefined =>
  s.logs.find(l => l.habitId === habitId && l.date === date);

const getChallengeHabits = (s: AppState, challenge: Challenge): Habit[] =>
  challenge.habitIds.length > 0
    ? challenge.habitIds.map(id => s.habits.find(h => h.id === id)).filter((h): h is Habit => !!h)
    : s.habits;

const isChallengeComplete = (s: AppState, challenge: Challenge): boolean => {
  const habits = getChallengeHabits(s, challenge);
  if (habits.length === 0) return false;
  for (let i = 0; i < challenge.durationDays; i++) {
    const d = new Date(challenge.startDate + 'T12:00:00');
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    if (dateStr > todayStr()) return false;
    const allDone = habits.every(h => {
      const log = getLog(s, h.id, dateStr);
      return !!log && log.count >= h.target;
    });
    if (!allDone) return false;
  }
  return true;
};

export function useAppState() {
  const [state, setState] = useState<AppState>(defaultState());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadState().then(s => {
      setState(s);
      setLoaded(true);
    });
  }, []);

  const update = useCallback((updater: (prev: AppState) => AppState) => {
    setState(prev => {
      const next = updater(prev);
      saveState(next);
      return next;
    });
  }, []);

  const isHabitDone = (habit: Habit, date = todayStr()): boolean => {
    const log = getLog(state, habit.id, date);
    return !!log && log.count >= habit.target;
  };

  const getHabitCount = (habitId: string, date = todayStr()): number =>
    getLog(state, habitId, date)?.count ?? 0;

  const toggleHabit = (habit: Habit, date = todayStr()) => {
    update(prev => {
      const existing = getLog(prev, habit.id, date);
      const others = prev.logs.filter(l => !(l.habitId === habit.id && l.date === date));
      if (existing && existing.count >= habit.target) {
        return { ...prev, logs: others };
      }
      return { ...prev, logs: [...others, { habitId: habit.id, date, count: habit.target }] };
    });
  };

  const incrementHabit = (habit: Habit, date = todayStr()) => {
    update(prev => {
      const existing = getLog(prev, habit.id, date);
      const current = existing?.count ?? 0;
      const others = prev.logs.filter(l => !(l.habitId === habit.id && l.date === date));
      if (current >= habit.target) {
        return { ...prev, logs: others };
      }
      return { ...prev, logs: [...others, { habitId: habit.id, date, count: current + 1 }] };
    });
  };

  const addHabit = (habit: Habit) => {
    update(prev => ({ ...prev, habits: [...prev.habits, habit] }));
  };

  const deleteHabit = (habitId: string) => {
    update(prev => ({
      ...prev,
      habits: prev.habits.filter(h => h.id !== habitId),
    }));
  };

  const updateHabit = (updated: Habit) => {
    update(prev => ({
      ...prev,
      habits: prev.habits.map(h => h.id === updated.id ? updated : h),
    }));
  };

  const completeOnboarding = (userName: string, habits: Habit[], challenge: Challenge | null) => {
    update(prev => ({
      ...prev,
      userName,
      habits,
      challenges: challenge ? [challenge] : [],
      onboardingComplete: true,
    }));
  };

  const updateDailyReminder = (index: number, updates: Partial<DailyReminder>) => {
    update(prev => ({
      ...prev,
      dailyReminders: prev.dailyReminders.map((r, i) => i === index ? { ...r, ...updates } : r),
    }));
  };

  const addChallenge = (challenge: Challenge) => {
    update(prev => ({ ...prev, challenges: [...prev.challenges, challenge] }));
  };

  const deleteChallenge = (challengeId: string) => {
    update(prev => ({ ...prev, challenges: prev.challenges.filter(c => c.id !== challengeId) }));
  };

  const allDoneForDate = (date = todayStr()): boolean => {
    if (state.habits.length === 0) return false;
    return state.habits.every(h => isHabitDone(h, date));
  };

  const checkAndCompleteChallengeIfDone = (): boolean => {
    const active = state.challenges.filter(c => !c.completed);
    return active.some(c => isChallengeComplete(state, c));
  };

  const markChallengeComplete = () => {
    update(prev => ({
      ...prev,
      challenges: prev.challenges.map(c => {
        if (c.completed || !isChallengeComplete(prev, c)) return c;
        return { ...c, completed: true, completedAt: new Date().toISOString() };
      }),
    }));
  };

  const getChallengeDaysDone = (challenge: Challenge): number => {
    const habits = getChallengeHabits(state, challenge);
    if (habits.length === 0) return 0;
    let count = 0;
    for (let i = 0; i < challenge.durationDays; i++) {
      const d = new Date(challenge.startDate + 'T12:00:00');
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      if (dateStr > todayStr()) break;
      const allDone = habits.every(h => {
        const log = getLog(state, h.id, dateStr);
        return !!log && log.count >= h.target;
      });
      if (allDone) count++;
    }
    return count;
  };

  const getLogsByDate = (): Record<string, { habit: Habit; count: number }[]> => {
    const grouped: Record<string, { habit: Habit; count: number }[]> = {};
    for (const log of state.logs) {
      const habit = state.habits.find(h => h.id === log.habitId);
      if (!habit) continue;
      if (!grouped[log.date]) grouped[log.date] = [];
      grouped[log.date].push({ habit, count: log.count });
    }
    return grouped;
  };

  const getStreak = (): number => {
    if (state.habits.length === 0) return 0;
    let streak = 0;
    const check = new Date();
    if (!allDoneForDate(todayStr())) check.setDate(check.getDate() - 1);
    while (true) {
      const dateStr = check.toISOString().split('T')[0];
      const allDone = state.habits.every(h => {
        const log = getLog(state, h.id, dateStr);
        return !!log && log.count >= h.target;
      });
      if (!allDone) break;
      streak++;
      check.setDate(check.getDate() - 1);
      if (streak > 365) break;
    }
    return streak;
  };

  const getBestStreak = (): number => {
    if (state.habits.length === 0) return 0;
    const allDates = [...new Set(state.logs.map(l => l.date))].sort();
    if (allDates.length === 0) return 0;
    let best = 0, current = 0;
    for (const dateStr of allDates) {
      const allDone = state.habits.every(h => {
        const log = getLog(state, h.id, dateStr);
        return !!log && log.count >= h.target;
      });
      if (allDone) { current++; best = Math.max(best, current); }
      else { current = 0; }
    }
    return best;
  };

  const getMonthData = (year: number, month: number): { date: string; pct: number; hasLogs: boolean }[] => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = todayStr();
    return Array.from({ length: daysInMonth }, (_, i) => {
      const d = new Date(year, month, i + 1);
      const dateStr = d.toISOString().split('T')[0];
      if (dateStr > today) return { date: dateStr, pct: -1, hasLogs: false };
      const hasLogs = state.logs.some(l => l.date === dateStr);
      if (state.habits.length === 0) return { date: dateStr, pct: 0, hasLogs };
      const done = state.habits.filter(h => {
        const log = getLog(state, h.id, dateStr);
        return !!log && log.count >= h.target;
      }).length;
      return { date: dateStr, pct: done / state.habits.length, hasLogs };
    });
  };

  const getTotalCompletions = (): number =>
    state.logs.filter(l => {
      const habit = state.habits.find(h => h.id === l.habitId);
      return habit && l.count >= habit.target;
    }).length;

  // Dev actions
  const devMarkAllDoneToday = () => {
    const date = todayStr();
    update(prev => {
      if (prev.habits.length === 0) return prev;
      const others = prev.logs.filter(l => l.date !== date);
      const filled = prev.habits.map(h => ({ habitId: h.id, date, count: h.target }));
      return { ...prev, logs: [...others, ...filled] };
    });
  };

  const devMarkChallengeDays = (numDays: number) => {
    update(prev => {
      const challenge = prev.challenges.find(c => !c.completed);
      if (!challenge || prev.habits.length === 0) return prev;

      const today = todayStr();
      const startD = new Date(today + 'T12:00:00');
      startD.setDate(startD.getDate() - (numDays - 1));
      const newStartDate = startD.toISOString().split('T')[0];

      let logs = [...prev.logs];
      const habits = getChallengeHabits(prev, challenge);
      for (let i = 0; i < numDays; i++) {
        const dayD = new Date(newStartDate + 'T12:00:00');
        dayD.setDate(dayD.getDate() + i);
        const dateStr = dayD.toISOString().split('T')[0];
        logs = logs.filter(l => l.date !== dateStr);
        for (const habit of habits) {
          logs.push({ habitId: habit.id, date: dateStr, count: habit.target });
        }
      }

      return {
        ...prev,
        challenges: prev.challenges.map(c =>
          c.id === challenge.id ? { ...c, startDate: newStartDate } : c
        ),
        logs,
      };
    });
  };

  const devClearToday = () => {
    const date = todayStr();
    update(prev => ({ ...prev, logs: prev.logs.filter(l => l.date !== date) }));
  };

  const devResetAll = () => {
    update(() => defaultState());
  };

  const devUnlockChallenge = () => {
    update(prev => ({
      ...prev,
      challenges: prev.challenges.map(c =>
        c.completed ? c : { ...c, completed: true, completedAt: new Date().toISOString() }
      ),
    }));
  };

  return {
    state,
    loaded,
    isHabitDone,
    getHabitCount,
    toggleHabit,
    incrementHabit,
    addHabit,
    deleteHabit,
    updateHabit,
    completeOnboarding,
    updateDailyReminder,
    addChallenge,
    deleteChallenge,
    allDoneForDate,
    checkAndCompleteChallengeIfDone,
    markChallengeComplete,
    getChallengeDaysDone,
    getLogsByDate,
    getStreak,
    getBestStreak,
    getMonthData,
    getTotalCompletions,
    devMarkAllDoneToday,
    devMarkChallengeDays,
    devClearToday,
    devResetAll,
    devUnlockChallenge,
    update,
  };
}
