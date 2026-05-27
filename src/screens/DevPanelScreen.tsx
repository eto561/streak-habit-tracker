import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { useApp } from '../context/AppContext';
import { colors, fonts } from '../theme';
import { todayStr } from '../storage';

export default function DevPanelScreen() {
  const {
    state,
    devMarkAllDoneToday,
    devMarkChallengeDays,
    devClearToday,
    devResetAll,
    devUnlockChallenge,
  } = useApp();

  const action = (label: string, fn: () => void, destructive = false) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (destructive) {
      Alert.alert('Confirm', `${label}?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', style: 'destructive', onPress: fn },
      ]);
    } else {
      fn();
    }
  };

  const listNotifications = async () => {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    if (scheduled.length === 0) {
      Alert.alert('Notifications', 'No scheduled notifications.');
    } else {
      const lines = scheduled.map(n =>
        `• ${n.content.title}: ${JSON.stringify(n.trigger)}`
      ).join('\n');
      Alert.alert(`Scheduled (${scheduled.length})`, lines);
    }
  };

  const Row = ({ label, sub, onPress, color = colors.accent, destructive = false }:
    { label: string; sub?: string; onPress: () => void; color?: string; destructive?: boolean }) => (
    <TouchableOpacity
      style={[styles.row, destructive && styles.rowDestructive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, destructive && { color: '#EF4444' }]}>{label}</Text>
        {sub && <Text style={styles.rowSub}>{sub}</Text>}
      </View>
      <Text style={[styles.rowArrow, { color }]}>›</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <Text style={styles.title}>🛠️ Dev Panel</Text>
          <Text style={styles.sub}>Testing tools — not visible to end users</Text>
        </View>

        {/* State summary */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Current State</Text>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Date</Text>
            <Text style={styles.statValue}>{todayStr()}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Habits</Text>
            <Text style={styles.statValue}>{state.habits.length}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total logs</Text>
            <Text style={styles.statValue}>{state.logs.length}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Challenges</Text>
            <Text style={styles.statValue}>
              {state.challenges.length === 0
                ? 'None'
                : `${state.challenges.filter(c => !c.completed).length} active, ${state.challenges.filter(c => c.completed).length} done`}
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>User</Text>
            <Text style={styles.statValue}>{state.userName || '—'}</Text>
          </View>
        </View>

        {/* Today actions */}
        <Text style={styles.sectionLabel}>Today</Text>
        <View style={styles.card}>
          <Row
            label="✅ Mark all habits done today"
            sub="Simulates completing every habit right now"
            onPress={() => action('Mark all done today', devMarkAllDoneToday)}
          />
          <Row
            label="🗑️ Clear today's completions"
            sub="Resets all habit logs for today"
            onPress={() => action('Clear today', devClearToday)}
          />
        </View>

        {/* Challenge actions */}
        <Text style={styles.sectionLabel}>Challenge</Text>
        <View style={styles.card}>
          {[1, 2, 3].map(n => (
            <Row
              key={n}
              label={`📅 Simulate ${n} day${n > 1 ? 's' : ''} complete`}
              sub={`Marks all habits done for day${n > 1 ? 's' : ''} 1${n > 1 ? `–${n}` : ''} of the challenge`}
              onPress={() => action(`Simulate ${n} days`, () => devMarkChallengeDays(n))}
              color={colors.warning}
            />
          ))}
          <Row
            label="🥇 Force-complete the challenge"
            sub="Marks the challenge as won without needing data"
            onPress={() => action('Force-complete challenge', devUnlockChallenge)}
            color={colors.success}
          />
        </View>

        {/* Notifications */}
        <Text style={styles.sectionLabel}>Notifications</Text>
        <View style={styles.card}>
          <Row
            label="🔔 List scheduled notifications"
            sub="Shows all currently scheduled push notifications"
            onPress={listNotifications}
          />
        </View>

        {/* Danger zone */}
        <Text style={styles.sectionLabel}>Danger Zone</Text>
        <View style={styles.card}>
          <Row
            label="🔴 Reset all app data"
            sub="Clears habits, logs, challenge, and onboarding — restarts app"
            onPress={() => action('Reset all data', devResetAll, true)}
            color="#EF4444"
            destructive
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 20 },
  header: { paddingTop: 16, paddingBottom: 20 },
  title: { fontSize: 28, fontFamily: fonts.serifBlack, color: colors.text, letterSpacing: -0.3 },
  sub: { fontSize: 13, color: colors.textMuted, marginTop: 4 },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: colors.textMuted,
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8, marginTop: 4,
  },
  card: {
    backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1,
    borderColor: colors.border, overflow: 'hidden', marginBottom: 20,
  },
  cardTitle: {
    fontSize: 13, fontWeight: '700', color: colors.textSub,
    paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8,
  },
  statRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 8,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  statLabel: { fontSize: 13, color: colors.textMuted, fontWeight: '500' },
  statValue: { fontSize: 13, color: colors.text, fontWeight: '600', maxWidth: '60%', textAlign: 'right' },

  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  rowDestructive: {},
  rowLabel: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 2 },
  rowSub: { fontSize: 12, color: colors.textMuted },
  rowArrow: { fontSize: 20, fontWeight: '300' },
});
