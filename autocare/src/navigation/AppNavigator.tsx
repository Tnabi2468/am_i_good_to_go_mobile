import { NavigationContainer, type NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect, useRef } from 'react';

import LoginScreen from '../screens/LoginScreen';
import VehicleDetailScreen from '../screens/VehicleDetailScreen';
import DiagnosticScreen from '../screens/DiagnosticScreen';
import TripPlannerScreen from '../screens/TripPlannerScreen';
import { useAuthStore } from '../store/useAuthStore';
import MainTabs from './MainTabs';

export type RootStackParamList = {
  Login: undefined;
  MainTabs: undefined;
  Diagnostic: { vehicleId: string };
  VehicleDetail: { vehicleId: string };
  TripPlanner: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const navRef = useRef<NavigationContainerRef<RootStackParamList> | null>(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const current = nav.getCurrentRoute()?.name;
    if (isLoggedIn && current !== 'MainTabs') {
      nav.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    }
    if (!isLoggedIn && current !== 'Login') {
      nav.reset({ index: 0, routes: [{ name: 'Login' }] });
    }
  }, [isLoggedIn]);

  return (
    <NavigationContainer ref={navRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="MainTabs" component={MainTabs} /><Stack.Screen
          name="Diagnostic"
          component={DiagnosticScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="VehicleDetail"
          component={VehicleDetailScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen name="TripPlanner" component={TripPlannerScreen}
          options={{ animation: 'slide_from_bottom' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}