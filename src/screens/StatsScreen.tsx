import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Dimensions, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { colors, fonts } from '../theme';
import { todayStr } from '../storage';

const { width } = Dimensions.get('window');
const CELL = Math.floor((width - 40 - 12) / 7); // 7 cols, 20px side padding, 6 gaps of 2px

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_LABELS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
// Monday-first: Mon=0, Tue=1, ... Sun=6
const getFirstDayOffset = (y: number, m: number) => (new Date(y, m, 1).getDay() + 6) % 7;

const getDayColor = (pct: number, hasLogs: boolean, isFuture: boolean): string => {
  if (isFuture) return 'transparent';
  if (!hasLogs) return colors.border + '60';
  if (pct >= 1) return colors.success;
  if (pct >= 0.5) return colors.warning;
  return '#EF4444';
};

const MONTH_NAMES_LONG = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

export default function StatsScreen() {
  const { getStreak, getBestStreak, getTotalCompletions, getMonthData, state, toggleHabit, incrementHabit } = useApp();

  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const streak = getStreak();
  const best = getBestStreak();
  const total = getTotalCompletions();
  const today = todayStr();

  const monthData = getMonthData(calYear, calMonth);
  const firstOffset = getFirstDayOffset(calYear, calMonth);
  const daysInMonth = getDaysInMonth(calYear, calMonth);

  const prevMonth = () => {
    if (calMonth === 0) { setCalYear(y => y - 1); setCalMonth(11); }
    else setCalMonth(m => m - 1);
  };
  const nextMonth = () => {
    const nextY = calMonth === 11 ? calYear + 1 : calYear;
    const nextM = calMonth === 11 ? 0 : calMonth + 1;
    const firstOfNext = `${nextY}-${String(nextM + 1).padStart(2, '0')}-01`;
    if (firstOfNext > today) return;
    if (calMonth === 11) { setCalYear(y => y + 1); setCalMonth(0); }
    else setCalMonth(m => m + 1);
  };

  const isNextDisabled = (() => {
    const nextM = calMonth === 11 ? 0 : calMonth + 1;
    const nextY = calMonth === 11 ? calYear + 1 : calYear;
    return `${nextY}-${String(nextM + 1).padStart(2, '0')}-01` > today;
  })();

  // Build calendar grid cells (null = empty padding)
  const cells: (number | null)[] = [
    ...Array(firstOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <Text style={styles.title}>Stats</Text>
        </View>

        {/* Top stat cards */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>🔥</Text>
            <Text style={styles.statNum}>{streak}</Text>
            <Text style={styles.statLabel}>Streak</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>⭐</Text>
            <Text style={styles.statNum}>{best}</Text>
            <Text style={styles.statLabel}>Best</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>✅</Text>
            <Text style={styles.statNum}>{total}</Text>
            <Text style={styles.statLabel}>Done</Text>
          </View>
        </View>

        {/* Calendar */}
        <View style={styles.calCard}>
          {/* Month navigation */}
          <View style={styles.calHeader}>
            <TouchableOpacity style={styles.calNavBtn} onPress={prevMonth}>
              <Text style={styles.calNavArrow}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.calMonthLabel}>{MONTH_NAMES[calMonth]} {calYear}</Text>
            <TouchableOpacity
              style={[styles.calNavBtn, isNextDisabled && styles.calNavBtnDisabled]}
              onPress={nextMonth}
              disabled={isNextDisabled}
            >
              <Text style={[styles.calNavArrow, isNextDisabled && { color: colors.textMuted }]}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Day labels */}
          <View style={styles.dayLabels}>
            {DAY_LABELS.map(d => (
              <View key={d} style={styles.dayLabelCell}>
                <Text style={styles.dayLabelText}>{d}</Text>
              </View>
            ))}
          </View>

          {/* Grid */}
          <View style={styles.grid}>
            {cells.map((day, i) => {
              if (day === null) {
                return <View key={`e-${i}`} style={styles.cell} />;
              }
              const data = monthData[day - 1];
              const dateStr = data.date;
              const isFuture = dateStr > today;
              const isToday = dateStr === today;
              const bg = getDayColor(data.pct, data.hasLogs, isFuture);

              return (
                <TouchableOpacity
                  key={day}
                  style={[
                    styles.cell,
                    { backgroundColor: bg },
                    isToday && styles.cellToday,
                    isFuture && styles.cellFuture,
                  ]}
                  onPress={() => {
                    if (!isFuture && state.habits.length > 0) {
                      Haptics.selectionAsync();
                      setSelectedDate(dateStr);
                    }
                  }}
                  activeOpacity={isFuture ? 1 : 0.7}
                  disabled={isFuture}
                >
                  <Text style={[
                    styles.cellText,
                    data.hasLogs && !isFuture && { color: '#fff', fontWeight: '700' },
                    isToday && styles.cellTextToday,
                    isFuture && { color: colors.textMuted },
                  ]}>
                    {day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Legend */}
          <View style={styles.legend}>
            {[
              { color: colors.success, label: 'All done' },
              { color: colors.warning, label: '≥50%' },
              { color: '#EF4444', label: '<50%' },
            ].map(({ color: c, label }) => (
              <View key={label} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: c }]} />
                <Text style={styles.legendText}>{label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Per-habit completion */}
        {state.habits.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>This month — per habit</Text>
            {state.habits.map(habit => {
              const pct = Math.round(
                (monthData.filter(d => {
                  const log = state.logs.find(l => l.habitId === habit.id && l.date === d.date);
                  return !!log && log.count >= habit.target;
                }).length / Math.max(1, monthData.filter(d => d.date <= today).length)) * 100
              );
              return (
                <View key={habit.id} style={styles.habitStat}>
                  <View style={styles.habitStatLeft}>
                    <Text style={styles.habitStatEmoji}>{habit.emoji}</Text>
                    <Text style={styles.habitStatName} numberOfLines={1}>{habit.name}</Text>
                  </View>
                  <View style={styles.habitStatRight}>
                    <View style={styles.habitBarBg}>
                      <View style={[styles.habitBarFill, { width: `${pct}%` as any, backgroundColor: habit.color }]} />
                    </View>
                    <Text style={[styles.habitPct, { color: habit.color }]}>{pct}%</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Challenges */}
        {state.challenges.length > 0 && (
          <View style={styles.challengeSection}>
            <Text style={styles.sectionTitle}>Challenges</Text>
            {state.challenges.map(challenge => {
              const habits = challenge.habitIds.length > 0
                ? challenge.habitIds.map(id => state.habits.find(h => h.id === id)).filter(Boolean)
                : state.habits;
              const days = Array.from({ length: challenge.durationDays }, (_, i) => {
                const d = new Date(challenge.startDate + 'T12:00:00');
                d.setDate(d.getDate() + i);
                const dateStr = d.toISOString().split('T')[0];
                const allDone = challenge.completed || (
                  dateStr <= today && habits.length > 0 && habits.every((h: any) => {
                    const log = state.logs.find(l => l.habitId === h.id && l.date === dateStr);
                    return !!log && log.count >= h.target;
                  })
                );
                return { i, allDone };
              });
              const daysDone = days.filter(d => d.allDone).length;
              const pct = Math.round((daysDone / challenge.durationDays) * 100);

              return (
                <View key={challenge.id} style={[styles.challengeCard, challenge.completed && { borderColor: colors.success + '50' }]}>
                  <View style={styles.challengeTop}>
                    <Text style={styles.challengeIcon}>{challenge.completed ? '🥇' : '🏆'}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.challengeName}>{challenge.title}</Text>
                      <Text style={styles.challengeStatus}>
                        {challenge.completed
                          ? 'Completed! 🎉'
                          : `${daysDone}/${challenge.durationDays} days · ${pct}%`}
                      </Text>
                    </View>
                  </View>

                  {/* Progress bar */}
                  <View style={styles.challengeBar}>
                    <View style={[styles.challengeBarFill, {
                      width: `${pct}%` as any,
                      backgroundColor: challenge.completed ? colors.success : colors.warning,
                    }]} />
                  </View>

                  {/* Scrollable day dots */}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.challengeProgress}
                  >
                    {days.map(({ i, allDone }) => (
                      <View key={i} style={[
                        styles.challengeDay,
                        allDone && { backgroundColor: challenge.completed ? colors.success : colors.warning,
                          borderColor: challenge.completed ? colors.success : colors.warning },
                      ]}>
                        <Text style={[styles.challengeDayNum, allDone && { color: '#fff' }]}>{i + 1}</Text>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Day detail modal */}
      <Modal
        visible={!!selectedDate}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedDate(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedDate(null)}
        />
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          {selectedDate && (() => {
            const [y, mo, d] = selectedDate.split('-').map(Number);
            const dateObj = new Date(y, mo - 1, d);
            const label = selectedDate === today
              ? 'Today'
              : `${MONTH_NAMES_LONG[dateObj.getMonth()]} ${dateObj.getDate()}`;
            return (
              <>
                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>{label}</Text>
                  <TouchableOpacity onPress={() => setSelectedDate(null)} style={styles.sheetClose}>
                    <Text style={styles.sheetCloseText}>Done</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  {state.habits.map(habit => {
                    const log = state.logs.find(l => l.habitId === habit.id && l.date === selectedDate);
                    const count = log?.count ?? 0;
                    const isDone = count >= habit.target;

                    const handlePress = () => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      if (habit.type === 'binary') toggleHabit(habit, selectedDate);
                      else incrementHabit(habit, selectedDate);
                    };

                    return (
                      <TouchableOpacity
                        key={habit.id}
                        style={[styles.sheetRow, isDone && { borderLeftColor: habit.color }]}
                        onPress={handlePress}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.sheetCheck, isDone && { backgroundColor: habit.color, borderColor: habit.color }]}>
                          {isDone && <Text style={styles.sheetCheckMark}>✓</Text>}
                        </View>
                        <Text style={styles.sheetEmoji}>{habit.emoji}</Text>
                        <Text style={[styles.sheetHabitName, !isDone && { color: colors.textMuted }]} numberOfLines={1}>
                          {habit.name}
                        </Text>
                        {habit.type === 'volume' && (
                          <Text style={[styles.sheetCount, { color: isDone ? habit.color : colors.textMuted }]}>
                            {count}/{habit.target}
                          </Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                  <View style={{ height: 32 }} />
                </ScrollView>
              </>
            );
          })()}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 20 },
  header: { paddingTop: 16, paddingBottom: 16 },
  title: { fontSize: 30, fontFamily: fonts.serifBlack, color: colors.text, letterSpacing: -0.3 },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1, backgroundColor: colors.surface, borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  statEmoji: { fontSize: 20, marginBottom: 6 },
  statNum: { fontSize: 28, fontFamily: fonts.serifBlack, color: colors.text, letterSpacing: -0.5 },
  statLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600', marginTop: 2, textAlign: 'center' },

  // Calendar
  calCard: {
    backgroundColor: colors.surface, borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: colors.border, marginBottom: 16,
  },
  calHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16,
  },
  calNavBtn: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: colors.surfaceHigh,
    alignItems: 'center', justifyContent: 'center',
  },
  calNavBtnDisabled: { opacity: 0.3 },
  calNavArrow: { fontSize: 22, color: colors.text, fontWeight: '300', lineHeight: 28 },
  calMonthLabel: { fontSize: 16, fontWeight: '700', color: colors.text },

  dayLabels: { flexDirection: 'row', marginBottom: 6 },
  dayLabelCell: { width: CELL, alignItems: 'center' },
  dayLabelText: { fontSize: 11, fontWeight: '600', color: colors.textMuted },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  cell: {
    width: CELL, height: CELL, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.border + '40',
  },
  cellToday: { borderWidth: 2, borderColor: colors.accent },
  cellFuture: { backgroundColor: 'transparent' },
  cellText: { fontSize: 12, fontWeight: '500', color: colors.textSub },
  cellTextToday: { color: colors.accent, fontWeight: '800' },

  legend: { flexDirection: 'row', gap: 16, marginTop: 12, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 11, color: colors.textMuted, fontWeight: '500' },

  // Per-habit
  section: {
    backgroundColor: colors.surface, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: colors.border, marginBottom: 16, gap: 12,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.textSub, marginBottom: 4 },
  habitStat: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  habitStatLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 },
  habitStatEmoji: { fontSize: 16, flexShrink: 0 },
  habitStatName: { fontSize: 13, fontWeight: '500', color: colors.text, flex: 1 },
  habitStatRight: { flexDirection: 'row', alignItems: 'center', gap: 8, width: 110 },
  habitBarBg: { flex: 1, height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' },
  habitBarFill: { height: '100%', borderRadius: 3 },
  habitPct: { fontSize: 12, fontWeight: '700', width: 34, textAlign: 'right' },

  // Challenge
  challengeSection: { marginBottom: 16 },
  challengeCard: {
    backgroundColor: colors.surface, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: colors.warning + '40', marginTop: 10,
  },
  challengeTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  challengeIcon: { fontSize: 30 },
  challengeName: { fontSize: 16, fontWeight: '700', color: colors.text },
  challengeStatus: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  challengeBar: {
    height: 4, backgroundColor: colors.border, borderRadius: 2,
    overflow: 'hidden', marginBottom: 12,
  },
  challengeBarFill: { height: '100%', borderRadius: 2 },
  challengeProgress: { flexDirection: 'row', gap: 8, paddingBottom: 4 },
  challengeDay: {
    width: 40, height: 40, borderRadius: 20, borderWidth: 2,
    borderColor: colors.warning + '60', alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surfaceHigh, flexShrink: 0,
  },
  challengeDayNum: { fontSize: 13, fontWeight: '800', color: colors.warning },

  // Day detail modal
  modalOverlay: {
    flex: 1, backgroundColor: '#00000080',
  },
  sheet: {
    backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderWidth: 1, borderColor: colors.border, paddingHorizontal: 20, paddingBottom: 0,
    maxHeight: '70%',
  },
  sheetHandle: {
    width: 36, height: 4, backgroundColor: colors.border, borderRadius: 2,
    alignSelf: 'center', marginTop: 12, marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 16,
  },
  sheetTitle: { fontSize: 20, fontFamily: fonts.serif, color: colors.text },
  sheetClose: {
    backgroundColor: colors.accent, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6,
  },
  sheetCloseText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  sheetRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.border,
    borderLeftWidth: 3, borderLeftColor: 'transparent',
  },
  sheetCheck: {
    width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  sheetCheckMark: { fontSize: 13, fontWeight: '900', color: '#fff' },
  sheetEmoji: { fontSize: 18, flexShrink: 0 },
  sheetHabitName: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  sheetCount: { fontSize: 13, fontWeight: '700' },
});
