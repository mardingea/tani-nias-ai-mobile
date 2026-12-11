import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';
import { apiRequest, getServerUrl, setServerUrl } from '../services/api';

export default function LoginScreen({ navigation, onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [serverInput, setServerInput] = useState('');
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getServerUrl().then(setServerInput);
  }, []);

  const handleSaveServer = async () => {
    const saved = await setServerUrl(serverInput);
    setServerInput(saved);
    setShowServerConfig(false);
    Alert.alert('Tersimpan', `Alamat server diatur ke:\n${saved}`);
  };

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Perhatian', 'Masukkan username dan password Anda.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });
      await onLoginSuccess(res.token, res.user);
    } catch (error) {
      Alert.alert(
        'Gagal Masuk',
        `${error.message}\n\nPastikan server backend aktif dan alamat IP Server sudah sesuai jaringan Wi-Fi Anda.`
      );
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (user, pass) => {
    setUsername(user);
    setPassword(pass);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerBox}>
        <View style={styles.logoCircle}>
          <Ionicons name="leaf" size={40} color="#FFFFFF" />
        </View>
        <Text style={styles.title}>TANI NIAS AI</Text>
        <Text style={styles.subtitle}>Asisten Cerdas Deteksi Penyakit Padi Kepulauan Nias</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Masuk ke Akun</Text>

        <Text style={styles.label}>Username</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: petani_sinta"
          autoCapitalize="none"
          value={username}
          onChangeText={setUsername}
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Masukkan password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.primaryBtnText}>Masuk</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkBtn}
          onPress={() => navigation.navigate('Register')}
        >
          <Text style={styles.linkText}>
            Belum punya akun petani? <Text style={styles.linkBold}>Daftar Sekarang</Text>
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tombol Uji Cepat 3 Role */}
      <View style={styles.demoBox}>
        <Text style={styles.demoTitle}>Isi Cepat Akun Uji Coba:</Text>
        <View style={styles.demoRow}>
          <TouchableOpacity style={styles.demoChip} onPress={() => fillDemo('petani_sinta', 'petani123')}>
            <Text style={styles.demoChipText}>Petani</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.demoChip} onPress={() => fillDemo('penyuluh_gido', 'penyuluh123')}>
            <Text style={styles.demoChipText}>Penyuluh</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.demoChip} onPress={() => fillDemo('admin_tani', 'admin123')}>
            <Text style={styles.demoChipText}>Admin</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Pengaturan IP Server Backend */}
      <TouchableOpacity
        style={styles.serverToggle}
        onPress={() => setShowServerConfig(!showServerConfig)}
      >
        <Ionicons name="settings-outline" size={16} color={COLORS.textMuted} />
        <Text style={styles.serverToggleText}>Atur Alamat IP Server Backend</Text>
      </TouchableOpacity>

      {showServerConfig && (
        <View style={styles.serverBox}>
          <Text style={styles.label}>URL Backend (Gunakan IP Wi-Fi Laptop)</Text>
          <TextInput
            style={styles.input}
            placeholder="http://192.168.1.10:5000"
            autoCapitalize="none"
            value={serverInput}
            onChangeText={setServerInput}
          />
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleSaveServer}>
            <Text style={styles.secondaryBtnText}>Simpan Alamat Server</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.background,
    padding: 20,
    justifyContent: 'center',
  },
  headerBox: { alignItems: 'center', marginBottom: 24 },
  logoCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.primary, letterSpacing: 0.5 },
  subtitle: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginTop: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    marginBottom: 14,
    backgroundColor: '#FFF',
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  linkBtn: { marginTop: 16, alignItems: 'center' },
  linkText: { fontSize: 13, color: COLORS.textMuted },
  linkBold: { color: COLORS.primary, fontWeight: '700' },
  demoBox: { marginTop: 20, alignItems: 'center' },
  demoTitle: { fontSize: 12, color: COLORS.textMuted, marginBottom: 8 },
  demoRow: { flexDirection: 'row', gap: 10 },
  demoChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  demoChipText: { color: COLORS.primary, fontWeight: '700', fontSize: 12 },
  serverToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 6,
  },
  serverToggleText: { fontSize: 12, color: COLORS.textMuted },
  serverBox: {
    marginTop: 10,
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secondaryBtn: {
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#FFF', fontWeight: '600', fontSize: 13 },
});