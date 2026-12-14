import React, { useState, useEffect, useRef } from 'react';
import { View, ActivityIndicator, Animated } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import BrandHeader from '../components/BrandHeader';
import NotificationBell from '../components/NotificationBell';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import BerandaScreen from '../screens/BerandaScreen';
import RiwayatScreen from '../screens/RiwayatScreen';
import ScanScreen from '../screens/ScanScreen';
import TanyaAIScreen from '../screens/TanyaAIScreen';
import ProfilScreen from '../screens/ProfilScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function PulsingScanButton() {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.07,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <Animated.View
      style={{
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: '#1B5E20',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: -18,
        borderWidth: 3,
        borderColor: '#FFFFFF',
        elevation: 6,
        transform: [{ scale: pulseAnim }],
      }}
    >
      <Ionicons name="scan" size={24} color="#FBBF24" />
    </Animated.View>
  );
}

function MainTabs({ user, onLogout }) {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 16);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: '#1B5E20', elevation: 4 },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: 'bold', fontSize: 17 },
        headerRight: () => <NotificationBell user={user} />,
        tabBarActiveTintColor: '#1B5E20',
        tabBarInactiveTintColor: '#64748B',
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginBottom: 2,
        },
        tabBarStyle: {
          height: 62 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E2E8F0',
          elevation: 12,
        },
        tabBarIcon: ({ focused, color, size }) => {
          if (route.name === 'Scan') {
            return <PulsingScanButton />;
          }
          let iconName = 'home-outline';
          if (route.name === 'Beranda') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Riwayat') iconName = focused ? 'time' : 'time-outline';
          else if (route.name === 'TanyaAI') iconName = focused ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline';
          else if (route.name === 'Profil') iconName = focused ? 'person' : 'person-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Beranda"
        options={{
          headerTitle: () => <BrandHeader subtitle="Asisten Cerdas Petani Nias" />,
          tabBarLabel: 'Beranda',
        }}
      >
        {(props) => <BerandaScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen
        name="Riwayat"
        options={{
          headerTitle: () => <BrandHeader subtitle="Riwayat & Validasi Lahan" />,
          tabBarLabel: 'Riwayat',
        }}
      >
        {(props) => <RiwayatScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen
        name="Scan"
        options={{
          headerTitle: () => <BrandHeader subtitle="Deteksi Penyakit Daun Padi" />,
          tabBarLabel: 'Scan',
        }}
      >
        {(props) => <ScanScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen
        name="TanyaAI"
        options={{
          headerTitle: () => <BrandHeader subtitle="Konsultasi Indonesia & Li Niha" />,
          tabBarLabel: 'Tanya AI',
        }}
      >
        {(props) => <TanyaAIScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen
        name="Profil"
        options={{
          headerTitle: () => <BrandHeader subtitle="Akun & Pengaturan Pengguna" />,
          tabBarLabel: 'Profil',
        }}
      >
        {(props) => <ProfilScreen {...props} user={user} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function AppNavigator({
  user: propUser,
  onLogin: propOnLogin,
  onLoginSuccess: propOnLoginSuccess,
  onLogout: propOnLogout,
}) {
  const [localUser, setLocalUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const savedUser = await AsyncStorage.getItem('user_data');
        if (savedUser) {
          const parsed = JSON.parse(savedUser);
          if (parsed && typeof parsed === 'object' && parsed.username) {
            setLocalUser(parsed);
          }
        }
      } catch (e) {}
      setLoading(false);
    })();
  }, []);

  const currentUser = propUser || localUser;

  const handleLogin = async (arg1, arg2) => {
    const validUser = typeof arg1 === 'object' && arg1 !== null ? arg1 : arg2;
    const validToken = typeof arg1 === 'string' ? arg1 : arg2;
    if (!validUser || typeof validUser !== 'object') return;

    if (validToken && typeof validToken === 'string') {
      await AsyncStorage.setItem('user_token', validToken);
    }
    await AsyncStorage.setItem('user_data', JSON.stringify(validUser));
    setLocalUser(validUser);

    const parentLogin = propOnLogin || propOnLoginSuccess;
    if (parentLogin) {
      await parentLogin(validToken, validUser);
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('user_token');
    await AsyncStorage.removeItem('user_data');
    setLocalUser(null);
    if (propOnLogout) await propOnLogout();
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' }}>
        <ActivityIndicator size="large" color="#1B5E20" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {currentUser ? (
        <Stack.Screen name="Main">
          {(props) => <MainTabs {...props} user={currentUser} onLogout={handleLogout} />}
        </Stack.Screen>
      ) : (
        <>
          <Stack.Screen name="Login">
            {(props) => (
              <LoginScreen
                {...props}
                onLogin={handleLogin}
                onLoginSuccess={handleLogin}
              />
            )}
          </Stack.Screen>
          <Stack.Screen name="Register">
            {(props) => (
              <RegisterScreen
                {...props}
                onLogin={handleLogin}
                onLoginSuccess={handleLogin}
              />
            )}
          </Stack.Screen>
        </>
      )}
    </Stack.Navigator>
  );
}