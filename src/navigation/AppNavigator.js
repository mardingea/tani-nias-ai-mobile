import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import BerandaScreen from '../screens/BerandaScreen';
import RiwayatScreen from '../screens/RiwayatScreen';
import ScanScreen from '../screens/ScanScreen';
import TanyaAIScreen from '../screens/TanyaAIScreen';
import ProfilScreen from '../screens/ProfilScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs({ user, onLogout }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '800' },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          height: 66,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: '#FFFFFF',
          borderTopColor: COLORS.border,
        },
        tabBarIcon: ({ focused, color, size }) => {
          if (route.name === 'Scan Padi') {
            return (
              <View style={styles.centerScanCircle}>
                <Ionicons name="scan" size={26} color="#FFFFFF" />
              </View>
            );
          }
          let iconName = 'home-outline';
          if (route.name === 'Beranda') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Riwayat') iconName = focused ? 'time' : 'time-outline';
          else if (route.name === 'Tanya AI') iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          else if (route.name === 'Profil') iconName = focused ? 'person' : 'person-outline';

          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Beranda" options={{ title: 'TANI NIAS AI' }}>
        {(props) => <BerandaScreen {...props} user={user} />}
      </Tab.Screen>

      <Tab.Screen name="Riwayat" options={{ title: 'Riwayat & Validasi' }}>
        {(props) => <RiwayatScreen {...props} user={user} />}
      </Tab.Screen>

      <Tab.Screen
        name="Scan Padi"
        options={{
          title: 'Scan Daun Padi',
          tabBarLabelStyle: { fontWeight: '800', color: COLORS.primary },
        }}
      >
        {(props) => <ScanScreen {...props} user={user} />}
      </Tab.Screen>

      <Tab.Screen name="Tanya AI" options={{ title: 'Tanya AI (ID / Li Niha)' }}>
        {(props) => <TanyaAIScreen {...props} user={user} />}
      </Tab.Screen>

      <Tab.Screen name="Profil" options={{ title: 'Profil Pengguna' }}>
        {(props) => <ProfilScreen {...props} user={user} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function AppNavigator({ user, onLoginSuccess, onLogout }) {
  if (!user) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login">
          {(props) => <LoginScreen {...props} onLoginSuccess={onLoginSuccess} />}
        </Stack.Screen>
        <Stack.Screen name="Register" component={RegisterScreen} />
      </Stack.Navigator>
    );
  }

  return <MainTabs user={user} onLogout={onLogout} />;
}

const styles = StyleSheet.create({
  centerScanCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
});