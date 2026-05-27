import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView, Animated, Platform, KeyboardAvoidingView,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { colors, fonts, PRESET_HABITS } from '../theme';
import { Habit, Challenge } from '../types';

type Step = 'welcome' | 'name' | 'habit' | 'challenge';
const STEPS: Step[] = ['welcome', 'name', 'habit', 'challenge'];

const uid = () => Math.random().toString(36).slice(2);

const FEATURES = [
  {
    emoji: '🎯',
    title: 'Build habits that stick',
    desc: 'Create daily or volume-based habits and check them off each day.',
  },
  {
    emoji: '🏆',
    title: '3-Day Kickstart challenge',
    desc: 'Complete all habits for 3 days straight to earn your first milestone.',
  },
  {
    emoji: '📊',
    title: 'Track your consistency',
    desc: 'A calendar shows every day — green means you nailed it.',
  },
  {
    emoji: '🔔',
    title: 'Smart reminders',
    desc: 'Set a custom notification time per habit so nothing slips.',
  },
];

export default function OnboardingScreen() {
  const { completeOnboarding } = useApp();
  const [step, setStep] = useState<Step>('welcome');
  const [name, setName] = useState('');
  const [selectedPresets, setSelectedPresets] = useState<number[]>([]);
  const MIN_HABITS = 3;
  const [startChallenge, setStartChallenge] = useState(true);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const advance = (nextStep: Step) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(slideAnim, { toValue: -24, duration: 120, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]).start(() => {
      setStep(nextStep);
      Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 300 }).start();
    });
  };

  const togglePreset = (i: number) => {
    Haptics.selectionAsync();
    setSelectedPresets(prev =>
      prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]
    );
  };

  const finish = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const habits: Habit[] = selectedPresets.map(i => {
      const p = PRESET_HABITS[i];
      return {
        id: uid(),
        name: p.name,
        emoji: p.emoji,
        color: p.color,
        type: 'binary',
        target: 1,
        createdAt: new Date().toISOString(),
        reminderTime: null,
        reminderMessage: null,
      };
    });
    const challenge: Challenge | null = startChallenge
      ? { id: uid(), title: '3-Day Kickstart', durationDays: 3, startDate: new Date().toISOString().split('T')[0], habitIds: [], completed: false }
      : null;
    completeOnboarding(name.trim() || 'Friend', habits, challenge);
  };

  const stepIndex = STEPS.indexOf(step);

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Progress dots */}
        <View style={styles.dots}>
          {STEPS.map((s, i) => (
            <View key={s} style={[styles.dot, i <= stepIndex && styles.dotActive, s === step && styles.dotCurrent]} />
          ))}
        </View>

        <Animated.View style={[{ flex: 1 }, { transform: [{ translateX: slideAnim }] }]}>

          {/* WELCOME */}
          {step === 'welcome' && (
            <ScrollView contentContainerStyle={styles.stepWrap} showsVerticalScrollIndicator={false}>
              <Text style={styles.welcomeEmoji}>⚡</Text>
              <Text style={styles.heading}>Build habits that{'\n'}actually last.</Text>
              <Text style={styles.sub}>Here's how Streak works:</Text>

              <View style={styles.featureList}>
                {FEATURES.map((f, i) => (
                  <View key={i} style={styles.featureRow}>
                    <View style={styles.featureIconBox}>
                      <Text style={styles.featureEmoji}>{f.emoji}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.featureTitle}>{f.title}</Text>
                      <Text style={styles.featureDesc}>{f.desc}</Text>
                    </View>
                  </View>
                ))}
              </View>

              <TouchableOpacity style={styles.btn} onPress={() => advance('name')}>
                <Text style={styles.btnText}>Get Started →</Text>
              </TouchableOpacity>
            </ScrollView>
          )}

          {/* NAME */}
          {step === 'name' && (
            <View style={styles.stepWrap}>
              <Text style={styles.big}>👋</Text>
              <Text style={styles.heading}>What's your name?</Text>
              <Text style={styles.sub}>We'll use this to greet you every day.</Text>
              <TextInput
                style={styles.input}
                placeholder="Your name…"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
                autoFocus
                returnKeyType="next"
                onSubmitEditing={() => name.trim() && advance('habit')}
              />
              <TouchableOpacity
                style={[styles.btn, !name.trim() && styles.btnDisabled]}
                onPress={() => name.trim() && advance('habit')}
                disabled={!name.trim()}
              >
                <Text style={styles.btnText}>Continue →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* HABIT */}
          {step === 'habit' && (
            <ScrollView contentContainerStyle={styles.stepWrap} showsVerticalScrollIndicator={false}>
              <Text style={styles.big}>🎯</Text>
              <Text style={styles.heading}>Choose your habits</Text>
              <Text style={styles.sub}>Select at least {MIN_HABITS} to get started.</Text>
              <Text style={styles.habitAddLater}>You can always add more habits later in the Manage tab.</Text>
              <View style={styles.habitCountRow}>
                {selectedPresets.length > 0 && (
                  <View style={[
                    styles.countBadge,
                    selectedPresets.length >= MIN_HABITS && { backgroundColor: colors.success + '25', borderColor: colors.success + '60' }
                  ]}>
                    <Text style={[
                      styles.countBadgeText,
                      selectedPresets.length >= MIN_HABITS && { color: colors.success }
                    ]}>
                      {selectedPresets.length >= MIN_HABITS ? '✓ ' : ''}{selectedPresets.length} selected
                    </Text>
                  </View>
                )}
              </View>
              <View style={styles.presetGrid}>
                {PRESET_HABITS.map((p, i) => {
                  const selected = selectedPresets.includes(i);
                  return (
                    <TouchableOpacity
                      key={i}
                      style={[styles.presetCard, selected && { borderColor: p.color, backgroundColor: p.color + '15' }]}
                      onPress={() => togglePreset(i)}
                    >
                      <Text style={styles.presetEmoji}>{p.emoji}</Text>
                      <Text style={[styles.presetName, selected && { color: p.color }]} numberOfLines={2}>
                        {p.name}
                      </Text>
                      <View style={[styles.presetCheck, selected && { backgroundColor: p.color, borderColor: p.color }]}>
                        {selected && <Text style={styles.presetCheckMark}>✓</Text>}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TouchableOpacity
                style={[styles.btn, selectedPresets.length < MIN_HABITS && styles.btnDisabled]}
                onPress={() => selectedPresets.length >= MIN_HABITS && advance('challenge')}
                disabled={selectedPresets.length < MIN_HABITS}
              >
                <Text style={styles.btnText}>
                  {selectedPresets.length < MIN_HABITS
                    ? `Pick ${MIN_HABITS - selectedPresets.length} more…`
                    : `Continue with ${selectedPresets.length} habits →`}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          )}

          {/* CHALLENGE */}
          {step === 'challenge' && (
            <View style={styles.stepWrap}>
              <Text style={styles.big}>🏆</Text>
              <Text style={styles.heading}>3-Day Kickstart</Text>
              <Text style={styles.sub}>
                Complete all your habits for 3 days straight and unlock your first achievement.
              </Text>
              <View style={styles.challengeCard}>
                <View style={styles.challengeRow}>
                  {['Day 1', 'Day 2', 'Day 3'].map((d, i) => (
                    <View key={i} style={styles.challengeDay}>
                      <View style={styles.challengeCircle}>
                        <Text style={styles.challengeNum}>{i + 1}</Text>
                      </View>
                      <Text style={styles.challengeDayLabel}>{d}</Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.challengeDesc}>
                  Daily notifications will check in on your progress.
                </Text>
              </View>
              <TouchableOpacity style={styles.btn} onPress={() => { setStartChallenge(true); finish(); }}>
                <Text style={styles.btnText}>Start Challenge 🚀</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.skipBtn} onPress={() => { setStartChallenge(false); finish(); }}>
                <Text style={styles.skipText}>Skip for now</Text>
              </TouchableOpacity>
            </View>
          )}

        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingTop: 20, paddingBottom: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotActive: { backgroundColor: colors.textMuted },
  dotCurrent: { backgroundColor: colors.accent, width: 20 },
  stepWrap: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 40 },

  // Welcome
  welcomeEmoji: { fontSize: 52, marginBottom: 16 },
  featureList: { gap: 16, marginBottom: 32 },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  featureIconBox: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  featureEmoji: { fontSize: 22 },
  featureTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 2 },
  featureDesc: { fontSize: 13, color: colors.textSub, lineHeight: 19 },

  big: { fontSize: 52, marginBottom: 20 },
  heading: { fontSize: 30, fontFamily: fonts.serifBlack, color: colors.text, letterSpacing: -0.3, marginBottom: 10 },
  sub: { fontSize: 15, color: colors.textSub, lineHeight: 22, marginBottom: 28 },
  input: {
    backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 18, paddingVertical: 16,
    fontSize: 18, color: colors.text, marginBottom: 16,
  },
  btn: { backgroundColor: colors.accent, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  btnDisabled: { opacity: 0.35 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
  presetGrid: { gap: 10, marginBottom: 24 },
  presetCard: {
    backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1,
    borderColor: colors.border, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14,
  },
  habitAddLater: {
    fontSize: 13, color: colors.textMuted, marginTop: -18, marginBottom: 20, lineHeight: 18,
  },
  habitCountRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end',
    marginBottom: 12,
  },
  countBadge: {
    backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 4,
  },
  countBadgeText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  presetEmoji: { fontSize: 26, width: 34 },
  presetName: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  presetCheck: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 1.5,
    borderColor: colors.border, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  presetCheckMark: { fontSize: 12, fontWeight: '900', color: '#fff' },
  challengeCard: {
    backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1,
    borderColor: colors.border, padding: 20, marginBottom: 24,
  },
  challengeRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 },
  challengeDay: { alignItems: 'center', gap: 8 },
  challengeCircle: {
    width: 52, height: 52, borderRadius: 26, borderWidth: 2,
    borderColor: colors.warning, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center',
  },
  challengeNum: { fontSize: 20, fontWeight: '800', color: colors.warning },
  challengeDayLabel: { fontSize: 12, fontWeight: '600', color: colors.textSub },
  challengeDesc: { fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
  skipBtn: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  skipText: { fontSize: 14, color: colors.textMuted, fontWeight: '500' },
});
