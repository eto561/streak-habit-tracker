import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert,
  Modal, TextInput, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { colors, fonts } from '../theme';
import { RootStackParamList } from '../types';
import { formatReminderTime } from '../notifications';
import { DEFAULT_DAILY_REMINDERS } from '../storage';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const REMINDER_LABELS = ['Morning', 'Midday', 'Evening'];

export default function ManageScreen() {
  const navigation = useNavigation<Nav>();
  const { state, deleteHabit, updateDailyReminder } = useApp();
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftMessage, setDraftMessage] = useState('');

  const handleDelete = (habitId: string, habitName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Delete Habit', `Remove "${habitName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteHabit(habitId) },
    ]);
  };

  const handleEdit = (habitId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('CreateHabit', { habitId });
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <Text style={styles.title}>Manage</Text>
        </View>

        {/* Challenges section */}
        <Text style={styles.sectionLabel}>Challenges</Text>
        <TouchableOpacity
          style={styles.newChallengeBtn}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('CreateChallenge'); }}
        >
          <Text style={styles.newChallengeBtnIcon}>🏆</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.newChallengeBtnTitle}>New Challenge</Text>
            <Text style={styles.newChallengeBtnSub}>Set a goal with custom duration and habits</Text>
          </View>
          <Text style={styles.newChallengeBtnArrow}>›</Text>
        </TouchableOpacity>

        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>Habits</Text>
        <TouchableOpacity
          style={styles.newHabitBtn}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('CreateHabit', undefined); }}
        >
          <Text style={styles.newHabitBtnIcon}>✨</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.newHabitBtnTitle}>New Habit</Text>
            <Text style={styles.newHabitBtnSub}>Create a daily or volume-based habit</Text>
          </View>
          <Text style={styles.newHabitBtnArrow}>›</Text>
        </TouchableOpacity>

        {state.habits.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🌱</Text>
            <Text style={styles.emptyTitle}>No habits yet</Text>
            <Text style={styles.emptySub}>Tap above to create your first habit</Text>
          </View>
        ) : (
          <>
            <Text style={[styles.sectionLabel, { marginTop: 16 }]}>My Habits</Text>
            <View style={styles.card}>
              {state.habits.map((habit, i) => (
                <TouchableOpacity
                  key={habit.id}
                  style={[styles.row, i === 0 && styles.rowFirst]}
                  onPress={() => handleEdit(habit.id)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.emojiBox, { backgroundColor: habit.color + '20', borderColor: habit.color + '40' }]}>
                    <Text style={styles.emoji}>{habit.emoji}</Text>
                  </View>

                  <View style={styles.rowBody}>
                    <Text style={styles.habitName} numberOfLines={1}>{habit.name}</Text>
                    <View style={styles.metaRow}>
                      <View style={[styles.typeBadge, { backgroundColor: habit.color + '20' }]}>
                        <Text style={[styles.typeBadgeText, { color: habit.color }]}>
                          {habit.type === 'binary' ? 'Daily' : `×${habit.target}`}
                        </Text>
                      </View>
                      {habit.reminderTime ? (
                        <Text style={styles.reminder}>
                          🔔 {formatReminderTime(habit.reminderTime)}
                        </Text>
                      ) : (
                        <Text style={styles.noReminder}>No reminder</Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.rowActions}>
                    <TouchableOpacity
                      style={styles.editBtn}
                      onPress={() => handleEdit(habit.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={styles.editBtnText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteBtn}
                      onPress={() => handleDelete(habit.id, habit.name)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={styles.deleteBtnText}>🗑️</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* Daily Reminders */}
        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>Daily Reminders</Text>
        <View style={styles.card}>
          {state.dailyReminders.map((reminder, i) => (
            <View key={i} style={[styles.row, i === 0 && styles.rowFirst]}>
              <View style={styles.rowBody}>
                <View style={styles.reminderTopRow}>
                  <Text style={styles.reminderLabel}>{REMINDER_LABELS[i]}</Text>
                  <Text style={styles.reminderTime}>
                    {formatReminderTime({ hour: reminder.hour, minute: reminder.minute })}
                  </Text>
                </View>
                <Text style={[styles.reminderMessage, !reminder.enabled && { color: colors.textMuted }]}
                  numberOfLines={2}>
                  {reminder.message}
                </Text>
              </View>
              <View style={styles.reminderRight}>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => { setDraftMessage(reminder.message); setEditingIndex(i); }}
                >
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>
                <Switch
                  value={reminder.enabled}
                  onValueChange={v => {
                    Haptics.selectionAsync();
                    updateDailyReminder(i, { enabled: v });
                  }}
                  trackColor={{ false: colors.border, true: colors.accent + '80' }}
                  thumbColor={reminder.enabled ? colors.accent : colors.textMuted}
                />
              </View>
            </View>
          ))}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* Edit reminder message modal */}
      <Modal
        visible={editingIndex !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingIndex(null)}
      >
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setEditingIndex(null)} />
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>
            {editingIndex !== null ? REMINDER_LABELS[editingIndex] : ''} Reminder Message
          </Text>
          <TextInput
            style={styles.messageInput}
            value={draftMessage}
            onChangeText={setDraftMessage}
            placeholder="Enter reminder message…"
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={120}
            autoFocus
          />
          <Text style={styles.charCount}>{draftMessage.length}/120</Text>
          <TouchableOpacity
            style={styles.resetBtn}
            onPress={() => editingIndex !== null && setDraftMessage(DEFAULT_DAILY_REMINDERS[editingIndex].message)}
          >
            <Text style={styles.resetBtnText}>↺ Reset to default</Text>
          </TouchableOpacity>
          <View style={styles.sheetActions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditingIndex(null)}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={() => {
                if (editingIndex !== null && draftMessage.trim()) {
                  updateDailyReminder(editingIndex, { message: draftMessage.trim() });
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                }
                setEditingIndex(null);
              }}
            >
              <Text style={styles.saveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
          <View style={{ height: 24 }} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 20 },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 16, paddingBottom: 20,
  },
  title: { fontSize: 30, fontFamily: fonts.serifBlack, color: colors.text, letterSpacing: -0.3 },
  newHabitBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1,
    borderColor: colors.accent + '50', padding: 14, marginBottom: 4,
  },
  newHabitBtnIcon: { fontSize: 22 },
  newHabitBtnTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 2 },
  newHabitBtnSub: { fontSize: 12, color: colors.textMuted },
  newHabitBtnArrow: { fontSize: 22, color: colors.textMuted, fontWeight: '300' },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: colors.textMuted,
    letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 10,
  },

  card: {
    backgroundColor: colors.surface, borderRadius: 16,
    borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
  },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 14, paddingVertical: 14,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  rowFirst: { borderTopWidth: 0 },

  emojiBox: {
    width: 44, height: 44, borderRadius: 12, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  emoji: { fontSize: 22 },

  rowBody: { flex: 1, minWidth: 0 },
  habitName: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 5 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typeBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  typeBadgeText: { fontSize: 11, fontWeight: '700' },
  reminder: { fontSize: 11, color: colors.textSub },
  noReminder: { fontSize: 11, color: colors.textMuted },

  rowActions: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0 },
  editBtn: {
    backgroundColor: colors.surfaceHigh, borderRadius: 8, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 5,
  },
  editBtnText: { fontSize: 12, fontWeight: '600', color: colors.textSub },
  deleteBtn: { padding: 4 },
  deleteBtnText: { fontSize: 16 },

  newChallengeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1,
    borderColor: colors.warning + '50', padding: 14, marginBottom: 4,
  },
  newChallengeBtnIcon: { fontSize: 22 },
  newChallengeBtnTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 2 },
  newChallengeBtnSub: { fontSize: 12, color: colors.textMuted },
  newChallengeBtnArrow: { fontSize: 22, color: colors.textMuted, fontWeight: '300' },

  // Daily reminder row
  reminderTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  reminderLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  reminderTime: { fontSize: 12, color: colors.textMuted, fontWeight: '500' },
  reminderMessage: { fontSize: 12, color: colors.textSub, lineHeight: 17 },
  reminderRight: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },

  // Edit reminder modal
  modalOverlay: { flex: 1, backgroundColor: '#00000080' },
  sheet: {
    backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderWidth: 1, borderColor: colors.border, paddingHorizontal: 20,
  },
  sheetHandle: {
    width: 36, height: 4, backgroundColor: colors.border, borderRadius: 2,
    alignSelf: 'center', marginTop: 12, marginBottom: 16,
  },
  sheetTitle: { fontSize: 16, fontFamily: fonts.serif, color: colors.text, marginBottom: 14 },
  messageInput: {
    backgroundColor: colors.surfaceHigh, borderRadius: 12, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: colors.text, minHeight: 80, textAlignVertical: 'top', lineHeight: 22,
  },
  charCount: { fontSize: 11, color: colors.textMuted, textAlign: 'right', marginTop: 4, marginBottom: 12 },
  resetBtn: { alignSelf: 'flex-start', marginBottom: 16 },
  resetBtnText: { fontSize: 13, color: colors.accent, fontWeight: '600' },
  sheetActions: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1, borderRadius: 12, borderWidth: 1, borderColor: colors.border,
    paddingVertical: 13, alignItems: 'center',
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: colors.textSub },
  saveBtn: { flex: 1, backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  saveBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyEmoji: { fontSize: 52, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 6 },
  emptySub: { fontSize: 14, color: colors.textMuted },
});
