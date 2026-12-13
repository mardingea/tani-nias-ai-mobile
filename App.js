import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppNavigator from './src/navigation/AppNavigator';
import { COLORS } from './src/utils/theme';

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      try {
        const savedUser = await AsyncStorage.getItem('user_data');
        if (savedUser) {
          const parsed = JSON.parse(savedUser);
          if (parsed && typeof parsed === 'object' && parsed.username) setUser(parsed);
        }
      } finally {
        setBooting(false);
      }
    }
    restoreSession();
  }, []);

  const handleLoginSuccess = async (arg1, arg2) => {
    const token = typeof arg1 === 'string' ? arg1 : arg2;
    const userData = typeof arg1 === 'object' && arg1 !== null ? arg1 : arg2;
    if (token && typeof token === 'string') {
      await AsyncStorage.setItem('user_token', token);
    }
    if (userData && typeof userData === 'object') {
      await AsyncStorage.setItem('user_data', JSON.stringify(userData));
      setUser(userData);
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('user_token');
    await AsyncStorage.removeItem('user_data');
    setUser(null);
  };

  if (booting) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <AppNavigator
          user={user}
          onLoginSuccess={handleLoginSuccess}
          onLogout={handleLogout}
        />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}