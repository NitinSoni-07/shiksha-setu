import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthProvider } from './src/auth';
import MainTabs from './src/navigation/MainTabs';
import TutorDetailScreen from './src/screens/TutorDetailScreen';
import LoginScreen from './src/screens/LoginScreen';
import { theme } from './src/theme';
import type { RootStackParamList } from './src/types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <Stack.Navigator
            screenOptions={{
              headerStyle: { backgroundColor: theme.colors.navy },
              headerTintColor: theme.colors.white,
              headerTitleStyle: { fontWeight: '800' },
              contentStyle: { backgroundColor: theme.colors.mist },
            }}
          >
            <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen
              name="TutorDetail"
              component={TutorDetailScreen}
              options={({ route }) => ({ title: route.params.name || 'Tutor Profile' })}
            />
            <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Sign In' }} />
          </Stack.Navigator>
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
