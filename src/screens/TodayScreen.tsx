import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  SafeAreaView, Animated, Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import HabitCard from '../components/HabitCard';
import { colors, fonts } from '../theme';
import { RootStackParamList } from '../types';
import { todayStr } from '../storage';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const formatDate = (dateStr: string): string => {
  const d = new Date(dateStr + 'T00:00:00');
  const today = todayStr();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateStr === today) return 'Today';
  if (dateStr === yesterday.toISOString().split('T')[0]) return 'Yesterday';
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
};

const addDays = (dateStr: string, n: number): string => {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const date = new Date(y, mo - 1, d + n);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

function ChallengeCard({
  challenge, daysDone, habits, onDelete, completed,
}: {
  challenge: import('../types').Challenge;
  daysDone: number;
  habits: import('../types').Habit[];
  onDelete: () => void;
  completed: boolean;
}) {
  const { durationDays } = challenge;
  const pct = durationDays > 0 ? daysDone / durationDays : 0;
  const accentColor = completed ? colors.success : colors.warning;

  const trackingEmojis = challenge.habitIds.length > 0
    ? challenge.habitIds.map(id => habits.find(h => h.id === id)?.emoji).filter(Boolean).join(' ')
    : null;

  return (
    <View style={[cStyles.card, { borderColor: accentColor + '50' }]}>
      {/* header */}
      <View style={cStyles.header}>
        <Text style={cStyles.title}>{completed ? '🥇' : '🏆'} {challenge.title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {!completed && <Text style={[cStyles.count, { color: accentColor }]}>{daysDone}/{durationDays} days</Text>}
          <TouchableOpacity onPress={onDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={{ color: colors.textMuted, fontSize: 18, lineHeight: 20 }}>···</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* progress bar */}
      <View style={cStyles.barBg}>
        <View style={[cStyles.barFill, { width: `${Math.round(pct * 100)}%` as any, backgroundColor: accentColor }]} />
      </View>

      {/* horizontally scrollable dots */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={cStyles.dotRow}
      >
        {Array.from({ length: durationDays }).map((_, i) => {
          const done = i < daysDone;
          const isCurrent = !completed && i === daysDone;
          return (
            <View key={i} style={[
              cStyles.dot,
              done && { backgroundColor: accentColor, borderColor: accentColor },
              isCurrent && { borderColor: accentColor, borderWidth: 2 },
            ]}>
              {done
                ? <Text style={cStyles.dotCheck}>✓</Text>
                : <Text style={[cStyles.dotNum, isCurrent && { color: accentColor }]}>{i + 1}</Text>}
            </View>
          );
        })}
      </ScrollView>

      {trackingEmojis && <Text style={cStyles.sub}>Tracking: {trackingEmojis}</Text>}
      <Text style={cStyles.sub}>
        {completed
          ? 'You crushed it 🎉'
          : daysDone === 0
          ? 'Complete your habits today to start your streak'
          : daysDone < durationDays
          ? `${durationDays - daysDone} day${durationDays - daysDone > 1 ? 's' : ''} to go — keep it up!`
          : 'All days complete! Claiming reward…'}
      </Text>
    </View>
  );
}

const cStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1,
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12,
  },
  title: { fontSize: 14, fontWeight: '700', color: colors.text, flex: 1, marginRight: 8 },
  count: { fontSize: 13, fontWeight: '700' },
  barBg: { height: 4, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden', marginBottom: 12 },
  barFill: { height: '100%', borderRadius: 2 },
  dotRow: { flexDirection: 'row', gap: 8, paddingBottom: 12 },
  dot: {
    width: 40, height: 40, borderRadius: 20, flexShrink: 0,
    backgroundColor: colors.surfaceHigh, borderWidth: 1.5, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  dotNum: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  dotCheck: { fontSize: 13, fontWeight: '900', color: '#fff' },
  sub: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
});

export default function TodayScreen() {
  const navigation = useNavigation<Nav>();
  const {
    state, isHabitDone, getHabitCount, toggleHabit, incrementHabit,
    allDoneForDate, deleteHabit, deleteChallenge, getChallengeDaysDone,
    checkAndCompleteChallengeIfDone, markChallengeComplete,
  } = useApp();

  const today = todayStr();
  const [viewingDate, setViewingDate] = useState(today);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const celebrationShownRef = useRef(false);
  const prevDoneRef = useRef(0);

  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';

  const total = state.habits.length;
  const done = state.habits.filter(h => isHabitDone(h, viewingDate)).length;
  const pct = total === 0 ? 0 : done / total;

  const isViewingToday = viewingDate === today;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: pct,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [pct]);

  useEffect(() => {
    if (!isViewingToday) return;
    const isNowAllDone = allDoneForDate(viewingDate);
    if (isNowAllDone && prevDoneRef.current < total && !celebrationShownRef.current && total > 0) {
      celebrationShownRef.current = true;
      const challengeDone = checkAndCompleteChallengeIfDone();
      if (challengeDone) markChallengeComplete();
      setTimeout(() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.navigate('Celebration');
      }, 300);
    }
    if (!isNowAllDone) celebrationShownRef.current = false;
    prevDoneRef.current = done;
  }, [done, isViewingToday]);

  // Reset celebration gate when date changes
  useEffect(() => {
    celebrationShownRef.current = false;
    prevDoneRef.current = 0;
  }, [viewingDate]);

  const handleLongPress = (habitId: string, habitName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(habitName, undefined, [
      {
        text: '✏️ Edit / Change Reminder',
        onPress: () => navigation.navigate('CreateHabit', { habitId }),
      },
      {
        text: '🗑️ Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Delete Habit', `Remove "${habitName}"?`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => deleteHabit(habitId) },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const activeChallenges = state.challenges.filter(c => !c.completed);
  const completedChallenges = state.challenges.filter(c => c.completed);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.date}>{DAYS_LONG[now.getDay()]}</Text>
            <Text style={styles.greeting}>{greeting}, {state.userName} 👋</Text>
          </View>
        </View>

        {/* Date navigator */}
        <View style={styles.dateNav}>
          <TouchableOpacity
            style={styles.dateNavBtn}
            onPress={() => { Haptics.selectionAsync(); setViewingDate(d => addDays(d, -1)); }}
          >
            <Text style={styles.dateNavArrow}>‹</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setViewingDate(today)}>
            <Text style={styles.dateNavLabel}>{formatDate(viewingDate)}</Text>
            {!isViewingToday && (
              <Text style={styles.dateNavSub}>Tap to return to today</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.dateNavBtn, isViewingToday && styles.dateNavBtnDisabled]}
            onPress={() => {
              if (!isViewingToday) {
                Haptics.selectionAsync();
                setViewingDate(d => addDays(d, 1));
              }
            }}
            disabled={isViewingToday}
          >
            <Text style={[styles.dateNavArrow, isViewingToday && { color: colors.textMuted }]}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Past day banner */}
        {!isViewingToday && (
          <View style={styles.pastBanner}>
            <Text style={styles.pastBannerText}>📅 Editing past day — changes are saved retroactively</Text>
          </View>
        )}

        {/* Progress card */}
        <View style={styles.progressCard}>
          <View style={styles.progressTop}>
            <View>
              <Text style={styles.progressLabel}>
                {isViewingToday ? "Today's Progress" : `${formatDate(viewingDate)}'s Progress`}
              </Text>
              <Text style={styles.progressFraction}>{done} of {total} done</Text>
            </View>
            <Text style={styles.progressPct}>{Math.round(pct * 100)}%</Text>
          </View>
          <View style={styles.barBg}>
            <Animated.View style={[styles.barFill, { width: progressWidth }]} />
          </View>
        </View>

        {/* Challenge cards */}
        {activeChallenges.map(challenge => {
          const daysDone = getChallengeDaysDone(challenge);
          return (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              daysDone={daysDone}
              habits={state.habits}
              onDelete={() => Alert.alert(challenge.title, undefined, [
                { text: 'Delete', style: 'destructive', onPress: () => deleteChallenge(challenge.id) },
                { text: 'Cancel', style: 'cancel' },
              ])}
              completed={false}
            />
          );
        })}

        {completedChallenges.map(challenge => (
          <ChallengeCard
            key={challenge.id}
            challenge={challenge}
            daysDone={challenge.durationDays}
            habits={state.habits}
            onDelete={() => deleteChallenge(challenge.id)}
            completed
          />
        ))}


        {/* Habits */}
        {total === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🌱</Text>
            <Text style={styles.emptyTitle}>No habits yet</Text>
            <Text style={styles.emptySub}>Tap + to create your first habit</Text>
          </View>
        ) : (
          <>
            <Text style={styles.sectionLabel}>Habits</Text>
            {state.habits.map(habit => (
              <HabitCard
                key={habit.id}
                habit={habit}
                isDone={isHabitDone(habit, viewingDate)}
                count={getHabitCount(habit.id, viewingDate)}
                onPress={() => {
                  if (habit.type === 'binary') toggleHabit(habit, viewingDate);
                  else incrementHabit(habit, viewingDate);
                }}
                onLongPress={() => handleLongPress(habit.id, habit.name)}
              />
            ))}
          </>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 16 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: 12,
  },
  date: {
    fontSize: 12, fontWeight: '600', color: colors.textMuted,
    letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4,
  },
  greeting: { fontSize: 26, fontFamily: fonts.serifBlack, color: colors.text, letterSpacing: -0.3 },

  // Date navigator
  dateNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1,
    borderColor: colors.border, paddingVertical: 10, paddingHorizontal: 8, marginBottom: 12,
  },
  dateNavBtn: {
    width: 36, height: 36, alignItems: 'center', justifyContent: 'center',
    borderRadius: 10, backgroundColor: colors.surfaceHigh,
  },
  dateNavBtnDisabled: { opacity: 0.3 },
  dateNavArrow: { fontSize: 22, color: colors.text, fontWeight: '300', lineHeight: 28 },
  dateNavLabel: { fontSize: 16, fontWeight: '700', color: colors.text, textAlign: 'center' },
  dateNavSub: { fontSize: 11, color: colors.accent, textAlign: 'center', marginTop: 2 },

  pastBanner: {
    backgroundColor: colors.accent + '20', borderRadius: 10, borderWidth: 1,
    borderColor: colors.accent + '40', paddingVertical: 8, paddingHorizontal: 12, marginBottom: 12,
  },
  pastBannerText: { fontSize: 12, color: '#A78BFA', fontWeight: '500' },

  progressCard: {
    backgroundColor: colors.surface, borderRadius: 18, padding: 18,
    marginBottom: 14, borderWidth: 1, borderColor: colors.border,
  },
  progressTop: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: 14,
  },
  progressLabel: { fontSize: 13, fontWeight: '600', color: colors.textSub, marginBottom: 2 },
  progressFraction: { fontSize: 15, fontWeight: '700', color: colors.text },
  progressPct: { fontSize: 34, fontFamily: fonts.serifBlack, color: colors.accent, letterSpacing: -0.5 },
  barBg: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 3 },



  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: colors.textMuted,
    letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 12, marginTop: 6,
  },
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyEmoji: { fontSize: 52, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 6 },
  emptySub: { fontSize: 14, color: colors.textMuted },
});
