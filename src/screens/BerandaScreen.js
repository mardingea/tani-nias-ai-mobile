import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Alert, TextInput, RefreshControl
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { COLORS, KECAMATAN_NIAS } from '../utils/theme';
import { apiRequest, getOfflineScans, syncOfflineScans } from '../services/api';
import FertilizerCalculatorModal from '../components/FertilizerCalculatorModal';

export default function BerandaScreen({ user, navigation }) {
  const [wabahList, setWabahList] = useState([]);
  const [penyakitList, setPenyakitList] = useState([]);
  const [offlineCount, setOfflineCount] = useState(0);
  const [selectedPenyakit, setSelectedPenyakit] = useState(null);
  const [showWabahModal, setShowWabahModal] = useState(false);
  const [editingWabahId, setEditingWabahId] = useState(null);
  const [showCalcModal, setShowCalcModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Form buat peringatan wabah (khusus penyuluh/admin)
  const [wabahPenyakitId, setWabahPenyakitId] = useState(2);
  const [wabahKecamatan, setWabahKecamatan] = useState(user?.kecamatan || 'Gido');
  const [wabahLevel, setWabahLevel] = useState('waspada');
  const [wabahDeskripsi, setWabahDeskripsi] = useState('');

  const loadData = async () => {
    try {
      const offline = await getOfflineScans();
      setOfflineCount(offline.length);

      const [resWabah, resPenyakit] = await Promise.all([
        apiRequest('/api/wabah'),
        apiRequest('/api/penyakit'),
      ]);
      setWabahList(resWabah.data || []);
      setPenyakitList(resPenyakit.data || []);
    } catch (error) {
      // Tetap bisa tampil jika offline
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleSyncOffline = async () => {
    const result = await syncOfflineScans();
    Alert.alert(
      'Sinkronisasi Selesai',
      `${result.synced} foto daun berhasil dianalisis server.\nSisa antrean offline: ${result.remaining}.`
    );
    loadData();
  };

  const speakDetail = (item) => {
    Speech.stop();
    const text = `${item.nama_penyakit}. Istilah Nias: ${item.nama_lokal_nias || '-'}. Gejala: ${item.gejala}. Solusi organik: ${item.solusi_organik}. Solusi kimia: ${item.solusi_kimia}.`;
    Speech.speak(text, { language: 'id-ID', rate: 0.95 });
  };

  const openCreateWabahModal = () => {
    setEditingWabahId(null);
    setWabahPenyakitId(2);
    setWabahKecamatan(user?.kecamatan || 'Gido');
    setWabahLevel('waspada');
    setWabahDeskripsi('');
    setShowWabahModal(true);
  };

  const openEditWabahModal = (w) => {
    setEditingWabahId(w.id_peringatan);
    setWabahPenyakitId(w.id_penyakit || 2);
    setWabahKecamatan(w.kecamatan || 'Gido');
    setWabahLevel(w.tingkat_bahaya || 'waspada');
    setWabahDeskripsi(w.deskripsi || '');
    setShowWabahModal(true);
  };

  const handleSaveWabah = async () => {
    if (!wabahDeskripsi.trim()) {
      Alert.alert('Perhatian', 'Isi deskripsi peringatan wabah terlebih dahulu.');
      return;
    }
    try {
      const endpoint = editingWabahId ? `/api/wabah/${editingWabahId}` : '/api/wabah';
      const method = editingWabahId ? 'PUT' : 'POST';
      await apiRequest(endpoint, {
        method,
        body: JSON.stringify({
          id_penyakit: wabahPenyakitId,
          kecamatan: wabahKecamatan,
          tingkat_bahaya: wabahLevel,
          deskripsi: wabahDeskripsi.trim(),
        }),
      });
      setShowWabahModal(false);
      setEditingWabahId(null);
      setWabahDeskripsi('');
      Alert.alert(
        'Berhasil',
        editingWabahId
          ? 'Peringatan dini wabah berhasil diperbarui.'
          : 'Peringatan dini wabah telah diterbitkan untuk petani.'
      );
      loadData();
    } catch (error) {
      Alert.alert('Gagal', error.message);
    }
  };

  const handleDeleteWabah = (w) => {
    Alert.alert(
      'Hapus Peringatan Wabah',
      `Hapus peringatan ${w.nama_penyakit} untuk Kec. ${w.kecamatan}?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiRequest(`/api/wabah/${w.id_peringatan}`, { method: 'DELETE' });
              Alert.alert('Terhapus', 'Peringatan wabah berhasil dihapus.');
              loadData();
            } catch (error) {
              Alert.alert('Gagal', error.message);
            }
          },
        },
      ]
    );
  };

  const canManageWabah = user?.role === 'penyuluh' || user?.role === 'admin';

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header Sapaan */}
      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.greeting}>Ya'ahowu, {user?.nama_lengkap}</Text>
            <Text style={styles.locationText}>
              <Ionicons name="location-outline" size={13} color="#DCFCE7" /> Kec. {user?.kecamatan} {'\u2022'} {user?.role === 'penyuluh' ? 'Penyuluh Pertanian' : user?.role === 'admin' ? 'Administrator' : 'Petani Padi'}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.quickScanBtn}
          onPress={() => navigation.navigate('Scan')}
        >
          <Ionicons name="camera" size={20} color={COLORS.primary} />
          <Text style={styles.quickScanText}>Periksa Daun Padi Sekarang</Text>
        </TouchableOpacity>
      </View>

            {/* Pintasan Kalkulator Pupuk & Tangki Satuan Rante */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setShowCalcModal(true)}
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 14,
          padding: 13,
          marginBottom: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          borderWidth: 1,
          borderColor: '#DCFCE7',
          elevation: 2,
        }}
      >
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: 12,
            backgroundColor: '#FEF3C7',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Ionicons name="calculator-outline" size={22} color="#B45309" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#14532D' }}>
            Kalkulator Pupuk & Tangki (Rante)
          </Text>
          <Text style={{ fontSize: 11.5, color: '#64748B', marginTop: 1 }}>
            Hitung takaran Urea, NPK & tangki 16L per rante
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#1B5E20" />
      </TouchableOpacity>

      <FertilizerCalculatorModal visible={showCalcModal} onClose={() => setShowCalcModal(false)} />

      {/* Banner Antrean Offline jika ada */}
      {offlineCount > 0 && (
        <View style={styles.offlineBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.offlineTitle}>{offlineCount} Foto Daun Tersimpan Offline</Text>
            <Text style={styles.offlineSub}>Ketuk sinkronkan saat sinyal internet tersedia.</Text>
          </View>
          <TouchableOpacity style={styles.syncBtn} onPress={handleSyncOffline}>
            <Ionicons name="cloud-upload" size={16} color="#FFF" />
            <Text style={styles.syncBtnText}>Kirim</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Bagian Peringatan Dini Wabah */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Peringatan Dini Wabah Nias</Text>
        {canManageWabah && (
          <TouchableOpacity style={styles.addAlertBtn} onPress={openCreateWabahModal}>
            <Ionicons name="add-circle" size={16} color="#FFF" />
            <Text style={styles.addAlertText}>Terbitkan Alert</Text>
          </TouchableOpacity>
        )}
      </View>

      {wabahList.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>Belum ada peringatan wabah aktif di wilayah Nias.</Text>
        </View>
      ) : (
        wabahList.map((w) => (
          <View key={w.id_peringatan} style={styles.wabahCard}>
            <View style={styles.wabahHeader}>
              <View style={[styles.badge, w.tingkat_bahaya === 'darurat' ? styles.badgeDanger : styles.badgeWarn]}>
                <Text style={styles.badgeText}>{w.tingkat_bahaya.toUpperCase()}</Text>
              </View>
              <Text style={styles.wabahKec}>Kec. {w.kecamatan}</Text>
            </View>
            <Text style={styles.wabahDisease}>{w.nama_penyakit} ({w.nama_lokal_nias})</Text>
            <Text style={styles.wabahDesc}>{w.deskripsi}</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <Text style={[styles.wabahAuthor, { marginTop: 0, flex: 1 }]}>Oleh: {w.nama_pembuat}</Text>
              {canManageWabah && (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    onPress={() => openEditWabahModal(w)}
                    style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#E0F2FE', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, gap: 4 }}
                  >
                    <Ionicons name="create-outline" size={14} color="#0369A1" />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#0369A1' }}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDeleteWabah(w)}
                    style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEE2E2', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, gap: 4 }}
                  >
                    <Ionicons name="trash-outline" size={14} color="#B91C1C" />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#B91C1C' }}>Hapus</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        ))
      )}

      {/* Bagian Ensiklopedia Penyakit Padi */}
      <Text style={[styles.sectionTitle, { marginTop: 18, marginBottom: 10 }]}>
        Ensiklopedia Penyakit Padi
      </Text>
      {penyakitList.map((p) => (
        <TouchableOpacity
          key={p.id_penyakit}
          style={styles.diseaseCard}
          onPress={() => setSelectedPenyakit(p)}
        >
          <View style={styles.codeBadge}>
            <Text style={styles.codeText}>{p.kode_penyakit}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.diseaseName}>{p.nama_penyakit}</Text>
            <Text style={styles.diseaseNias}>{p.nama_lokal_nias}</Text>
            <Text numberOfLines={2} style={styles.diseaseSnippet}>{p.gejala}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
        </TouchableOpacity>
      ))}

      <View style={{ height: 30 }} />

      {/* Modal Detail Penyakit */}
      <Modal visible={!!selectedPenyakit} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedPenyakit && (
              <ScrollView>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{selectedPenyakit.nama_penyakit}</Text>
                  <TouchableOpacity onPress={() => { Speech.stop(); setSelectedPenyakit(null); }}>
                    <Ionicons name="close" size={24} color={COLORS.text} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.modalNias}>{selectedPenyakit.nama_lokal_nias}</Text>

                <TouchableOpacity style={styles.ttsBtn} onPress={() => speakDetail(selectedPenyakit)}>
                  <Ionicons name="volume-high" size={18} color="#FFF" />
                  <Text style={styles.ttsBtnText}>Dengarkan Penjelasan (Suara)</Text>
                </TouchableOpacity>

                <Text style={styles.detailLabel}>Gejala Klinis:</Text>
                <Text style={styles.detailBody}>{selectedPenyakit.gejala}</Text>

                <Text style={styles.detailLabel}>Penyebab:</Text>
                <Text style={styles.detailBody}>{selectedPenyakit.penyebab}</Text>

                <Text style={styles.detailLabel}>Pengendalian Organik / Nabati:</Text>
                <Text style={styles.detailBody}>{selectedPenyakit.solusi_organik}</Text>

                <Text style={styles.detailLabel}>Pengendalian Kimia (Dosis Tepat):</Text>
                <Text style={styles.detailBody}>{selectedPenyakit.solusi_kimia}</Text>

                <Text style={styles.detailLabel}>Pencegahan:</Text>
                <Text style={styles.detailBody}>{selectedPenyakit.pencegahan}</Text>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Modal Terbitkan Peringatan Wabah (Penyuluh/Admin) */}
      <Modal visible={showWabahModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingWabahId ? 'Edit Peringatan Wabah' : 'Terbitkan Peringatan Wabah'}</Text>
              <TouchableOpacity onPress={() => setShowWabahModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.detailLabel}>Jenis Penyakit:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              {penyakitList.filter((x) => x.kode_penyakit !== 'P00').map((p) => (
                <TouchableOpacity
                  key={p.id_penyakit}
                  style={[styles.selectChip, wabahPenyakitId === p.id_penyakit && styles.selectChipActive]}
                  onPress={() => setWabahPenyakitId(p.id_penyakit)}
                >
                  <Text style={[styles.selectChipText, wabahPenyakitId === p.id_penyakit && { color: '#FFF' }]}>
                    {p.nama_penyakit}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.detailLabel}>Kecamatan Terdampak:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              {KECAMATAN_NIAS.map((kec) => (
                <TouchableOpacity
                  key={kec}
                  style={[styles.selectChip, wabahKecamatan === kec && styles.selectChipActive]}
                  onPress={() => setWabahKecamatan(kec)}
                >
                  <Text style={[styles.selectChipText, wabahKecamatan === kec && { color: '#FFF' }]}>{kec}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.detailLabel}>Tingkat Bahaya:</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              {['waspada', 'siaga', 'darurat'].map((lvl) => (
                <TouchableOpacity
                  key={lvl}
                  style={[styles.selectChip, wabahLevel === lvl && styles.selectChipActive]}
                  onPress={() => setWabahLevel(lvl)}
                >
                  <Text style={[styles.selectChipText, wabahLevel === lvl && { color: '#FFF' }]}>
                    {lvl.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.detailLabel}>Imbauan Lapangan:</Text>
            <TextInput
              style={styles.textArea}
              multiline
              numberOfLines={3}
              placeholder="Tulis imbauan pencegahan untuk petani di kecamatan tersebut..."
              value={wabahDeskripsi}
              onChangeText={setWabahDeskripsi}
            />

            <TouchableOpacity style={styles.submitBtn} onPress={handleSaveWabah}>
              <Text style={styles.submitBtnText}>{editingWabahId ? 'Simpan Perubahan' : 'Terbitkan Peringatan'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  heroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 19, fontWeight: '800', color: '#FFFFFF' },
  locationText: { fontSize: 12, color: '#DCFCE7', marginTop: 4 },
  quickScanBtn: {
    marginTop: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  quickScanText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  offlineBanner: {
    backgroundColor: COLORS.accentSoft,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  offlineTitle: { fontSize: 13, fontWeight: '700', color: '#92400E' },
  offlineSub: { fontSize: 11, color: '#B45309' },
  syncBtn: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  syncBtnText: { color: '#FFF', fontWeight: '700', fontSize: 12 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  addAlertBtn: {
    backgroundColor: COLORS.warning,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addAlertText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  emptyCard: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center' },
  wabahCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  wabahHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeWarn: { backgroundColor: COLORS.warningSoft },
  badgeDanger: { backgroundColor: COLORS.dangerSoft },
  badgeText: { fontSize: 10, fontWeight: '800', color: COLORS.warning },
  wabahKec: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  wabahDisease: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  wabahDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 4, lineHeight: 18 },
  wabahAuthor: { fontSize: 11, color: COLORS.primary, marginTop: 6, fontWeight: '600' },
  diseaseCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  codeBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeText: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  diseaseName: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  diseaseNias: { fontSize: 12, fontStyle: 'italic', color: COLORS.primaryLight, marginBottom: 2 },
  diseaseSnippet: { fontSize: 12, color: COLORS.textMuted },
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
    maxHeight: '85%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text, flex: 1 },
  modalNias: { fontSize: 13, fontStyle: 'italic', color: COLORS.primary, marginTop: 2, marginBottom: 12 },
  ttsBtn: {
    backgroundColor: COLORS.primaryLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
    marginBottom: 14,
  },
  ttsBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  detailLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 10, marginBottom: 4 },
  detailBody: { fontSize: 13, color: COLORS.textMuted, lineHeight: 19 },
  selectChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  selectChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  selectChipText: { fontSize: 12, color: COLORS.text, fontWeight: '600' },
  textArea: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  submitBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
});