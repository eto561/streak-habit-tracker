import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';

const { width, height } = Dimensions.get('window');
const PARTICLE_COUNT = 36;
const CONFETTI_COLORS = ['#7C3AED', '#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#EC4899', '#F97316', '#06B6D4'];

type Particle = {
  x: Animated.Value;
  y: Animated.Value;
  rotate: Animated.Value;
  opacity: Animated.Value;
  color: string;
  size: number;
  isSquare: boolean;
};

export default function CelebrationScreen() {
  const navigation = useNavigation();
  const { state, getStreak } = useApp();
  const particles = useRef<Particle[]>([]);
  const scale = useRef(new Animated.Value(0)).current;

  if (particles.current.length === 0) {
    particles.current = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      x: new Animated.Value(Math.random() * width),
      y: new Animated.Value(-20),
      rotate: new Animated.Value(0),
      opacity: new Animated.Value(1),
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 8 + Math.random() * 8,
      isSquare: Math.random() > 0.5,
    }));
  }

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 12,
      stiffness: 200,
    }).start();

    particles.current.forEach((p, i) => {
      const delay = Math.random() * 400;
      const duration = 1800 + Math.random() * 1200;
      const targetX = (Math.random() - 0.5) * width * 1.5 + width / 2;
      const targetY = height + 40;

      p.x.setValue(width * 0.2 + Math.random() * width * 0.6);
      p.y.setValue(-20);
      p.opacity.setValue(1);
      p.rotate.setValue(0);

      Animated.parallel([
        Animated.timing(p.y, { toValue: targetY, duration, delay, useNativeDriver: true }),
        Animated.timing(p.x, { toValue: targetX, duration, delay, useNativeDriver: true }),
        Animated.timing(p.rotate, { toValue: Math.random() * 8 - 4, duration, delay, useNativeDriver: true }),
        Animated.sequence([
          Animated.delay(delay + duration * 0.6),
          Animated.timing(p.opacity, { toValue: 0, duration: duration * 0.4, useNativeDriver: true }),
        ]),
      ]).start();
    });
  }, []);

  const streak = getStreak();
  const doneCount = state.habits.length;

  return (
    <View style={styles.root}>
      {/* Confetti particles */}
      {particles.current.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            p.isSquare ? styles.square : styles.circle,
            {
              backgroundColor: p.color,
              width: p.size,
              height: p.size,
              borderRadius: p.isSquare ? 2 : p.size / 2,
              position: 'absolute',
              opacity: p.opacity,
              transform: [
                { translateX: p.x },
                { translateY: p.y },
                { rotate: p.rotate.interpolate({ inputRange: [-4, 4], outputRange: ['-720deg', '720deg'] }) },
              ],
            },
          ]}
        />
      ))}

      {/* Content */}
      <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
        <Text style={styles.trophy}>🏆</Text>
        <Text style={styles.heading}>All done!</Text>
        <Text style={styles.sub}>You completed all {doneCount} habits today</Text>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statNum}>{streak}</Text>
            <Text style={styles.statLabel}>day streak</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.stat}>
            <Text style={styles.statNum}>{doneCount}</Text>
            <Text style={styles.statLabel}>habits done</Text>
          </View>
        </View>

        <Text style={styles.encourage}>
          {streak >= 3
            ? "You're on fire! Keep the streak alive 🔥"
            : streak >= 1
            ? "Great consistency! Don't break the streak!"
            : 'Amazing start! Come back tomorrow!'}
        </Text>

        <TouchableOpacity
          style={styles.btn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.goBack();
          }}
        >
          <Text style={styles.btnText}>Back to Today →</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg + 'EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  square: {},
  circle: {},
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 32,
    marginHorizontal: 24,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    width: width - 48,
  },
  trophy: {
    fontSize: 64,
    marginBottom: 16,
  },
  heading: {
    fontSize: 36,
    fontFamily: fonts.serifBlack,
    color: colors.text,
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  sub: {
    fontSize: 15,
    color: colors.textSub,
    marginBottom: 28,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 24,
  },
  stat: {
    alignItems: 'center',
  },
  statNum: {
    fontSize: 38,
    fontFamily: fonts.serifBlack,
    color: colors.accent,
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  encourage: {
    fontSize: 14,
    color: colors.textSub,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 28,
    paddingHorizontal: 8,
  },
  btn: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
