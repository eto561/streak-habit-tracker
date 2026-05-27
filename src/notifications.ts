import * as Notifications from 'expo-notifications';
import { Habit, DailyReminder } from './types';

export const scheduleDailyReminders = async (reminders: DailyReminder[]) => {
  const { status } = await Notifications.getPermissionsAsync();
  let finalStatus = status;
  if (status !== 'granted') {
    const { status: asked } = await Notifications.requestPermissionsAsync();
    finalStatus = asked;
  }
  if (finalStatus !== 'granted') return;

  for (const r of reminders) {
    const id = `daily_${r.hour}`;
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
    if (!r.enabled) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: 'Streak', body: r.message },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: r.hour,
        minute: r.minute,
      },
    });
  }
};

export const scheduleHabitReminder = async (habit: Habit) => {
  await Notifications.cancelScheduledNotificationAsync(habit.id).catch(() => {});
  if (!habit.reminderTime) return;

  const { status } = await Notifications.getPermissionsAsync();
  let finalStatus = status;
  if (status !== 'granted') {
    const { status: asked } = await Notifications.requestPermissionsAsync();
    finalStatus = asked;
  }
  if (finalStatus !== 'granted') return;

  const STANDARD_MESSAGE = "Time for your habit! Don't break the streak 💪";
  await Notifications.scheduleNotificationAsync({
    identifier: habit.id,
    content: {
      title: `${habit.emoji} ${habit.name}`,
      body: habit.reminderMessage || STANDARD_MESSAGE,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: habit.reminderTime.hour,
      minute: habit.reminderTime.minute,
    },
  });
};

export const cancelHabitReminder = async (habitId: string) => {
  await Notifications.cancelScheduledNotificationAsync(habitId).catch(() => {});
};

export const formatReminderTime = (time: { hour: number; minute: number }): string => {
  const period = time.hour >= 12 ? 'PM' : 'AM';
  const h = time.hour % 12 === 0 ? 12 : time.hour % 12;
  const m = time.minute.toString().padStart(2, '0');
  return `${h}:${m} ${period}`;
};
