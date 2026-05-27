# Streak — Habit Tracker

A premium mobile habit tracker built with React Native and Expo. Track daily habits, run challenges, and build streaks with a warm, high-end dark UI.

## Features

- **Habits** — Binary (done/not done) or volume-based (e.g. drink 8 glasses). Custom emoji, color, and per-habit reminder.
- **Challenges** — Custom title, duration, and habit selection. Run multiple challenges simultaneously.
- **Stats** — Monthly calendar with daily completion heatmap. Tap any day to review or edit your logs.
- **Reminders** — 3 configurable daily reminder slots (morning / midday / evening) with custom messages, plus optional per-habit notifications.
- **Onboarding** — Guided setup: pick your name, choose ≥3 starter habits, and optionally kick off a 3-day challenge.

## Tech Stack

- **Expo SDK 54** / React Native 0.81
- **React Navigation** — native stack + bottom tabs
- **AsyncStorage** — local persistence (`@habitapp_v3`)
- **expo-notifications** — daily habit and reminder notifications
- **Playfair Display** — serif font via `@expo-google-fonts/playfair-display`
- **expo-haptics** — tactile feedback throughout

## Getting Started

```bash
cd MyApp
npm install
npm start        # scan QR with Expo Go
```

Requires the [Expo Go](https://expo.dev/client) app on iOS or Android.

## Project Structure

```
MyApp/
├── App.tsx                    # Root: fonts, navigation, notification handler
├── src/
│   ├── types.ts               # All TypeScript types
│   ├── theme.ts               # Colors, fonts, habit presets
│   ├── storage.ts             # AsyncStorage persistence + migrations
│   ├── notifications.ts       # Scheduling habit & daily reminders
│   ├── context/AppContext.tsx # Global state via React Context
│   ├── hooks/useAppState.ts   # All state logic and derived data
│   ├── navigation/MainTabs.tsx
│   └── screens/
│       ├── TodayScreen.tsx
│       ├── ManageScreen.tsx
│       ├── StatsScreen.tsx
│       ├── OnboardingScreen.tsx
│       ├── CreateHabitScreen.tsx
│       ├── CreateChallengeScreen.tsx
│       ├── CelebrationScreen.tsx
│       └── DevPanelScreen.tsx
```
