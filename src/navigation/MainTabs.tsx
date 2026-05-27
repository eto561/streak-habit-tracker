import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View } from 'react-native';
import { MainTabParamList } from '../types';
import { colors } from '../theme';
import TodayScreen from '../screens/TodayScreen';
import ManageScreen from '../screens/ManageScreen';
import StatsScreen from '../screens/StatsScreen';
import DevPanelScreen from '../screens/DevPanelScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

const TabIcon = ({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) => (
  <View style={{ alignItems: 'center', gap: 2 }}>
    <Text style={{ fontSize: 20 }}>{emoji}</Text>
    <Text style={{ fontSize: 10, fontWeight: '600', color: focused ? colors.accent : colors.textMuted, letterSpacing: 0.3 }}>
      {label}
    </Text>
  </View>
);

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 84,
          paddingBottom: 20,
          paddingTop: 10,
        },
        tabBarShowLabel: false,
      }}
    >
      <Tab.Screen
        name="Today"
        component={TodayScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="⚡" label="Today" focused={focused} /> }}
      />
      <Tab.Screen
        name="Manage"
        component={ManageScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="✏️" label="Manage" focused={focused} /> }}
      />
      <Tab.Screen
        name="Stats"
        component={StatsScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="📊" label="Stats" focused={focused} /> }}
      />
      <Tab.Screen
        name="Dev"
        component={DevPanelScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="🛠️" label="Dev" focused={focused} /> }}
      />
    </Tab.Navigator>
  );
}
