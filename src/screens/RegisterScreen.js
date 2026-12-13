import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BrandEmblem } from '../components/BrandHeader';
import { apiRequest } from '../services/api';

const KECAMATAN_POPULER = ['Gunungsitoli', 'Gido', 'Idanogawo', 'Hiliduho', 'Bawolato', 'Teluk Dalam', 'Lotu', 'Lahomi'];

export default function RegisterScreen({ navigation, onLogin, onLoginSuccess }) {
  const [namaLengkap, setNamaLengkap] = useState('');
  const [username, setUsername] = useState('');
  const [kecamatan, setKecamatan] = useState('Gunungsitoli');
  const [desa, setDesa] = useState('');
  const [noHp, setNoHp] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!namaLengkap.trim() || !username.trim() || !noHp.trim() || !password.trim()) {
      Alert.alert('Data Belum Lengkap', 'Nama lengkap, username, nomor HP, dan kata sandi wajib diisi.');
      return;
    }
    if (password.trim().length < 6) {
      Alert.alert('Kata Sandi Pendek', 'Kata sandi minimal 6 karakter.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          nama_lengkap: namaLengkap.trim(),
          username: username.trim().toLowerCase(),
          password: password.trim(),
          kecamatan: kecamatan.trim() || 'Gunungsitoli',
          desa: desa.trim(),
          no_hp: noHp.trim(),
          role: 'petani',
        }),
      });

      const userObj = data.user || data.data?.user;
      const tokenStr = data.token || data.data?.token;
      if (userObj && (onLogin || onLoginSuccess)) {
        Alert.alert('Pendaftaran Berhasil', `Ya'ahowu, ${namaLengkap.trim()}! Akun Anda siap digunakan.`);
        const cb = onLogin || onLoginSuccess;
        await cb(userObj, tokenStr);
      } else {
        Alert.alert('Pendaftaran Berhasil', 'Silakan masuk menggunakan username dan kata sandi Anda.');
        navigation.goBack();
      }
    } catch (err) {
      Alert.alert('Gagal Mendaftar', err.message || 'Tidak dapat membuat akun baru.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.brandSection}>
          <BrandEmblem size={64} iconSize={34} borderRadius={18} />
          <Text style={styles.appTitle}>Daftar Akun Petani</Text>
          <Text style={styles.appSubtitle}>Bergabung dengan TANI NIAS AI untuk memantau kesehatan padi</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Nama Lengkap</Text>
          <TextInput
            style={styles.input}
            placeholder="Masukkan nama lengkap Anda"
            placeholderTextColor="#94A3B8"
            value={namaLengkap}
            onChangeText={setNamaLengkap}
          />

          <Text style={styles.label}>Username (untuk Masuk)</Text>
          <TextInput
            style={styles.input}
            placeholder="Buat username tanpa spasi"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
            autoCorrect={false}
            value={username}
            onChangeText={setUsername}
          />

          <Text style={styles.label}>Kecamatan</Text>
          <TextInput
            style={styles.input}
            placeholder="Nama kecamatan Anda"
            placeholderTextColor="#94A3B8"
            value={kecamatan}
            onChangeText={setKecamatan}
          />
          <View style={styles.chipWrap}>
            {KECAMATAN_POPULER.map((kec) => (
              <TouchableOpacity
                key={kec}
                style={[styles.kecChip, kecamatan === kec && styles.kecChipActive]}
                onPress={() => setKecamatan(kec)}
              >
                <Text style={[styles.kecChipText, kecamatan === kec && styles.kecChipTextActive]}>
                  {kec}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Desa / Kelurahan</Text>
          <TextInput
            style={styles.input}
            placeholder="Nama desa atau kelurahan"
            placeholderTextColor="#94A3B8"
            value={desa}
            onChangeText={setDesa}
          />

          <Text style={styles.label}>Nomor HP / WhatsApp</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: 0812xxxxxxxx"
            placeholderTextColor="#94A3B8"
            keyboardType="phone-pad"
            value={noHp}
            onChangeText={setNoHp}
          />

          <Text style={styles.label}>Kata Sandi</Text>
          <View style={styles.passWrap}>
            <TextInput
              style={styles.passInput}
              placeholder="Minimal 6 karakter"
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(!showPassword)}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.submitBtn} onPress={handleRegister} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="person-add-outline" size={19} color="#FFFFFF" />
                <Text style={styles.submitBtnText}>Daftar Sekarang</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.backRow} onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>Sudah punya akun? <Text style={styles.backLink}>Masuk di sini</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  scrollContent: { flexGrow: 1, padding: 20, paddingBottom: 36 },
  brandSection: { alignItems: 'center', marginBottom: 18, marginTop: 10 },
  appTitle: { fontSize: 21, fontWeight: '800', color: '#14532D', marginTop: 10 },
  appSubtitle: { fontSize: 12.5, color: '#475569', textAlign: 'center', marginTop: 3 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    height: 44,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#0F172A',
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  kecChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  kecChipActive: { backgroundColor: '#DCFCE7', borderColor: '#1B5E20' },
  kecChipText: { fontSize: 11.5, color: '#475569', fontWeight: '600' },
  kecChipTextActive: { color: '#14532D', fontWeight: '700' },
  passWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    height: 44,
  },
  passInput: { flex: 1, height: '100%', paddingHorizontal: 12, fontSize: 14, color: '#0F172A' },
  eyeBtn: { paddingHorizontal: 12, height: '100%', justifyContent: 'center' },
  submitBtn: {
    backgroundColor: '#1B5E20',
    borderRadius: 12,
    height: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  backRow: { alignItems: 'center', marginTop: 14 },
  backText: { fontSize: 13, color: '#64748B' },
  backLink: { fontWeight: '800', color: '#1B5E20' },
});