import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest, getServerUrl, setServerUrl } from '../services/api';

export default function ProfilScreen({ user, onLogout }) {
  const [profile, setProfile] = useState(user || {});
  const [editModal, setEditModal] = useState(false);
  const [namaLengkap, setNamaLengkap] = useState(user?.nama_lengkap || '');
  const [kecamatan, setKecamatan] = useState(user?.kecamatan || '');
  const [desa, setDesa] = useState(user?.desa || '');
  const [noHp, setNoHp] = useState(user?.no_hp || '');
  const [passwordBaru, setPasswordBaru] = useState('');
  const [saving, setSaving] = useState(false);

  // State khusus Admin
  const [adminData, setAdminData] = useState(null);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [serverIp, setServerIp] = useState('');

  const isAdmin = profile?.role === 'admin';

  useEffect(() => {
    setProfile(user || {});
    if (user?.role === 'admin') {
      loadAdminDashboard();
      getServerUrl().then(setServerIp);
    }
  }, [user]);

  const loadAdminDashboard = async () => {
    setLoadingAdmin(true);
    try {
      const data = await apiRequest('/api/admin/dashboard');
      setAdminData(data);
    } catch (err) {
      console.log('Admin load error:', err.message);
    } finally {
      setLoadingAdmin(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!namaLengkap.trim()) {
      Alert.alert('Peringatan', 'Nama lengkap tidak boleh kosong.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest('/api/auth/update-profile', {
        method: 'PUT',
        body: JSON.stringify({
          id_user: profile.id_user,
          nama_lengkap: namaLengkap.trim(),
          kecamatan: kecamatan.trim(),
          desa: desa.trim(),
          no_hp: noHp.trim(),
          password_baru: passwordBaru.trim(),
        }),
      });
      if (res.user) {
        setProfile(res.user);
        await AsyncStorage.setItem('user_data', JSON.stringify(res.user));
      }
      setPasswordBaru('');
      setEditModal(false);
      Alert.alert('Berhasil', 'Data profil Anda telah diperbarui.');
    } catch (err) {
      Alert.alert('Gagal', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangeRole = (targetUser) => {
    const nextRole =
      targetUser.role === 'petani'
        ? 'penyuluh'
        : targetUser.role === 'penyuluh'
        ? 'admin'
        : 'petani';

    Alert.alert(
      'Ubah Peran Pengguna',
      `Ubah peran "${targetUser.nama_lengkap}" dari ${targetUser.role.toUpperCase()} menjadi ${nextRole.toUpperCase()}?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Ubah Peran',
          onPress: async () => {
            try {
              const res = await apiRequest(`/api/admin/users/${targetUser.id_user}/role`, {
                method: 'PUT',
                body: JSON.stringify({ role: nextRole }),
              });
              Alert.alert('Berhasil', res.message);
              loadAdminDashboard();
            } catch (err) {
              Alert.alert('Gagal', err.message);
            }
          },
        },
      ]
    );
  };

  const handleDeleteUser = (targetUser) => {
    if (targetUser.id_user === profile.id_user) {
      Alert.alert('Tidak Diizinkan', 'Anda tidak dapat menghapus akun Anda sendiri.');
      return;
    }
    Alert.alert(
      'Hapus Akun',
      `Yakin ingin menghapus akun "${targetUser.nama_lengkap}" (${targetUser.username})?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiRequest(`/api/admin/users/${targetUser.id_user}`, {
                method: 'DELETE',
              });
              Alert.alert('Berhasil', res.message);
              loadAdminDashboard();
            } catch (err) {
              Alert.alert('Gagal', err.message);
            }
          },
        },
      ]
    );
  };

  const handleDeleteAlert = (alertItem) => {
    const alertId = alertItem.id_alert || alertItem.id;
    Alert.alert('Hapus Peringatan Wabah', 'Hapus peringatan wabah ini dari daftar aktif?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await apiRequest(`/api/admin/alerts/${alertId}`, { method: 'DELETE' });
            Alert.alert('Berhasil', res.message);
            loadAdminDashboard();
          } catch (err) {
            Alert.alert('Gagal', err.message);
          }
        },
      },
    ]);
  };

  const confirmLogout = () => {
    Alert.alert('Keluar dari Akun', 'Apakah Anda yakin ingin keluar dari aplikasi?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: onLogout },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Kartu Identitas */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={38} color="#1B5E20" />
        </View>
        <Text style={styles.name}>{profile.nama_lengkap || 'Pengguna Tani Nias'}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>AKUN {(profile.role || 'petani').toUpperCase()}</Text>
        </View>

        <View style={styles.infoBox}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Username</Text>
            <Text style={styles.infoVal}>@{profile.username}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Kecamatan</Text>
            <Text style={styles.infoVal}>{profile.kecamatan || '-'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Desa / Kelurahan</Text>
            <Text style={styles.infoVal}>{profile.desa || '-'}</Text>
          </View>
          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.infoLabel}>Nomor HP</Text>
            <Text style={styles.infoVal}>{profile.no_hp || '-'}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => {
            setNamaLengkap(profile.nama_lengkap || '');
            setKecamatan(profile.kecamatan || '');
            setDesa(profile.desa || '');
            setNoHp(profile.no_hp || '');
            setEditModal(true);
          }}
        >
          <Ionicons name="create-outline" size={18} color="#1B5E20" />
          <Text style={styles.editBtnText}>Edit Profil & Ubah Password</Text>
        </TouchableOpacity>
      </View>

      {/* PANEL KHUSUS ADMIN */}
      {isAdmin && (
        <View style={styles.adminSection}>
          <View style={styles.adminHeaderRow}>
            <Text style={styles.sectionTitle}>Panel Manajemen Administrator</Text>
            <TouchableOpacity onPress={loadAdminDashboard}>
              <Ionicons name="refresh" size={20} color="#1B5E20" />
            </TouchableOpacity>
          </View>

          {loadingAdmin ? (
            <ActivityIndicator color="#1B5E20" style={{ marginVertical: 16 }} />
          ) : (
            adminData && (
              <>
                <View style={styles.statsGrid}>
                  <View style={styles.statBox}>
                    <Text style={styles.statNum}>{adminData.stats?.total_petani ?? 0}</Text>
                    <Text style={styles.statLabel}>Petani</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statNum}>{adminData.stats?.total_penyuluh ?? 0}</Text>
                    <Text style={styles.statLabel}>Penyuluh</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statNum}>{adminData.stats?.total_scan ?? 0}</Text>
                    <Text style={styles.statLabel}>Total Scan</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statNum}>{adminData.stats?.total_alert ?? 0}</Text>
                    <Text style={styles.statLabel}>Wabah Aktif</Text>
                  </View>
                </View>

                <Text style={styles.subAdminTitle}>Daftar Pengguna & Pengaturan Peran</Text>
                {(adminData.users || []).map((u) => (
                  <View key={u.id_user} style={styles.userItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.userItemName}>{u.nama_lengkap}</Text>
                      <Text style={styles.userItemMeta}>
                        @{u.username} • {u.kecamatan || 'Nias'} •{' '}
                        <Text style={{ fontWeight: '700', color: '#1B5E20' }}>{u.role.toUpperCase()}</Text>
                      </Text>
                    </View>
                    <TouchableOpacity style={styles.roleActionBtn} onPress={() => handleChangeRole(u)}>
                      <Text style={styles.roleActionText}>Ubah Role</Text>
                    </TouchableOpacity>
                    {u.id_user !== profile.id_user && (
                      <TouchableOpacity style={styles.delIconBtn} onPress={() => handleDeleteUser(u)}>
                        <Ionicons name="trash-outline" size={17} color="#DC2626" />
                      </TouchableOpacity>
                    )}
                  </View>
                ))}

                {(adminData.alerts || []).length > 0 && (
                  <>
                    <Text style={[styles.subAdminTitle, { marginTop: 14 }]}>Kelola Peringatan Wabah Aktif</Text>
                    {adminData.alerts.map((al, i) => (
                      <View key={al.id_alert || al.id || i} style={styles.userItem}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.userItemName}>{al.judul || al.nama_penyakit || 'Peringatan Wabah'}</Text>
                          <Text style={styles.userItemMeta}>Kec. {al.kecamatan || 'Nias'}</Text>
                        </View>
                        <TouchableOpacity style={styles.delIconBtn} onPress={() => handleDeleteAlert(al)}>
                          <Ionicons name="trash-outline" size={18} color="#DC2626" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </>
                )}
              </>
            )
          )}

          {/* Pengaturan Server hanya tampil untuk Admin */}
          <Text style={[styles.subAdminTitle, { marginTop: 14 }]}>Konfigurasi Server Backend (Admin)</Text>
          <TextInput
            style={styles.serverInput}
            value={serverIp}
            onChangeText={setServerIp}
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={styles.saveServerBtn}
            onPress={async () => {
              const saved = await setServerUrl(serverIp);
              setServerIp(saved);
              Alert.alert('Tersimpan', `Server diatur ke:\n${saved}`);
            }}
          >
            <Text style={styles.saveServerText}>Simpan URL Server</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Panduan Petani */}
      <View style={styles.guideCard}>
        <Text style={styles.sectionTitle}>Panduan Penggunaan untuk Petani</Text>
        <Text style={styles.guideLine}>1. Gunakan menu Scan di tengah bawah untuk memotret daun padi bergejala dari jarak 15–20 cm.</Text>
        <Text style={styles.guideLine}>2. Jika sinyal internet di sawah lemah, pilih Simpan Offline lalu kirim saat kembali ke desa.</Text>
        <Text style={styles.guideLine}>3. Gunakan menu Tanya AI (Li Niha / Indonesia) untuk berkonsultasi dosis pupuk dan pengendalian hama.</Text>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={confirmLogout}>
        <Ionicons name="log-out-outline" size={20} color="#FFFFFF" />
        <Text style={styles.logoutText}>Keluar dari Akun</Text>
      </TouchableOpacity>

      {/* Modal Edit Profil */}
      <Modal visible={editModal} transparent animationType="slide" onRequestClose={() => setEditModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Edit Profil Pengguna</Text>
            <Text style={styles.inputLabel}>Nama Lengkap</Text>
            <TextInput style={styles.modalInput} value={namaLengkap} onChangeText={setNamaLengkap} />
            <Text style={styles.inputLabel}>Kecamatan</Text>
            <TextInput style={styles.modalInput} value={kecamatan} onChangeText={setKecamatan} />
            <Text style={styles.inputLabel}>Desa / Kelurahan</Text>
            <TextInput style={styles.modalInput} value={desa} onChangeText={setDesa} />
            <Text style={styles.inputLabel}>Nomor HP</Text>
            <TextInput style={styles.modalInput} value={noHp} onChangeText={setNoHp} keyboardType="phone-pad" />
            <Text style={styles.inputLabel}>Password Baru (Kosongkan jika tidak diubah)</Text>
            <TextInput
              style={styles.modalInput}
              value={passwordBaru}
              onChangeText={setPasswordBaru}
              secureTextEntry
              placeholder="Minimal 6 karakter"
            />
            <View style={styles.modalRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditModal(false)}>
                <Text style={styles.cancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleSaveProfile} disabled={saving}>
                <Text style={styles.confirmText}>{saving ? 'Menyimpan...' : 'Simpan'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  content: { padding: 16, paddingBottom: 32 },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    elevation: 2,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#DCFCE7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  name: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  roleBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 6,
    marginBottom: 14,
  },
  roleText: { fontSize: 11, fontWeight: '800', color: '#166534' },
  infoBox: { width: '100%', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 8 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoLabel: { fontSize: 13, color: '#64748B' },
  infoVal: { fontSize: 13, fontWeight: '700', color: '#1E293B' },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#86EFAC',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  editBtnText: { fontSize: 13, fontWeight: '700', color: '#1B5E20' },
  adminSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginTop: 14,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  adminHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#14532D', marginBottom: 8 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  statBox: {
    width: '48%',
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  statNum: { fontSize: 20, fontWeight: '800', color: '#1B5E20' },
  statLabel: { fontSize: 12, color: '#475569', marginTop: 2 },
  subAdminTitle: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 8 },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 8,
  },
  userItemName: { fontSize: 13.5, fontWeight: '700', color: '#0F172A' },
  userItemMeta: { fontSize: 11.5, color: '#64748B', marginTop: 2 },
  roleActionBtn: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },
  roleActionText: { fontSize: 11, fontWeight: '700', color: '#1D4ED8' },
  delIconBtn: {
    padding: 6,
    backgroundColor: '#FEF2F2',
    borderRadius: 6,
  },
  serverInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
    fontSize: 13,
    backgroundColor: '#F8FAFC',
  },
  saveServerBtn: {
    backgroundColor: '#1B5E20',
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: 'center',
    marginTop: 8,
  },
  saveServerText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  guideCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginTop: 14,
    elevation: 2,
  },
  guideLine: { fontSize: 13, color: '#475569', lineHeight: 20, marginBottom: 6 },
  logoutBtn: {
    flexDirection: 'row',
    backgroundColor: '#DC2626',
    borderRadius: 12,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
  },
  logoutText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalBox: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A', marginBottom: 10 },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 8, marginBottom: 4 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 42,
    fontSize: 14,
  },
  modalRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, backgroundColor: '#F1F5F9' },
  cancelText: { fontWeight: '600', color: '#475569' },
  confirmBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8, backgroundColor: '#1B5E20' },
  confirmText: { fontWeight: '700', color: '#FFFFFF' },
});