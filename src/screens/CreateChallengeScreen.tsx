import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView, Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { colors, fonts } from '../theme';
import { Challenge } from '../types';
import { todayStr } from '../storage';

const uid = () => Math.random().toString(36).slice(2);

const DURATION_PRESETS = [3, 7, 14, 21, 30];

export default function CreateChallengeScreen() {
  const navigation = useNavigation();
  const { state, addChallenge } = useApp();

  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(7);
  const [customDuration, setCustomDuration] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [selectedHabitIds, setSelectedHabitIds] = useState<string[]>([]);

  const finalDuration = useCustom
    ? Math.max(1, Math.min(365, parseInt(customDuration) || 7))
    : duration;

  const toggleHabit = (habitId: string) => {
    Haptics.selectionAsync();
    setSelectedHabitIds(prev =>
      prev.includes(habitId) ? prev.filter(id => id !== habitId) : [...prev, habitId]
    );
  };

  const handleCreate = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      Alert.alert('Name required', 'Please give your challenge a name.');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const challenge: Challenge = {
      id: uid(),
      title: trimmed,
      durationDays: finalDuration,
      startDate: todayStr(),
      habitIds: selectedHabitIds,
      completed: false,
    };
    addChallenge(challenge);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.heading}>New Challenge</Text>
          <View style={{ width: 36 }} />
        </View>

        {/* Title input */}
        <Text style={styles.label}>Challenge name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Summer Fitness Push"
          placeholderTextColor={colors.textMuted}
          value={title}
          onChangeText={setTitle}
          autoFocus
          returnKeyType="done"
          maxLength={40}
        />

        {/* Duration */}
        <Text style={styles.label}>Duration</Text>
        <View style={styles.durationRow}>
          {DURATION_PRESETS.map(d => (
            <TouchableOpacity
              key={d}
              style={[styles.durationChip, !useCustom && duration === d && styles.durationChipActive]}
              onPress={() => { Haptics.selectionAsync(); setDuration(d); setUseCustom(false); }}
            >
              <Text style={[styles.durationChipText, !useCustom && duration === d && styles.durationChipTextActive]}>
                {d}d
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[styles.durationChip, useCustom && styles.durationChipActive, { minWidth: 52 }]}
            onPress={() => { Haptics.selectionAsync(); setUseCustom(true); }}
          >
            <Text style={[styles.durationChipText, useCustom && styles.durationChipTextActive]}>Custom</Text>
          </TouchableOpacity>
        </View>

        {useCustom && (
          <TextInput
            style={[styles.input, { marginTop: 8 }]}
            placeholder="Number of days (1–365)"
            placeholderTextColor={colors.textMuted}
            value={customDuration}
            onChangeText={setCustomDuration}
            keyboardType="number-pad"
            returnKeyType="done"
          />
        )}

        <Text style={styles.durationHint}>
          {finalDuration} day{finalDuration !== 1 ? 's' : ''} — ends around{' '}
          {(() => {
            const d = new Date(todayStr() + 'T12:00:00');
            d.setDate(d.getDate() + finalDuration - 1);
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          })()}
        </Text>

        {/* Habits */}
        <Text style={styles.label}>Track habits</Text>
        <Text style={styles.sublabel}>
          {selectedHabitIds.length === 0
            ? 'All habits (tap to select specific ones)'
            : `${selectedHabitIds.length} selected`}
        </Text>

        {state.habits.length === 0 ? (
          <View style={styles.emptyHabits}>
            <Text style={styles.emptyHabitsText}>No habits yet — create some first</Text>
          </View>
        ) : (
          <View style={styles.habitList}>
            {state.habits.map(habit => {
              const selected = selectedHabitIds.includes(habit.id);
              return (
                <TouchableOpacity
                  key={habit.id}
                  style={[styles.habitRow, selected && { borderColor: habit.color, backgroundColor: habit.color + '15' }]}
                  onPress={() => toggleHabit(habit.id)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.habitEmoji}>{habit.emoji}</Text>
                  <Text style={[styles.habitName, selected && { color: habit.color }]} numberOfLines={1}>
                    {habit.name}
                  </Text>
                  <View style={[styles.checkbox, selected && { backgroundColor: habit.color, borderColor: habit.color }]}>
                    {selected && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Create button */}
        <TouchableOpacity
          style={[styles.createBtn, !title.trim() && styles.createBtnDisabled]}
          onPress={handleCreate}
          disabled={!title.trim()}
        >
          <Text style={styles.createBtnText}>Start Challenge 🚀</Text>
        </TouchableOpacity>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 16, paddingBottom: 24,
  },
  closeBtn: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
  },
  closeBtnText: { fontSize: 14, color: colors.textSub, fontWeight: '600' },
  heading: { fontSize: 20, fontFamily: fonts.serif, color: colors.text },

  label: {
    fontSize: 12, fontWeight: '700', color: colors.textMuted,
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10, marginTop: 20,
  },
  sublabel: { fontSize: 12, color: colors.textMuted, marginBottom: 10, marginTop: -6 },

  input: {
    backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, color: colors.text,
  },

  durationRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  durationChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  durationChipActive: { backgroundColor: colors.accent + '20', borderColor: colors.accent },
  durationChipText: { fontSize: 13, fontWeight: '600', color: colors.textSub },
  durationChipTextActive: { color: colors.accent },
  durationHint: { fontSize: 12, color: colors.textMuted, marginTop: 10 },

  habitList: { gap: 8 },
  habitRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 12,
  },
  habitEmoji: { fontSize: 20 },
  habitName: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 1.5,
    borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
  },
  checkmark: { fontSize: 13, fontWeight: '800', color: '#fff' },

  emptyHabits: {
    backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1,
    borderColor: colors.border, padding: 16, alignItems: 'center',
  },
  emptyHabitsText: { fontSize: 13, color: colors.textMuted },

  createBtn: {
    backgroundColor: colors.accent, borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', marginTop: 28,
  },
  createBtnDisabled: { opacity: 0.35 },
  createBtnText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
});
