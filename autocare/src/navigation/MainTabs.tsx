import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Image, StyleSheet, View } from 'react-native';

import HomeScreen from '../screens/HomeScreen';
import AlertsScreen from '../screens/AlertsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ProfileScreen from '../screens/ProfileScreen';

const TAB_ICONS = {
  home:     require('../../assets/icons/Home.png'),
  history:  require('../../assets/icons/History.png'),
  settings: require('../../assets/icons/Settings.png'),
  profile:  require('../../assets/icons/User.png'),
};

export type MainTabParamList = {
  Home: undefined;
  Alerts: undefined;
  Settings: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#00C853',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          position: 'absolute',
          bottom: 16,
          left: 16,
          right: 16,
          borderRadius: 24,
          height: 64,
          backgroundColor: '#fff',
          borderTopWidth: 0,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}>

      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => (
            <Image
              source={TAB_ICONS.home}
              style={[t.icon, { tintColor: focused ? '#00C853' : '#9CA3AF' }]}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Alerts"
        component={AlertsScreen}
        options={{
          tabBarLabel: 'Lịch sử',
          tabBarIcon: ({ focused }) => (
            <Image
              source={TAB_ICONS.history}
              style={[t.icon, { tintColor: focused ? '#00C853' : '#9CA3AF' }]}
            />
          ),
        }}
      />

      {/* Settings — floating lên cao */}
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Cài đặt',
          tabBarIcon: ({ focused }) => (
            <Image
              source={TAB_ICONS.settings}
              style={[t.icon, { tintColor: focused ? '#00C853' : '#9CA3AF' }]}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Tài khoản',
          tabBarIcon: ({ focused }) => (
            <Image
              source={TAB_ICONS.profile}
              style={[t.icon, { tintColor: focused ? '#00C853' : '#9CA3AF' }]}
            />
          ),
        }}
      />

    </Tab.Navigator>
  );
}

const t = StyleSheet.create({
  icon:          { width: 24, height: 24 },
});