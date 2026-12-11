import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, Modal, TextInput, Alert, RefreshControl
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';
import { apiRequest, getServerUrl } from '../services/api';

export default function RiwayatScreen({ user }) {
  const isValidator = user?.role === 'penyuluh' || user?.role === 'admin';
  const [mode, setMode] = useState(isValidator ? 'validasi' : 'pribadi');
  const [items, setItems] = useState([]);
  const [penyakitList, setPenyakitList] = useState([]);
  const [baseUrl, setBaseUrl] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // State modal validasi penyuluh
  const [selectedItem, setSelectedItem] = useState(null);
  const [statusVal, setStatusVal] = useState('tervalidasi');
  const [idPenyakitKoreksi, setIdPenyakitKoreksi] = useState(null);
  const [catatanPenyuluh, setCatatanPenyuluh] = useState('');

  const loadData = async () => {
    try {
      const url = await getServerUrl();
      setBaseUrl(url);

      if (mode === 'validasi' && isValidator) {
        const [resAntrean, resPenyakit] = await Promise.all([
          apiRequest('/api/validasi/antrean'),
          apiRequest('/api/penyakit'),
        ]);
        setItems(resAntrean.data || []);
        setPenyakitList(resPenyakit.data || []);
      } else {
        const resRiwayat = await apiRequest('/api/deteksi/riwayat');
        setItems(resRiwayat.data || []);
      }
    } catch (error) {
      // Abaikan jika offline
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [mode])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const openModalValidasi = (item) => {
    setSelectedItem(item);
    setStatusVal('tervalidasi');
    setIdPenyakitKoreksi(item.id_penyakit);
    setCatatanPenyuluh(item.catatan_penyuluh || '');
  };

  const handleSubmitValidasi = async () => {
    try {
      await apiRequest(`/api/validasi/${selectedItem.id_deteksi}`, {
        method: 'PUT',
        body: JSON.stringify({
          status_validasi: statusVal,
          id_penyakit_koreksi: idPenyakitKoreksi,
          catatan_penyuluh: catatanPenyuluh.trim(),
        }),
      });
      setSelectedItem(null);
      Alert.alert('Berhasil', 'Status validasi diagnosis berhasil disimpan.');
      loadData();
    } catch (error) {
      Alert.alert('Gagal', error.message);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.title}>
        {mode === 'validasi' ? 'Validasi Diagnosis Penyuluh' : 'Riwayat Pemindaian Padi'}
      </Text>

      {/* Switch Mode khusus Penyuluh & Admin */}
      {isValidator && (
        <View style={styles.switchRow}>
          <TouchableOpacity
            style={[styles.switchBtn, mode === 'validasi' && styles.switchBtnActive]}
            onPress={() => setMode('validasi')}
          >
            <Text style={[styles.switchText, mode === 'validasi' && styles.switchTextActive]}>
              Antrean Validasi Petani
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.switchBtn, mode === 'pribadi' && styles.switchBtnActive]}
            onPress={() => setMode('pribadi')}
          >
            <Text style={[styles.switchText, mode === 'pribadi' && styles.switchTextActive]}>
              Scan Saya
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {items.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="document-text-outline" size={40} color={COLORS.textMuted} />
          <Text style={styles.emptyText}>Belum ada data pemindaian yang tercatat.</Text>
        </View>
      ) : (
        items.map((item) => (
          <View key={item.id_deteksi} style={styles.card}>
            <View style={styles.cardTop}>
              <Image
                source={{ uri: `${baseUrl}${item.foto_daun_url}` }}
                style={styles.thumb}
              />
              <View style={{ flex: 1 }}>
                <View style={styles.statusRow}>
                  <View
                    style={[
                      styles.statusBadge,
                      item.status_validasi === 'tervalidasi'
                        ? styles.bgGreen
                        : item.status_validasi === 'dikoreksi'
                        ? styles.bgAmber
                        : styles.bgGray,
                    ]}
                  >
                    <Text style={styles.statusText}>{item.status_validasi.toUpperCase()}</Text>
                  </View>
                  <Text style={styles.accText}>{item.akurasi_ai}% AI</Text>
                </View>

                <Text style={styles.diseaseTitle}>
                  {item.nama_penyakit || 'Tidak Dikenali'}
                </Text>
                <Text style={styles.locText}>
                  {item.nama_petani ? `Petani: ${item.nama_petani} • ` : ''}
                  {item.lokasi_lahan}
                </Text>
              </View>
            </View>

            {item.catatan_penyuluh && (
              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>Catatan Penyuluh:</Text>
                <Text style={styles.noteBody}>{item.catatan_penyuluh}</Text>
              </View>
            )}

            {mode === 'validasi' && isValidator && (
              <TouchableOpacity
                style={styles.validateBtn}
                onPress={() => openModalValidasi(item)}
              >
                <Ionicons name="checkmark-done" size={16} color="#FFF" />
                <Text style={styles.validateBtnText}>Periksa & Validasi Diagnosis</Text>
              </TouchableOpacity>
            )}
          </View>
        ))
      )}

      <View style={{ height: 30 }} />

      {/* Modal Validasi Penyuluh */}
      <Modal visible={!!selectedItem} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Validasi Lapangan</Text>
              <TouchableOpacity onPress={() => setSelectedItem(null)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Keputusan Validasi:</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
              <TouchableOpacity
                style={[styles.choiceBtn, statusVal === 'tervalidasi' && styles.choiceBtnActive]}
                onPress={() => setStatusVal('tervalidasi')}
              >
                <Text style={[styles.choiceText, statusVal === 'tervalidasi' && { color: '#FFF' }]}>
                  Benarkan AI (Tervalidasi)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.choiceBtn, statusVal === 'dikoreksi' && styles.choiceBtnActive]}
                onPress={() => setStatusVal('dikoreksi')}
              >
                <Text style={[styles.choiceText, statusVal === 'dikoreksi' && { color: '#FFF' }]}>
                  Koreksi Penyakit
                </Text>
              </TouchableOpacity>
            </View>

            {statusVal === 'dikoreksi' && (
              <>
                <Text style={styles.label}>Pilih Diagnosis yang Benar:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                  {penyakitList.map((p) => (
                    <TouchableOpacity
                      key={p.id_penyakit}
                      style={[styles.choiceBtn, idPenyakitKoreksi === p.id_penyakit && styles.choiceBtnActive]}
                      onPress={() => setIdPenyakitKoreksi(p.id_penyakit)}
                    >
                      <Text style={[styles.choiceText, idPenyakitKoreksi === p.id_penyakit && { color: '#FFF' }]}>
                        {p.nama_penyakit}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            <Text style={styles.label}>Catatan & Saran Penyuluh untuk Petani:</Text>
            <TextInput
              style={styles.textArea}
              multiline
              numberOfLines={3}
              placeholder="Contoh: Segera kurangi pupuk Urea dan semprot fungisida berbahan aktif Trisiklazol."
              value={catatanPenyuluh}
              onChangeText={setCatatanPenyuluh}
            />

            <TouchableOpacity style={styles.saveBtn} onPress={handleSubmitValidasi}>
              <Text style={styles.saveBtnText}>Simpan Hasil Validasi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 12 },
  switchRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  switchBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  switchBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  switchText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  switchTextActive: { color: '#FFF' },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 13, color: COLORS.textMuted, marginTop: 8 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTop: { flexDirection: 'row', gap: 12 },
  thumb: { width: 72, height: 72, borderRadius: 10, backgroundColor: COLORS.border },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  bgGreen: { backgroundColor: COLORS.primarySoft },
  bgAmber: { backgroundColor: COLORS.accentSoft },
  bgGray: { backgroundColor: '#F1F5F9' },
  statusText: { fontSize: 10, fontWeight: '800', color: COLORS.text },
  accText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  diseaseTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginTop: 4 },
  locText: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  noteBox: {
    marginTop: 10,
    backgroundColor: COLORS.primarySoft,
    padding: 10,
    borderRadius: 8,
  },
  noteTitle: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  noteBody: { fontSize: 12, color: COLORS.text, marginTop: 2 },
  validateBtn: {
    marginTop: 10,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  validateBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  choiceBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  choiceBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  choiceText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  textArea: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
});