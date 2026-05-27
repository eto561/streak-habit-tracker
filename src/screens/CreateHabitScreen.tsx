import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { colors, HABIT_EMOJIS, HABIT_COLORS } from '../theme';
import { HabitType, RootStackParamList } from '../types';
import { scheduleHabitReminder, cancelHabitReminder, formatReminderTime } from '../notifications';

const uid = () => Math.random().toString(36).slice(2);

type RouteType = RouteProp<RootStackParamList, 'CreateHabit'>;

export default function CreateHabitScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteType>();
  const { addHabit, updateHabit, state } = useApp();

  const editingHabit = route.params?.habitId
    ? state.habits.find(h => h.id === route.params!.habitId)
    : undefined;
  const isEditing = !!editingHabit;

  const [name, setName] = useState(editingHabit?.name ?? '');
  const [emoji, setEmoji] = useState(editingHabit?.emoji ?? '🎯');
  const [color, setColor] = useState(editingHabit?.color ?? HABIT_COLORS[0]);
  const [type, setType] = useState<HabitType>(editingHabit?.type ?? 'binary');
  const [target, setTarget] = useState(editingHabit?.target ?? 3);
  const [reminderEnabled, setReminderEnabled] = useState(!!editingHabit?.reminderTime);
  const [reminderHour, setReminderHour] = useState(editingHabit?.reminderTime?.hour ?? 8);
  const [reminderMinute, setReminderMinute] = useState(editingHabit?.reminderTime?.minute ?? 0);
  const [useCustomMessage, setUseCustomMessage] = useState(!!editingHabit?.reminderMessage);
  const [customMessage, setCustomMessage] = useState(editingHabit?.reminderMessage ?? '');

  const STANDARD_MESSAGE = "Time for your habit! Don't break the streak 💪";

  const canSave = name.trim().length > 0;

  const reminderTime = reminderEnabled ? { hour: reminderHour, minute: reminderMinute } : null;
  const reminderMessage = reminderEnabled && useCustomMessage && customMessage.trim()
    ? customMessage.trim() : null;

  const save = async () => {
    if (!canSave) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    if (isEditing && editingHabit) {
      const updated = { ...editingHabit, name: name.trim(), emoji, color, type, target: type === 'binary' ? 1 : target, reminderTime, reminderMessage };
      updateHabit(updated);
      if (reminderTime) {
        scheduleHabitReminder(updated);
      } else {
        cancelHabitReminder(updated.id);
      }
    } else {
      const habit = {
        id: uid(), name: name.trim(), emoji, color, type,
        target: type === 'binary' ? 1 : target,
        createdAt: new Date().toISOString(),
        reminderTime,
        reminderMessage,
      };
      addHabit(habit);
      if (reminderTime) scheduleHabitReminder(habit);
    }
    navigation.goBack();
  };

  const adjustHour = (delta: number) =>
    setReminderHour(h => (h + delta + 24) % 24);

  const adjustMinute = (delta: number) =>
    setReminderMinute(m => (m + delta + 60) % 60);

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* Header */}
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={styles.cancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.title}>{isEditing ? 'Edit Habit' : 'New Habit'}</Text>
            <TouchableOpacity
              onPress={save}
              style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
              disabled={!canSave}
            >
              <Text style={styles.saveBtnText}>{isEditing ? 'Update' : 'Save'}</Text>
            </TouchableOpacity>
          </View>

          {/* Preview */}
          <View style={[styles.preview, { borderColor: color + '60' }]}>
            <View style={[styles.previewIcon, { backgroundColor: color + '20' }]}>
              <Text style={styles.previewEmoji}>{emoji}</Text>
            </View>
            <Text style={styles.previewName} numberOfLines={1}>
              {name || 'Habit name'}
            </Text>
            <View style={[styles.previewCheck, { backgroundColor: color }]}>
              <Text style={styles.previewCheckMark}>✓</Text>
            </View>
          </View>

          {/* Name */}
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Drink 8 glasses of water"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
            maxLength={60}
            returnKeyType="done"
          />

          {/* Emoji */}
          <Text style={styles.label}>Emoji</Text>
          <View style={styles.emojiGrid}>
            {HABIT_EMOJIS.map(e => (
              <TouchableOpacity
                key={e}
                style={[styles.emojiBtn, emoji === e && { backgroundColor: color + '30', borderColor: color }]}
                onPress={() => { Haptics.selectionAsync(); setEmoji(e); }}
              >
                <Text style={styles.emojiChar}>{e}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Color */}
          <Text style={styles.label}>Color</Text>
          <View style={styles.colorRow}>
            {HABIT_COLORS.map(c => (
              <TouchableOpacity
                key={c}
                style={[styles.colorSwatch, { backgroundColor: c }, color === c && styles.colorSelected]}
                onPress={() => { Haptics.selectionAsync(); setColor(c); }}
              />
            ))}
          </View>

          {/* Type */}
          <Text style={styles.label}>Type</Text>
          <View style={styles.typeRow}>
            <TouchableOpacity
              style={[styles.typeBtn, type === 'binary' && { backgroundColor: color, borderColor: color }]}
              onPress={() => setType('binary')}
            >
              <Text style={[styles.typeBtnText, type === 'binary' && { color: '#fff' }]}>✓ Daily (once)</Text>
              <Text style={[styles.typeBtnSub, type === 'binary' && { color: '#fff9' }]}>Mark done once per day</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeBtn, type === 'volume' && { backgroundColor: color, borderColor: color }]}
              onPress={() => setType('volume')}
            >
              <Text style={[styles.typeBtnText, type === 'volume' && { color: '#fff' }]}>🔢 Volume</Text>
              <Text style={[styles.typeBtnSub, type === 'volume' && { color: '#fff9' }]}>Hit a count target each day</Text>
            </TouchableOpacity>
          </View>

          {/* Target (volume only) */}
          {type === 'volume' && (
            <>
              <Text style={styles.label}>Daily Target</Text>
              <View style={styles.targetRow}>
                <TouchableOpacity style={styles.targetBtn} onPress={() => setTarget(t => Math.max(2, t - 1))}>
                  <Text style={styles.targetBtnText}>−</Text>
                </TouchableOpacity>
                <View style={[styles.targetDisplay, { borderColor: color }]}>
                  <Text style={[styles.targetNum, { color }]}>{target}</Text>
                  <Text style={styles.targetUnit}>times/day</Text>
                </View>
                <TouchableOpacity style={styles.targetBtn} onPress={() => setTarget(t => Math.min(20, t + 1))}>
                  <Text style={styles.targetBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* Reminder */}
          <View style={styles.reminderSection}>
            <View style={styles.reminderToggleRow}>
              <View>
                <Text style={styles.reminderTitle}>Daily Reminder</Text>
                <Text style={styles.reminderSub}>
                  {reminderEnabled
                    ? `Notify me at ${formatReminderTime({ hour: reminderHour, minute: reminderMinute })}`
                    : 'No reminder set'}
                </Text>
              </View>
              <Switch
                value={reminderEnabled}
                onValueChange={v => { Haptics.selectionAsync(); setReminderEnabled(v); }}
                trackColor={{ false: colors.border, true: color }}
                thumbColor="#fff"
              />
            </View>

            {reminderEnabled && (
              <>
              <View style={styles.timePicker}>
                {/* Hour */}
                <View style={styles.timeUnit}>
                  <TouchableOpacity style={styles.timeBtn} onPress={() => adjustHour(1)}>
                    <Text style={styles.timeBtnText}>▲</Text>
                  </TouchableOpacity>
                  <View style={[styles.timeDisplay, { borderColor: color }]}>
                    <Text style={[styles.timeNum, { color }]}>
                      {(reminderHour % 12 === 0 ? 12 : reminderHour % 12).toString().padStart(2, '0')}
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.timeBtn} onPress={() => adjustHour(-1)}>
                    <Text style={styles.timeBtnText}>▼</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.timeSep}>:</Text>

                {/* Minute */}
                <View style={styles.timeUnit}>
                  <TouchableOpacity style={styles.timeBtn} onPress={() => adjustMinute(5)}>
                    <Text style={styles.timeBtnText}>▲</Text>
                  </TouchableOpacity>
                  <View style={[styles.timeDisplay, { borderColor: color }]}>
                    <Text style={[styles.timeNum, { color }]}>
                      {reminderMinute.toString().padStart(2, '0')}
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.timeBtn} onPress={() => adjustMinute(-5)}>
                    <Text style={styles.timeBtnText}>▼</Text>
                  </TouchableOpacity>
                </View>

                {/* AM/PM */}
                <View style={styles.ampmCol}>
                  <TouchableOpacity
                    style={[styles.ampmBtn, reminderHour < 12 && { backgroundColor: color }]}
                    onPress={() => reminderHour >= 12 && setReminderHour(h => h - 12)}
                  >
                    <Text style={[styles.ampmText, reminderHour < 12 && { color: '#fff' }]}>AM</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.ampmBtn, reminderHour >= 12 && { backgroundColor: color }]}
                    onPress={() => reminderHour < 12 && setReminderHour(h => h + 12)}
                  >
                    <Text style={[styles.ampmText, reminderHour >= 12 && { color: '#fff' }]}>PM</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Message picker */}
              <View style={styles.messagePicker}>
                <TouchableOpacity
                  style={[styles.messageOption, !useCustomMessage && { borderColor: color, backgroundColor: color + '15' }]}
                  onPress={() => { Haptics.selectionAsync(); setUseCustomMessage(false); }}
                >
                  <View style={styles.messageOptionTop}>
                    <View style={[styles.messageRadio, !useCustomMessage && { backgroundColor: color, borderColor: color }]}>
                      {!useCustomMessage && <View style={styles.messageRadioDot} />}
                    </View>
                    <Text style={[styles.messageOptionLabel, !useCustomMessage && { color }]}>Standard</Text>
                  </View>
                  <Text style={styles.messageOptionText}>{STANDARD_MESSAGE}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.messageOption, useCustomMessage && { borderColor: color, backgroundColor: color + '15' }]}
                  onPress={() => { Haptics.selectionAsync(); setUseCustomMessage(true); }}
                >
                  <View style={styles.messageOptionTop}>
                    <View style={[styles.messageRadio, useCustomMessage && { backgroundColor: color, borderColor: color }]}>
                      {useCustomMessage && <View style={styles.messageRadioDot} />}
                    </View>
                    <Text style={[styles.messageOptionLabel, useCustomMessage && { color }]}>Custom</Text>
                  </View>
                  {useCustomMessage ? (
                    <TextInput
                      style={styles.messageInput}
                      value={customMessage}
                      onChangeText={setCustomMessage}
                      placeholder="Write your reminder message…"
                      placeholderTextColor={colors.textMuted}
                      multiline
                      maxLength={100}
                    />
                  ) : (
                    <Text style={styles.messageOptionText}>Write your own message</Text>
                  )}
                </TouchableOpacity>
              </View>
              </>
            )}
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  headerRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: 16, marginBottom: 8,
  },
  cancel: { fontSize: 16, color: colors.textSub, fontWeight: '500' },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  saveBtn: { backgroundColor: colors.accent, paddingHorizontal: 18, paddingVertical: 8, borderRadius: 10 },
  saveBtnDisabled: { opacity: 0.35 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  preview: {
    backgroundColor: colors.surface, borderRadius: 16, padding: 14,
    flexDirection: 'row', alignItems: 'center', borderWidth: 1, marginBottom: 28,
  },
  previewIcon: { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  previewEmoji: { fontSize: 22 },
  previewName: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  previewCheck: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  previewCheckMark: { color: '#fff', fontSize: 13, fontWeight: '800' },
  label: {
    fontSize: 11, fontWeight: '700', color: colors.textMuted,
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10, marginTop: 4,
  },
  input: {
    backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, color: colors.text, marginBottom: 24,
  },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  emojiBtn: {
    width: 46, height: 46, borderRadius: 12, borderWidth: 1.5,
    borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
  },
  emojiChar: { fontSize: 22 },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  colorSwatch: { width: 36, height: 36, borderRadius: 18 },
  colorSelected: { borderWidth: 3, borderColor: '#fff' },
  typeRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  typeBtn: {
    flex: 1, backgroundColor: colors.surface, borderRadius: 14,
    borderWidth: 1.5, borderColor: colors.border, padding: 14,
  },
  typeBtnText: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 4 },
  typeBtnSub: { fontSize: 11, color: colors.textMuted, lineHeight: 16 },
  targetRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 24 },
  targetBtn: {
    width: 48, height: 48, borderRadius: 14, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
  },
  targetBtnText: { fontSize: 22, color: colors.text, fontWeight: '300' },
  targetDisplay: {
    flex: 1, borderWidth: 1.5, borderRadius: 14, paddingVertical: 12, alignItems: 'center',
  },
  targetNum: { fontSize: 32, fontWeight: '900', letterSpacing: -1 },
  targetUnit: { fontSize: 12, color: colors.textMuted, fontWeight: '600', marginTop: 2 },

  // Reminder
  reminderSection: {
    backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1,
    borderColor: colors.border, overflow: 'hidden', marginTop: 8,
  },
  reminderToggleRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16,
  },
  reminderTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 2 },
  reminderSub: { fontSize: 12, color: colors.textMuted },
  timePicker: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 12, paddingVertical: 20, paddingHorizontal: 16,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  timeUnit: { alignItems: 'center', gap: 8 },
  timeBtn: {
    width: 40, height: 32, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surfaceHigh, borderRadius: 8,
  },
  timeBtnText: { color: colors.textSub, fontSize: 12, fontWeight: '700' },
  timeDisplay: {
    width: 72, height: 56, borderWidth: 2, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  timeNum: { fontSize: 28, fontWeight: '900', letterSpacing: -0.5 },
  timeSep: { fontSize: 28, fontWeight: '900', color: colors.textMuted, marginBottom: 4 },
  ampmCol: { gap: 6, marginLeft: 4 },
  ampmBtn: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
    backgroundColor: colors.surfaceHigh,
  },
  ampmText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },

  messagePicker: {
    borderTopWidth: 1, borderTopColor: colors.border,
    padding: 14, gap: 10,
  },
  messageOption: {
    borderRadius: 12, borderWidth: 1.5, borderColor: colors.border,
    padding: 12, gap: 8,
  },
  messageOptionTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  messageRadio: {
    width: 18, height: 18, borderRadius: 9, borderWidth: 1.5,
    borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
  },
  messageRadioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' },
  messageOptionLabel: { fontSize: 13, fontWeight: '700', color: colors.textSub },
  messageOptionText: { fontSize: 12, color: colors.textMuted, lineHeight: 17, paddingLeft: 26 },
  messageInput: {
    fontSize: 13, color: colors.text, lineHeight: 18,
    paddingLeft: 26, minHeight: 50, textAlignVertical: 'top',
  },
});
