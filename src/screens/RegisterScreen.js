import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator
} from 'react-native';
import { COLORS, KECAMATAN_NIAS } from '../utils/theme';
import { apiRequest } from '../services/api';

export default function RegisterScreen({ navigation }) {
  const [namaLengkap, setNamaLengkap] = useState('');
  const [username, setUsername] = useState('');
  const [noHp, setNoHp] = useState('');
  const [password, setPassword] = useState('');
  const [kecamatan, setKecamatan] = useState('Gunungsitoli');
  const [desa, setDesa] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!namaLengkap.trim() || !username.trim() || !password.trim() || !kecamatan.trim()) {
      Alert.alert('Data Belum Lengkap', 'Nama lengkap, username, password, dan kecamatan wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          nama_lengkap: namaLengkap.trim(),
          username: username.trim(),
          no_hp: noHp.trim(),
          password,
          role: 'petani',
          kecamatan,
          desa: desa.trim(),
        }),
      });
      Alert.alert('Pendaftaran Berhasil', 'Silakan masuk menggunakan username dan password baru Anda.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert('Gagal Daftar', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Daftar Akun Petani</Text>
      <Text style={styles.subtitle}>Bergabung bersama TANI NIAS AI untuk memantau kesehatan padi</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Nama Lengkap *</Text>
        <TextInput style={styles.input} placeholder="Contoh: Ama Budi Harefa" value={namaLengkap} onChangeText={setNamaLengkap} />

        <Text style={styles.label}>Username (untuk login) *</Text>
        <TextInput style={styles.input} placeholder="Contoh: petani_budi" autoCapitalize="none" value={username} onChangeText={setUsername} />

        <Text style={styles.label}>Nomor HP / WhatsApp</Text>
        <TextInput style={styles.input} placeholder="0812xxxxxxxx" keyboardType="phone-pad" value={noHp} onChangeText={setNoHp} />

        <Text style={styles.label}>Pilih Kecamatan *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {KECAMATAN_NIAS.map((kec) => (
            <TouchableOpacity
              key={kec}
              style={[styles.kecChip, kecamatan === kec && styles.kecChipActive]}
              onPress={() => setKecamatan(kec)}
            >
              <Text style={[styles.kecChipText, kecamatan === kec && styles.kecChipTextActive]}>{kec}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>Nama Desa</Text>
        <TextInput style={styles.input} placeholder="Contoh: Hiliweto Gido" value={desa} onChangeText={setDesa} />

        <Text style={styles.label}>Password *</Text>
        <TextInput style={styles.input} placeholder="Minimal 6 karakter" secureTextEntry value={password} onChangeText={setPassword} />

        <TouchableOpacity style={styles.primaryBtn} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryBtnText}>Daftar Sekarang</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>Sudah punya akun? Kembali ke Login</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: COLORS.background, padding: 20 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.primary, marginTop: 10 },
  subtitle: { fontSize: 13, color: COLORS.textMuted, marginBottom: 18, marginTop: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  chipScroll: { marginBottom: 12 },
  kecChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  kecChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  kecChipText: { fontSize: 12, color: COLORS.text },
  kecChipTextActive: { color: '#FFF', fontWeight: '700' },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  backBtn: { marginTop: 14, alignItems: 'center' },
  backText: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },
});