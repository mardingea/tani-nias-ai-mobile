import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';
import { getServerUrl, setServerUrl } from '../services/api';

export default function ProfilScreen({ user, onLogout }) {
  const [serverInput, setServerInput] = useState('');

  useEffect(() => {
    getServerUrl().then(setServerInput);
  }, []);

  const handleUpdateServer = async () => {
    const saved = await setServerUrl(serverInput);
    setServerInput(saved);
    Alert.alert('Tersimpan', `Alamat server diperbarui ke:\n${saved}`);
  };

  return (
    <ScrollView style={styles.container}>
      {/* Kartu Identitas */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={34} color="#FFF" />
        </View>
        <Text style={styles.name}>{user?.nama_lengkap}</Text>
        <View style={styles.rolePill}>
          <Text style={styles.roleText}>AKUN {user?.role?.toUpperCase()}</Text>
        </View>

        <View style={styles.infoGrid}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Username</Text>
            <Text style={styles.infoVal}>@{user?.username}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Kecamatan</Text>
            <Text style={styles.infoVal}>{user?.kecamatan}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Desa</Text>
            <Text style={styles.infoVal}>{user?.desa || '-'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Nomor HP</Text>
            <Text style={styles.infoVal}>{user?.no_hp || '-'}</Text>
          </View>
        </View>
      </View>

      {/* Panduan Memotret Daun */}
      <View style={styles.guideCard}>
        <Text style={styles.cardTitle}>Panduan Foto Daun Akurat</Text>
        <Text style={styles.guideItem}>1. Ambil foto pada pagi atau sore hari dengan cahaya alami.</Text>
        <Text style={styles.guideItem}>2. Fokuskan kamera pada 1-2 helai daun yang memiliki bercak jelas.</Text>
        <Text style={styles.guideItem}>3. Hindari bayangan tangan menutupi permukaan daun padi.</Text>
      </View>

      {/* Konfigurasi Server Backend */}
      <View style={styles.guideCard}>
        <Text style={styles.cardTitle}>Koneksi Server Backend</Text>
        <TextInput
          style={styles.input}
          value={serverInput}
          onChangeText={setServerInput}
          autoCapitalize="none"
        />
        <TouchableOpacity style={styles.saveBtn} onPress={handleUpdateServer}>
          <Text style={styles.saveBtnText}>Simpan URL Server</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
        <Ionicons name="log-out-outline" size={20} color="#FFF" />
        <Text style={styles.logoutText}>Keluar dari Akun</Text>
      </TouchableOpacity>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  name: { fontSize: 19, fontWeight: '800', color: COLORS.text },
  rolePill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 6,
    marginBottom: 16,
  },
  roleText: { fontSize: 11, fontWeight: '800', color: COLORS.primary },
  infoGrid: { width: '100%', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  infoLabel: { fontSize: 13, color: COLORS.textMuted },
  infoVal: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  guideCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  guideItem: { fontSize: 13, color: COLORS.textMuted, marginBottom: 5, lineHeight: 19 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    marginBottom: 10,
  },
  saveBtn: {
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  logoutBtn: {
    backgroundColor: COLORS.danger,
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
});