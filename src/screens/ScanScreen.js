import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';
import { uploadLeafScan, saveOfflineScan } from '../services/api';

function cleanTextForSpeech(raw) {
  return (raw || '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/#/g, '')
    .replace(/\n+/g, '. ... ').replace(/\.\s+/g, '. ... ')
    .trim();
}

export default function ScanScreen({ user }) {
  const [imageUri, setImageUri] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [lokasiLahan, setLokasiLahan] = useState(`Sawah Kec. ${user?.kecamatan || 'Nias'}`);
  const [loading, setLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const laserAnim = useRef(new Animated.Value(0)).current;
  const resultSlide = useRef(new Animated.Value(24)).current;
  const resultFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  useEffect(() => {
    if (loading) {
      laserAnim.setValue(0);
      const scanLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(laserAnim, {
            toValue: 215,
            duration: 1300,
            useNativeDriver: true,
          }),
          Animated.timing(laserAnim, {
            toValue: 0,
            duration: 1300,
            useNativeDriver: true,
          }),
        ])
      );
      scanLoop.start();
      return () => scanLoop.stop();
    }
  }, [loading]);

  useEffect(() => {
    if (scanResult) {
      resultSlide.setValue(24);
      resultFade.setValue(0);
      Animated.parallel([
        Animated.timing(resultFade, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(resultSlide, {
          toValue: 0,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [scanResult]);

  const pickFromCamera = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Izin Kamera', 'Izinkan aplikasi mengakses kamera untuk memotret daun padi.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.35,
        base64: true,
        allowsEditing: false,
      });
      if (!result.canceled && result.assets?.length > 0) {
        Speech.stop();
        setIsSpeaking(false);
        setIsPaused(false);
        setImageUri(result.assets[0].uri);
        setImageBase64(result.assets[0].base64 || null);
        setScanResult(null);
      }
    } catch (err) {
      Alert.alert('Gagal Membuka Kamera', err.message);
    }
  };

  const pickFromGallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Izin Galeri', 'Izinkan aplikasi mengakses galeri foto.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.4,
        base64: true,
      });
      if (!result.canceled && result.assets?.length > 0) {
        Speech.stop();
        setIsSpeaking(false);
        setIsPaused(false);
        setImageUri(result.assets[0].uri);
        setImageBase64(result.assets[0].base64 || null);
        setScanResult(null);
      }
    } catch (err) {
      Alert.alert('Gagal Membuka Galeri', err.message);
    }
  };

  const handleAnalyze = async () => {
    if (!imageUri) {
      Alert.alert('Pilih Foto', 'Ambil foto daun padi lewat kamera atau pilih dari galeri terlebih dahulu.');
      return;
    }

    setLoading(true);
    try {
      const response = await uploadLeafScan(imageUri, lokasiLahan, imageBase64);
      setScanResult(response.data);
    } catch (error) {
      Alert.alert(
        'Analisis Belum Berhasil',
        `Penyebab: ${error.message}\n\nJika Anda berada di sawah tanpa sinyal, pilih "Simpan Offline" untuk dikirim nanti.`,
        [
          { text: 'Tutup', style: 'cancel' },
          {
            text: 'Simpan Offline',
            onPress: async () => {
              const total = await saveOfflineScan(imageUri, lokasiLahan, imageBase64);
              Alert.alert('Tersimpan Offline', `Foto berhasil disimpan di perangkat (Total antrean: ${total}).`);
              setImageUri(null);
              setImageBase64(null);
            },
          },
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSpeech = () => {
    if (!scanResult?.hasil_penyakit) return;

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

    const hp = scanResult.hasil_penyakit;
    const rawSpeech = `Hasil pemeriksaan: ${hp.nama_penyakit}, tingkat keyakinan ${scanResult.akurasi_ai} persen. Analisis visual: ${scanResult.analisis_singkat || ''}. Penanganan organik: ${hp.solusi_organik || '-'}. Penanganan kimia: ${hp.solusi_kimia || '-'}.`;
    const cleanSpeech = cleanTextForSpeech(rawSpeech);

    Speech.stop();
    setIsSpeaking(true);
    setIsPaused(false);
    Speech.speak(cleanSpeech, {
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

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Pemindai Daun Padi AI</Text>
      <Text style={styles.subtitle}>Arahkan kamera berjarak 15–20 cm pada bagian daun yang bergejala</Text>

      <View style={styles.previewBox}>
        {imageUri ? (
          <>
            <Image source={{ uri: imageUri }} style={styles.previewImage} />
            {loading && (
              <View style={styles.scanOverlay}>
                <Animated.View
                  style={[
                    styles.laserLine,
                    { transform: [{ translateY: laserAnim }] },
                  ]}
                />
                <View style={styles.scanBadge}>
                  <Text style={styles.scanBadgeText}>Memindai Pola Bercak Daun...</Text>
                </View>
              </View>
            )}
          </>
        ) : (
          <View style={styles.guideFrame}>
            <Ionicons name="scan-outline" size={64} color={COLORS.primaryLight} />
            <Text style={styles.guideText}>Posisikan helai daun padi di dalam kotak ini</Text>
            <Text style={styles.guideSub}>Pastikan cahaya cukup terang dan foto tidak buram</Text>
          </View>
        )}
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.camBtn} onPress={pickFromCamera} disabled={loading}>
          <Ionicons name="camera" size={20} color="#FFF" />
          <Text style={styles.camBtnText}>Buka Kamera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.galBtn} onPress={pickFromGallery} disabled={loading}>
          <Ionicons name="images" size={20} color={COLORS.primary} />
          <Text style={styles.galBtnText}>Pilih Galeri</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Lokasi Lahan / Desa</Text>
      <TextInput
        style={styles.input}
        value={lokasiLahan}
        onChangeText={setLokasiLahan}
        placeholder="Contoh: Sawah Desa Hiliweto Gido"
      />

      <TouchableOpacity
        style={[styles.analyzeBtn, !imageUri && { opacity: 0.6 }]}
        onPress={handleAnalyze}
        disabled={loading}
      >
        {loading ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <ActivityIndicator color="#FFF" />
            <Text style={styles.analyzeBtnText}>Menganalisis Daun dengan AI...</Text>
          </View>
        ) : (
          <>
            <Ionicons name="sparkles" size={20} color="#FFF" />
            <Text style={styles.analyzeBtnText}>Analisis Penyakit Sekarang</Text>
          </>
        )}
      </TouchableOpacity>

      {scanResult && (
        <Animated.View
          style={[
            styles.resultCard,
            { opacity: resultFade, transform: [{ translateY: resultSlide }] },
          ]}
        >
          <View style={styles.resultHeader}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.resultTag}>HASIL DIAGNOSIS AI</Text>
              <Text style={styles.resultName}>{scanResult.hasil_penyakit?.nama_penyakit}</Text>
              <Text style={styles.resultNias}>{scanResult.hasil_penyakit?.nama_lokal_nias}</Text>
            </View>
            <View style={styles.scoreCircle}>
              <Text style={styles.scoreNum}>{scanResult.akurasi_ai}%</Text>
              <Text style={styles.scoreLabel}>Akurasi</Text>
            </View>
          </View>

          {scanResult.perlu_tinjauan_penyuluh && (
            <View style={styles.reviewNotice}>
              <Ionicons name="alert-circle" size={18} color={COLORS.warning} />
              <Text style={styles.reviewNoticeText}>
                Skor keyakinan di bawah 75%. Data otomatis masuk antrean validasi Penyuluh Pertanian.
              </Text>
            </View>
          )}

          <View style={styles.ttsRow}>
            <TouchableOpacity style={[styles.ttsBtn, { flex: 1 }]} onPress={handleToggleSpeech}>
              <Ionicons name={isSpeaking ? (isPaused ? 'play' : 'pause') : 'volume-high'} size={18} color="#FFF" />
              <Text style={styles.ttsBtnText}>
                {isSpeaking ? (isPaused ? 'Lanjutkan Suara' : 'Jeda Suara') : 'Bacakan Hasil & Solusi'}
              </Text>
            </TouchableOpacity>
            {isSpeaking && (
              <TouchableOpacity style={styles.stopTtsBtn} onPress={handleStopSpeech}>
                <Ionicons name="stop" size={18} color="#FFF" />
                <Text style={styles.ttsBtnText}>Stop</Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.secLabel}>Analisis Visual AI:</Text>
          <Text style={styles.secBody}>{scanResult.analisis_singkat}</Text>

          {scanResult.hasil_penyakit?.solusi_organik && (
            <>
              <Text style={styles.secLabel}>Solusi Organik / Alami:</Text>
              <Text style={styles.secBody}>{scanResult.hasil_penyakit.solusi_organik}</Text>
            </>
          )}

          {scanResult.hasil_penyakit?.solusi_kimia && (
            <>
              <Text style={styles.secLabel}>Rekomendasi Obat / Kimia:</Text>
              <Text style={styles.secBody}>{scanResult.hasil_penyakit.solusi_kimia}</Text>
            </>
          )}

          {scanResult.hasil_penyakit?.pencegahan && (
            <>
              <Text style={styles.secLabel}>Pencegahan Penularan:</Text>
              <Text style={styles.secBody}>{scanResult.hasil_penyakit.pencegahan}</Text>
            </>
          )}
        </Animated.View>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 3, marginBottom: 14 },
  previewBox: {
    height: 230,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.primaryLight,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  previewImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 83, 45, 0.25)',
  },
  laserLine: {
    height: 3.5,
    width: '100%',
    backgroundColor: '#4ADE80',
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 6,
  },
  scanBadge: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    backgroundColor: 'rgba(20, 83, 45, 0.88)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  scanBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  guideFrame: { alignItems: 'center', padding: 20 },
  guideText: { fontSize: 14, fontWeight: '700', color: COLORS.primary, marginTop: 10, textAlign: 'center' },
  guideSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 4, textAlign: 'center' },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  camBtn: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  camBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  galBtn: {
    flex: 1,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  galBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 14,
  },
  analyzeBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  analyzeBtnText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
  resultCard: {
    marginTop: 18,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resultTag: { fontSize: 11, fontWeight: '800', color: COLORS.primary },
  resultName: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  resultNias: { fontSize: 13, fontStyle: 'italic', color: COLORS.primaryLight },
  scoreCircle: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  scoreNum: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  scoreLabel: { fontSize: 10, color: COLORS.primaryLight },
  reviewNotice: {
    marginTop: 12,
    backgroundColor: COLORS.warningSoft,
    padding: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewNoticeText: { fontSize: 12, color: '#9A3412', flex: 1 },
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
});