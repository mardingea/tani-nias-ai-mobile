import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { COLORS } from '../utils/theme';
import { apiRequest, getServerUrl } from '../services/api';

function cleanSpeechText(raw) {
  return (raw || '')
    .replace(/[*#`~_•]/g, '')
    .replace(/\n+/g, '. ... ')
    .replace(/\.\s+/g, '. ... ')
    .trim();
}

function getStatusInfo(status) {
  const s = (status || 'menunggu').toLowerCase();
  if (s === 'tervalidasi') {
    return {
      label: 'TERVALIDASI',
      desc: 'Diagnosis AI telah diperiksa dan dibenarkan oleh Penyuluh Pertanian.',
      bg: '#DCFCE7',
      color: '#166534',
    };
  }
  if (s === 'dikoreksi') {
    return {
      label: 'DIKOREKSI',
      desc: 'Diagnosis telah diperbaiki oleh Penyuluh Pertanian sesuai kondisi lapangan.',
      bg: '#FEF3C7',
      color: '#92400E',
    };
  }
  return {
    label: 'MENUNGGU',
    desc: 'Menunggu peninjauan dari Penyuluh Pertanian lapangan.',
    bg: '#F1F5F9',
    color: '#475569',
  };
}

export default function RiwayatScreen({ user }) {
  const isValidator = user?.role === 'penyuluh' || user?.role === 'admin';
  const [mode, setMode] = useState(isValidator ? 'validasi' : 'pribadi');
  const [items, setItems] = useState([]);
  const [penyakitList, setPenyakitList] = useState([]);
  const [baseUrl, setBaseUrl] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // State modal detail riwayat (saat kartu diklik)
  const [detailItem, setDetailItem] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // State modal validasi penyuluh
  const [selectedItem, setSelectedItem] = useState(null);
  const [statusVal, setStatusVal] = useState('tervalidasi');
  const [idPenyakitKoreksi, setIdPenyakitKoreksi] = useState(null);
  const [catatanPenyuluh, setCatatanPenyuluh] = useState('');

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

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

  const closeDetailModal = () => {
    Speech.stop();
    setIsSpeaking(false);
    setIsPaused(false);
    setDetailItem(null);
  };

  const handleBersihkanRiwayat = () => {
    if (items.length === 0 || deleting) return;

    let title = 'Bersihkan Riwayat Pribadi?';
    let message = `Semua riwayat pemindaian milik akun Anda (${items.length} data) akan dihapus permanen.`;
    let scope = 'pribadi';

    if (mode === 'validasi' && isValidator) {
      scope = 'validasi';
      if (user?.role === 'penyuluh') {
        title = 'Bersihkan Riwayat Selesai Validasi?';
        message =
          'Hanya riwayat yang sudah berstatus TERVALIDASI atau DIKOREKSI yang akan dihapus. Antrean yang masih MENUNGGU pemeriksaan tetap aman.';
      } else {
        title = 'Bersihkan Semua Riwayat Sistem?';
        message = `Seluruh data riwayat pemindaian dari semua pengguna (${items.length} data) akan dihapus permanen.`;
      }
    }

    Alert.alert(title, message, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Bersihkan',
        style: 'destructive',
        onPress: async () => {
          try {
            setDeleting(true);
            const res = await apiRequest(`/api/deteksi/riwayat?scope=${scope}`, {
              method: 'DELETE',
            });
            Alert.alert('Selesai', res.message || 'Riwayat berhasil dibersihkan.');
            await loadData();
          } catch (error) {
            Alert.alert('Gagal', error.message);
          } finally {
            setDeleting(false);
          }
        },
      },
    ]);
  };

  const handleHapusSatu = (item) => {
    if (!item || deleting) return;
    Alert.alert(
      'Hapus Riwayat Ini?',
      `Data pemindaian "${item.nama_penyakit || 'Objek Tidak Dikenali'}" akan dihapus permanen.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);
              await apiRequest(`/api/deteksi/riwayat/${item.id_deteksi}`, {
                method: 'DELETE',
              });
              closeDetailModal();
              Alert.alert('Berhasil', 'Data riwayat pemindaian telah dihapus.');
              await loadData();
            } catch (error) {
              Alert.alert('Gagal', error.message);
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  const handleToggleSpeech = () => {
    if (!detailItem) return;

    if (isSpeaking) {
      if (isPaused) {
        Speech.resume();
        setIsPaused(false);
      } else {
        Speech.pause();
        setIsPaused(true);
      }
      return;
    }

    const nama = detailItem.nama_penyakit || 'Objek belum dikenali sebagai penyakit padi';
    const catatan = detailItem.catatan_penyuluh
      ? `Catatan penyuluh: ${detailItem.catatan_penyuluh}. `
      : '';
    const organik = detailItem.solusi_organik
      ? `Solusi organik: ${detailItem.solusi_organik}. `
      : '';
    const kimia = detailItem.solusi_kimia
      ? `Rekomendasi obat kimia: ${detailItem.solusi_kimia}. `
      : '';

    const fullText = cleanSpeechText(
      `Hasil riwayat pemindaian: ${nama}, akurasi AI ${detailItem.akurasi_ai} persen. ${catatan}${organik}${kimia}`
    );

    Speech.stop();
    setIsSpeaking(true);
    setIsPaused(false);
    Speech.speak(fullText, {
      language: 'id-ID',
      rate: 0.78,
      onDone: () => {
        setIsSpeaking(false);
        setIsPaused(false);
      },
      onStopped: () => {
        setIsSpeaking(false);
        setIsPaused(false);
      },
      onError: () => {
        setIsSpeaking(false);
        setIsPaused(false);
      },
    });
  };

  const handleStopSpeech = () => {
    Speech.stop();
    setIsSpeaking(false);
    setIsPaused(false);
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
      <View style={styles.headerRow}>
        <Text style={styles.title}>
          {mode === 'validasi' ? 'Validasi Diagnosis' : 'Riwayat Pemindaian'}
        </Text>

        {items.length > 0 && (
          <TouchableOpacity
            style={styles.clearAllBtn}
            onPress={handleBersihkanRiwayat}
            disabled={deleting}
          >
            <Ionicons name="trash-outline" size={15} color="#DC2626" />
            <Text style={styles.clearAllText}>
              {deleting ? 'Menghapus...' : 'Bersihkan'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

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
        items.map((item) => {
          const st = getStatusInfo(item.status_validasi);
          return (
            <TouchableOpacity
              key={item.id_deteksi}
              activeOpacity={0.85}
              style={styles.card}
              onPress={() => setDetailItem(item)}
            >
              <View style={styles.cardTop}>
                <Image
                  source={{ uri: `${baseUrl}${item.foto_daun_url}` }}
                  style={styles.thumb}
                />
                <View style={{ flex: 1 }}>
                  <View style={styles.statusRow}>
                    <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                      <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
                    </View>
                    <Text style={styles.accText}>{item.akurasi_ai}% AI</Text>
                  </View>

                  <Text style={styles.diseaseTitle}>
                    {item.nama_penyakit || 'Objek Tidak Dikenali'}
                  </Text>
                  <Text style={styles.locText}>
                    {item.nama_petani ? `Petani: ${item.nama_petani} • ` : ''}
                    {item.lokasi_lahan}
                  </Text>
                  <View style={styles.tapHintRow}>
                    <Text style={styles.tapHintText}>Ketuk untuk detail, solusi & hapus</Text>
                    <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
                  </View>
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
            </TouchableOpacity>
          );
        })
      )}

      <View style={{ height: 30 }} />

      {/* Modal Detail Riwayat Pemindaian (Saat Kartu Diklik) */}
      <Modal
        visible={!!detailItem}
        animationType="slide"
        transparent
        onRequestClose={closeDetailModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '88%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Detail Hasil Pemindaian</Text>
              <TouchableOpacity onPress={closeDetailModal}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {detailItem && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                <Image
                  source={{ uri: `${baseUrl}${detailItem.foto_daun_url}` }}
                  style={styles.detailImage}
                />

                {(() => {
                  const st = getStatusInfo(detailItem.status_validasi);
                  return (
                    <View style={[styles.statusBanner, { backgroundColor: st.bg }]}>
                      <View style={styles.statusBannerTop}>
                        <Text style={[styles.statusBannerTitle, { color: st.color }]}>
                          Status: {st.label}
                        </Text>
                        <Text style={styles.accText}>Akurasi {detailItem.akurasi_ai}%</Text>
                      </View>
                      <Text style={[styles.statusBannerDesc, { color: st.color }]}>{st.desc}</Text>
                    </View>
                  );
                })()}

                <Text style={styles.detailDisease}>
                  {detailItem.nama_penyakit || 'Objek Tidak Dikenali sebagai Daun Padi'}
                </Text>
                {detailItem.nama_lokal_nias && (
                  <Text style={styles.detailNias}>{detailItem.nama_lokal_nias}</Text>
                )}
                <Text style={styles.detailMeta}>
                  Lokasi: {detailItem.lokasi_lahan || '-'}
                </Text>

                {/* Tombol Baca Suara Pelan */}
                <View style={styles.ttsRow}>
                  <TouchableOpacity style={[styles.ttsBtn, { flex: 1 }]} onPress={handleToggleSpeech}>
                    <Ionicons
                      name={isSpeaking ? (isPaused ? 'play' : 'pause') : 'volume-high'}
                      size={18}
                      color="#FFF"
                    />
                    <Text style={styles.ttsBtnText}>
                      {isSpeaking ? (isPaused ? 'Lanjutkan Suara' : 'Jeda Suara') : 'Bacakan Solusi (Suara)'}
                    </Text>
                  </TouchableOpacity>
                  {isSpeaking && (
                    <TouchableOpacity style={styles.stopTtsBtn} onPress={handleStopSpeech}>
                      <Ionicons name="stop" size={18} color="#FFF" />
                      <Text style={styles.ttsBtnText}>Stop</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {detailItem.catatan_penyuluh && (
                  <View style={styles.noteBox}>
                    <Text style={styles.noteTitle}>
                      Catatan Penyuluh {detailItem.nama_penyuluh_validator ? `(${detailItem.nama_penyuluh_validator})` : ''}:
                    </Text>
                    <Text style={styles.noteBody}>{detailItem.catatan_penyuluh}</Text>
                  </View>
                )}

                {detailItem.gejala && (
                  <>
                    <Text style={styles.secLabel}>Gejala pada Tanaman:</Text>
                    <Text style={styles.secBody}>{detailItem.gejala}</Text>
                  </>
                )}

                {detailItem.solusi_organik && (
                  <>
                    <Text style={styles.secLabel}>Solusi Organik / Alami:</Text>
                    <Text style={styles.secBody}>{detailItem.solusi_organik}</Text>
                  </>
                )}

                {detailItem.solusi_kimia && (
                  <>
                    <Text style={styles.secLabel}>Rekomendasi Obat / Kimia:</Text>
                    <Text style={styles.secBody}>{detailItem.solusi_kimia}</Text>
                  </>
                )}

                {detailItem.pencegahan && (
                  <>
                    <Text style={styles.secLabel}>Pencegahan Penularan:</Text>
                    <Text style={styles.secBody}>{detailItem.pencegahan}</Text>
                  </>
                )}

                {mode === 'validasi' && isValidator && (
                  <TouchableOpacity
                    style={[styles.validateBtn, { marginTop: 16 }]}
                    onPress={() => {
                      const target = detailItem;
                      closeDetailModal();
                      openModalValidasi(target);
                    }}
                  >
                    <Ionicons name="checkmark-done" size={17} color="#FFF" />
                    <Text style={styles.validateBtnText}>Validasi / Koreksi Sekarang</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.deleteSingleBtn}
                  onPress={() => handleHapusSatu(detailItem)}
                  disabled={deleting}
                >
                  <Ionicons name="trash-outline" size={17} color="#DC2626" />
                  <Text style={styles.deleteSingleText}>
                    {deleting ? 'Menghapus...' : 'Hapus Riwayat Ini'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text, flex: 1 },
  clearAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
  },
  clearAllText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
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
  thumb: { width: 76, height: 76, borderRadius: 10, backgroundColor: COLORS.border },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: '800' },
  accText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  diseaseTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginTop: 4 },
  locText: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  tapHintRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 2 },
  tapHintText: { fontSize: 11.5, fontWeight: '700', color: COLORS.primary },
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
  deleteSingleBtn: {
    marginTop: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 11,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  deleteSingleText: { color: '#DC2626', fontWeight: '700', fontSize: 13 },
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
  detailImage: {
    width: '100%',
    height: 200,
    borderRadius: 14,
    backgroundColor: COLORS.border,
    marginBottom: 12,
    resizeMode: 'cover',
  },
  statusBanner: {
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  statusBannerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBannerTitle: { fontSize: 12, fontWeight: '800' },
  statusBannerDesc: { fontSize: 11.5, marginTop: 3 },
  detailDisease: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  detailNias: { fontSize: 13, fontStyle: 'italic', color: COLORS.primaryLight, marginTop: 2 },
  detailMeta: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  ttsRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  ttsBtn: {
    backgroundColor: COLORS.accent,
    paddingVertical: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  stopTtsBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  ttsBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  secLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 12, marginBottom: 4 },
  secBody: { fontSize: 13, color: COLORS.textMuted, lineHeight: 19 },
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
