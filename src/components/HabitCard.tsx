import React, { useRef, useEffect } from 'react';
import { Animated, TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Habit } from '../types';
import { colors } from '../theme';
import { formatReminderTime } from '../notifications';

type Props = {
  habit: Habit;
  isDone: boolean;
  count: number;
  onPress: () => void;
  onLongPress?: () => void;
};

export default function HabitCard({ habit, isDone, count, onPress, onLongPress }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const checkScale = useRef(new Animated.Value(isDone ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(checkScale, {
      toValue: isDone ? 1 : 0,
      useNativeDriver: true,
      damping: 12,
      stiffness: 300,
    }).start();
  }, [isDone]);

  const handlePress = () => {
    Haptics.impactAsync(
      isDone ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium,
    );

    Animated.sequence([
      Animated.spring(scale, {
        toValue: 0.96,
        useNativeDriver: true,
        damping: 8,
        stiffness: 500,
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        damping: 10,
        stiffness: 300,
      }),
    ]).start();

    onPress();
  };

  const progressPct = habit.type === 'volume'
    ? Math.min(count / habit.target, 1)
    : isDone ? 1 : 0;

  return (
    <Animated.View style={{ transform: [{ scale }], marginBottom: 10 }}>
      <TouchableOpacity
        onPress={handlePress}
        onLongPress={onLongPress}
        activeOpacity={1}
      >
        <View style={[styles.card, isDone && { borderColor: habit.color + '40', borderWidth: 1 }]}>
          {isDone && (
            <View style={[StyleSheet.absoluteFill, { borderRadius: 16, backgroundColor: habit.color + '0C' }]} />
          )}

          <View style={[styles.emojiBox, { backgroundColor: habit.color + '20' }]}>
            <Text style={styles.emoji}>{habit.emoji}</Text>
          </View>

          <View style={styles.info}>
            <Text style={[styles.name, isDone && { color: colors.textSub }]} numberOfLines={1}>
              {habit.name}
            </Text>
            {habit.reminderTime && (
              <Text style={styles.reminderLabel}>
                🔔 {formatReminderTime(habit.reminderTime)}
              </Text>
            )}

            {habit.type === 'volume' && (
              <View style={styles.volumeRow}>
                <View style={styles.barBg}>
                  <Animated.View
                    style={[styles.barFill, { width: `${progressPct * 100}%` as any, backgroundColor: habit.color }]}
                  />
                </View>
                <Text style={[styles.countLabel, { color: isDone ? habit.color : colors.textMuted }]}>
                  {count}/{habit.target}
                </Text>
              </View>
            )}
          </View>

          {habit.type === 'binary' ? (
            <View style={[styles.check, isDone && { backgroundColor: habit.color, borderColor: habit.color }]}>
              <Animated.Text style={[styles.checkMark, { opacity: checkScale, transform: [{ scale: checkScale }] }]}>
                ✓
              </Animated.Text>
            </View>
          ) : (
            <View style={[styles.tapBadge, isDone && { backgroundColor: habit.color + '20', borderColor: habit.color }]}>
              <Text style={[styles.tapText, { color: isDone ? habit.color : colors.textMuted }]}>
                {isDone ? '✓' : '+1'}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emojiBox: {
    width: 46,
    height: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  emoji: {
    fontSize: 22,
  },
  info: {
    flex: 1,
    gap: 6,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    letterSpacing: -0.2,
  },
  reminderLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
    marginTop: 1,
  },
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barBg: {
    flex: 1,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 2,
  },
  countLabel: {
    fontSize: 11,
    fontWeight: '700',
    width: 32,
    textAlign: 'right',
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#4B5563',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  checkMark: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  tapBadge: {
    width: 44,
    height: 28,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  tapText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
