import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { colors } from '../theme';
import { todayStr } from '../storage';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const formatDate = (dateStr: string): string => {
  const d = new Date(dateStr + 'T00:00:00');
  const today = todayStr();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];
  if (dateStr === today) return 'Today';
  if (dateStr === yesterdayStr) return 'Yesterday';
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
};

export default function HistoryScreen() {
  const { getLogsByDate, state } = useApp();
  const logsByDate = getLogsByDate();
  const dates = Object.keys(logsByDate).sort((a, b) => b.localeCompare(a));

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.title}>History</Text>
        <Text style={styles.sub}>Your habit log</Text>
      </View>

      {dates.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>📋</Text>
          <Text style={styles.emptyTitle}>No history yet</Text>
          <Text style={styles.emptySub}>Complete habits to see your log here</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {dates.map(date => {
            const entries = logsByDate[date];
            const total = state.habits.length;
            const done = entries.filter(e => e.count >= e.habit.target).length;
            const allDone = done === total && total > 0;

            return (
              <View key={date} style={styles.dayBlock}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayLabel}>{formatDate(date)}</Text>
                  <View style={[styles.badge, allDone && styles.badgeDone]}>
                    <Text style={[styles.badgeText, allDone && styles.badgeTextDone]}>
                      {allDone ? '✓ All done' : `${done}/${total}`}
                    </Text>
                  </View>
                </View>

                <View style={styles.habitsWrap}>
                  {entries.map(({ habit, count }) => {
                    const isDone = count >= habit.target;
                    return (
                      <View key={habit.id} style={[styles.habitRow, isDone && { borderLeftColor: habit.color }]}>
                        <Text style={styles.habitEmoji}>{habit.emoji}</Text>
                        <Text style={[styles.habitName, !isDone && { color: colors.textMuted }]} numberOfLines={1}>
                          {habit.name}
                        </Text>
                        {habit.type === 'volume' ? (
                          <Text style={[styles.habitCount, { color: isDone ? habit.color : colors.textMuted }]}>
                            {count}/{habit.target}
                          </Text>
                        ) : (
                          <Text style={{ color: isDone ? habit.color : colors.textMuted, fontSize: 14, fontWeight: '700' }}>
                            {isDone ? '✓' : '–'}
                          </Text>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}
          <View style={{ height: 24 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.6,
  },
  sub: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  scroll: {
    paddingHorizontal: 20,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  emptyEmoji: {
    fontSize: 52,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
  },
  dayBlock: {
    marginBottom: 20,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dayLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  badge: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeDone: {
    backgroundColor: colors.success + '20',
    borderColor: colors.success + '50',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  badgeTextDone: {
    color: colors.success,
  },
  habitsWrap: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  habitEmoji: {
    fontSize: 18,
    marginRight: 12,
  },
  habitName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  habitCount: {
    fontSize: 13,
    fontWeight: '700',
  },
});
