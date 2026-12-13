import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';

const PRESET_RANTE = ['2', '5', '10', '25'];

export default function FertilizerCalculatorModal({ visible, onClose }) {
  const [ranteInput, setRanteInput] = useState('5');
  const [skema, setSkema] = useState('npk'); // 'npk' (Urea + NPK Phonska) atau 'tunggal' (Urea + SP36 + KCl)
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (!visible) {
      Speech.stop();
      setIsSpeaking(false);
    }
  }, [visible]);

  const rante = Math.max(0, parseFloat(ranteInput.replace(',', '.')) || 0);
  const hektar = (rante / 25).toFixed(2);
  const meterPersegi = Math.round(rante * 400);

  // Standar rekomendasi pemupukan padi sawah:
  // 1 Ha (25 Rante) = 200 kg Urea (8 kg/rante) + 250 kg NPK Phonska (10 kg/rante)
  // Atau Tunggal: 200 kg Urea (8 kg/rante) + 100 kg SP-36 (4 kg/rante) + 100 kg KCl (4 kg/rante)
  const ureaTotal = +(rante * 8).toFixed(1);
  const npkTotal = +(rante * 10).toFixed(1);
  const sp36Total = +(rante * 4).toFixed(1);
  const kclTotal = +(rante * 4).toFixed(1);

  // Tahapan pemberian Urea (Dasar 30%, Susulan I 21 HST 40%, Susulan II 35 HST 30%)
  const ureaDasar = +(ureaTotal * 0.3).toFixed(1);
  const ureaSusulan1 = +(ureaTotal * 0.4).toFixed(1);
  const ureaSusulan2 = +(ureaTotal * 0.3).toFixed(1);

  // Volume semprot standar = 400 L/Ha = 16 L/Rante (tepat 1 tangki 16 liter per rante)
  const jumlahTangki = +(rante * 1).toFixed(1);
  const totalLiterAir = Math.round(rante * 16);

  const handleSpeakResult = () => {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
      return;
    }
    if (rante <= 0) return;

    const kalimat =
      skema === 'npk'
        ? `Untuk luas sawah ${rante} rante, atau sekitar ${hektar} hektar. Kebutuhan pupuk total: Urea ${ureaTotal} kilogram, dan NPK Phonska ${npkTotal} kilogram. Pembagian Urea: pupuk dasar ${ureaDasar} kilogram, susulan pertama umur 21 hari ${ureaSusulan1} kilogram, dan susulan kedua umur 35 hari ${ureaSusulan2} kilogram. Untuk penyemprotan, siapkan ${jumlahTangki} tangki ukuran 16 liter.`
        : `Untuk luas sawah ${rante} rante, atau sekitar ${hektar} hektar. Kebutuhan pupuk tunggal: Urea ${ureaTotal} kilogram, SP 36 ${sp36Total} kilogram, dan KCL ${kclTotal} kilogram. Untuk penyemprotan, siapkan ${jumlahTangki} tangki ukuran 16 liter.`;

    Speech.stop();
    setIsSpeaking(true);
    Speech.speak(kalimat, {
      language: 'id-ID',
      rate: 0.78,
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconBadge}>
                <Ionicons name="calculator" size={20} color="#FBBF24" />
              </View>
              <View>
                <Text style={styles.title}>Kalkulator Pupuk (Rante)</Text>
                <Text style={styles.subtitle}>1 Hektar = 25 Rante (1 Rante = 400 m²)</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color="#475569" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
            <Text style={styles.label}>Masukkan Luas Sawah (Satuan Rante)</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                keyboardType="decimal-pad"
                value={ranteInput}
                onChangeText={setRanteInput}
                placeholder="Contoh: 5"
              />
              <View style={styles.unitTag}>
                <Text style={styles.unitText}>Rante</Text>
              </View>
            </View>

            <View style={styles.presetRow}>
              {PRESET_RANTE.map((val) => (
                <TouchableOpacity
                  key={val}
                  style={[styles.presetChip, ranteInput === val && styles.presetChipActive]}
                  onPress={() => setRanteInput(val)}
                >
                  <Text style={[styles.presetText, ranteInput === val && styles.presetTextActive]}>
                    {val === '25' ? '25 Rante (1 Ha)' : `${val} Rante`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.convBanner}>
              <Ionicons name="resize-outline" size={16} color="#166534" />
              <Text style={styles.convText}>
                Setara <Text style={{ fontWeight: '800' }}>{hektar} Hektar</Text> ({meterPersegi.toLocaleString('id-ID')} m²)
              </Text>
            </View>

            <Text style={styles.label}>Pilih Jenis Paket Pupuk</Text>
            <View style={styles.tabRow}>
              <TouchableOpacity
                style={[styles.tabBtn, skema === 'npk' && styles.tabBtnActive]}
                onPress={() => setSkema('npk')}
              >
                <Text style={[styles.tabText, skema === 'npk' && styles.tabTextActive]}>
                  Urea + NPK Phonska
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabBtn, skema === 'tunggal' && styles.tabBtnActive]}
                onPress={() => setSkema('tunggal')}
              >
                <Text style={[styles.tabText, skema === 'tunggal' && styles.tabTextActive]}>
                  Pupuk Tunggal Lengkap
                </Text>
              </TouchableOpacity>
            </View>

            {/* Kartu Hasil Pupuk */}
            <View style={styles.resultBox}>
              <Text style={styles.boxHeading}>Total Kebutuhan Pupuk</Text>
              <View style={styles.statGrid}>
                <View style={styles.statCard}>
                  <Text style={styles.statVal}>{ureaTotal} kg</Text>
                  <Text style={styles.statName}>Pupuk Urea</Text>
                  <Text style={styles.statSub}>8 kg / rante</Text>
                </View>

                {skema === 'npk' ? (
                  <View style={styles.statCard}>
                    <Text style={styles.statVal}>{npkTotal} kg</Text>
                    <Text style={styles.statName}>NPK Phonska</Text>
                    <Text style={styles.statSub}>10 kg / rante</Text>
                  </View>
                ) : (
                  <>
                    <View style={styles.statCard}>
                      <Text style={styles.statVal}>{sp36Total} kg</Text>
                      <Text style={styles.statName}>Pupuk SP-36</Text>
                      <Text style={styles.statSub}>4 kg / rante</Text>
                    </View>
                    <View style={styles.statCard}>
                      <Text style={styles.statVal}>{kclTotal} kg</Text>
                      <Text style={styles.statName}>Pupuk KCl</Text>
                      <Text style={styles.statSub}>4 kg / rante</Text>
                    </View>
                  </>
                )}
              </View>

              <Text style={[styles.boxHeading, { marginTop: 14 }]}>Jadwal Tabur Urea (3 Tahap)</Text>
              <Text style={styles.scheduleLine}>• Pupuk Dasar (0–7 HST): {ureaDasar} kg Urea</Text>
              <Text style={styles.scheduleLine}>• Susulan I (21 HST): {ureaSusulan1} kg Urea</Text>
              <Text style={styles.scheduleLine}>• Susulan II (35–40 HST): {ureaSusulan2} kg Urea</Text>
            </View>

            {/* Kartu Kebutuhan Tangki Semprot */}
            <View style={styles.sprayBox}>
              <View style={styles.sprayHeader}>
                <Ionicons name="water" size={18} color="#1D4ED8" />
                <Text style={styles.sprayTitle}>Kebutuhan Tangki Semprot (16 Liter)</Text>
              </View>
              <Text style={styles.sprayMain}>
                {jumlahTangki} Tangki <Text style={styles.spraySub}>({totalLiterAir} liter larutan air)</Text>
              </Text>
              <Text style={styles.sprayNote}>
                Panduan takaran obat: jika label botol tertulis 2 ml per liter air, tuangkan 32 ml (sekitar 2 tutup botol) ke dalam setiap tangki 16 liter.
              </Text>
            </View>

            <TouchableOpacity style={styles.speakBtn} onPress={handleSpeakResult}>
              <Ionicons name={isSpeaking ? 'stop-circle' : 'volume-high'} size={19} color="#FFFFFF" />
              <Text style={styles.speakBtnText}>
                {isSpeaking ? 'Hentikan Suara' : 'Bacakan Hasil Hitungan (Suara)'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#14532D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  subtitle: { fontSize: 11.5, color: '#64748B' },
  closeBtn: { padding: 6, borderRadius: 20, backgroundColor: '#F1F5F9' },
  label: { fontSize: 13, fontWeight: '700', color: '#334155', marginTop: 14, marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#1B5E20',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    height: 48,
    overflow: 'hidden',
  },
  input: { flex: 1, paddingHorizontal: 14, fontSize: 17, fontWeight: '800', color: '#0F172A' },
  unitTag: {
    backgroundColor: '#DCFCE7',
    height: '100%',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  unitText: { fontSize: 13.5, fontWeight: '800', color: '#14532D' },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  presetChipActive: { backgroundColor: '#1B5E20', borderColor: '#1B5E20' },
  presetText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  presetTextActive: { color: '#FFFFFF', fontWeight: '700' },
  convBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: 9,
    borderRadius: 10,
    marginTop: 10,
  },
  convText: { fontSize: 12.5, color: '#166534' },
  tabRow: { flexDirection: 'row', gap: 8 },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  tabBtnActive: { backgroundColor: '#14532D', borderColor: '#14532D' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  tabTextActive: { color: '#FFFFFF' },
  resultBox: {
    marginTop: 14,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  boxHeading: { fontSize: 13, fontWeight: '800', color: '#0F172A', marginBottom: 8 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statCard: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    padding: 10,
    borderWidth: 1,
    borderColor: '#DCFCE7',
    alignItems: 'center',
  },
  statVal: { fontSize: 17, fontWeight: '800', color: '#1B5E20' },
  statName: { fontSize: 12, fontWeight: '700', color: '#1E293B', marginTop: 2 },
  statSub: { fontSize: 10.5, color: '#64748B', marginTop: 1 },
  scheduleLine: { fontSize: 12.5, color: '#334155', lineHeight: 20 },
  sprayBox: {
    marginTop: 12,
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  sprayHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sprayTitle: { fontSize: 13, fontWeight: '800', color: '#1E40AF' },
  sprayMain: { fontSize: 18, fontWeight: '800', color: '#1D4ED8', marginTop: 4 },
  spraySub: { fontSize: 13, fontWeight: '600', color: '#3B82F6' },
  sprayNote: { fontSize: 11.5, color: '#1E3A8A', marginTop: 5, lineHeight: 17 },
  speakBtn: {
    marginTop: 14,
    backgroundColor: '#D97706',
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  speakBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});