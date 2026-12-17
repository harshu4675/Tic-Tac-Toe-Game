import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { Home, Target, Shield, Bot, Settings } from 'lucide-react-native';
import { useMobileStore } from './src/store/mobileStore';
import { mobileApi } from './src/lib/api';
import { AuthScreen } from './src/screens/AuthScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { TargetsScreen } from './src/screens/TargetsScreen';
import { FocusScreen } from './src/screens/FocusScreen';
import { AssistantScreen } from './src/screens/AssistantScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { MobileInterruptionModal } from './src/components/MobileInterruptionModal';

const Tab = createBottomTabNavigator();
const queryClient = new QueryClient();

function MainTabs() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: '#09090B',
          tabBarInactiveTintColor: '#71717A',
          tabBarStyle: {
            backgroundColor: '#FFFFFF',
            borderTopColor: '#E4E4E7'
          },
          tabBarIcon: ({ color, size }) => {
            if (route.name === 'Home') return <Home color={color} size={size - 2} />;
            if (route.name === 'Targets') return <Target color={color} size={size - 2} />;
            if (route.name === 'Focus') return <Shield color={color} size={size - 2} />;
            if (route.name === 'AI Assistant') return <Bot color={color} size={size - 2} />;
            return <Settings color={color} size={size - 2} />;
          }
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Targets" component={TargetsScreen} />
        <Tab.Screen name="Focus" component={FocusScreen} />
        <Tab.Screen name="AI Assistant" component={AssistantScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const { hydrated, accessToken, onboardingCompleted, hydrate, setOnboardingCompleted } =
    useMobileStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!accessToken) return;
    mobileApi.auth
      .me()
      .then((me) => setOnboardingCompleted(Boolean(me?.onboardingCompleted)))
      .catch(() => {});
  }, [accessToken, setOnboardingCompleted]);

  if (!hydrated) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      {!accessToken ? (
        <AuthScreen />
      ) : !onboardingCompleted ? (
        <OnboardingScreen />
      ) : (
        <>
          <MainTabs />
          <MobileInterruptionModal />
        </>
      )}
    </QueryClientProvider>
  );
}
