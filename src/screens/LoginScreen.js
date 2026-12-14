import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BrandEmblem } from '../components/BrandHeader';
import { apiRequest, getServerUrl, setServerUrl } from '../services/api';

export default function LoginScreen({ navigation, onLogin, onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Pengaturan server tersembunyi (ketuk logo 5 kali untuk akses admin/developer)
  const [logoTaps, setLogoTaps] = useState(0);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverIp, setServerIp] = useState('');

  // Modal Lupa Password berbasis OTP 6 Digit
  const [forgotVisible, setForgotVisible] = useState(false);
  const [resetStep, setResetStep] = useState(1); // 1 = Minta OTP, 2 = Verifikasi OTP & Sandi Baru
  const [resetUsername, setResetUsername] = useState('');
  const [resetNoHp, setResetNoHp] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [showResetPass, setShowResetPass] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [otpInfoMsg, setOtpInfoMsg] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    getServerUrl().then(setServerIp);
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleLogoTap = () => {
    const next = logoTaps + 1;
    setLogoTaps(next);
    if (next >= 5) {
      setShowServerConfig(!showServerConfig);
      setLogoTaps(0);
    }
  };

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Perhatian', 'Silakan isi username dan kata sandi Anda.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim(),
        }),
      });

      const userObj = data.user || data.data?.user || data.data;
      const tokenStr = data.token || data.data?.token;
      const loginCallback = onLogin || onLoginSuccess;
      if (loginCallback) {
        await loginCallback(tokenStr, userObj);
      }
    } catch (err) {
      Alert.alert('Gagal Masuk', err.message || 'Periksa kembali username dan kata sandi Anda.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async () => {
    if (!resetUsername.trim() || !resetNoHp.trim()) {
      Alert.alert('Data Belum Lengkap', 'Masukkan username dan nomor HP/WhatsApp terdaftar Anda.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await apiRequest('/api/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({
          username: resetUsername.trim(),
          no_hp: resetNoHp.trim(),
        }),
      });
      setOtpInfoMsg(
        res.message ||
          'Kode OTP 6 digit telah dibuat (berlaku 10 menit). Hubungi Penyuluh Kecamatan/Admin untuk menerima kode ke WhatsApp Anda.'
      );
      setResetStep(2);
      setResendCooldown(30);
    } catch (err) {
      Alert.alert('Permintaan OTP Gagal', err.message);
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetOtp.trim() || !resetNewPass.trim()) {
      Alert.alert('Data Belum Lengkap', 'Masukkan kode OTP 6 digit dan kata sandi baru Anda.');
      return;
    }
    if (!/^\d{6}$/.test(resetOtp.trim())) {
      Alert.alert('Format OTP Salah', 'Kode OTP harus terdiri dari 6 digit angka.');
      return;
    }
    if (resetNewPass.trim().length < 6) {
      Alert.alert('Kata Sandi Pendek', 'Kata sandi baru minimal 6 karakter.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          username: resetUsername.trim(),
          no_hp: resetNoHp.trim(),
          otp_code: resetOtp.trim(),
          password_baru: resetNewPass.trim(),
        }),
      });
      Alert.alert('Berhasil', res.message || 'Kata sandi berhasil diperbarui.');
      setUsername(resetUsername.trim());
      setPassword('');
      setResetUsername('');
      setResetNoHp('');
      setResetOtp('');
      setResetNewPass('');
      setOtpInfoMsg('');
      setResetStep(1);
      setForgotVisible(false);
    } catch (err) {
      Alert.alert('Verifikasi Gagal', err.message);
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Header Logo Seragam */}
        <View style={styles.brandSection}>
          <TouchableOpacity activeOpacity={0.85} onPress={handleLogoTap}>
            <BrandEmblem size={76} iconSize={40} borderRadius={22} />
          </TouchableOpacity>
          <Text style={styles.appTitle}>TANI NIAS AI</Text>
          <Text style={styles.appSubtitle}>Asisten Cerdas Deteksi Penyakit Padi Kepulauan Nias</Text>
        </View>

        {/* Kartu Form Masuk */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Masuk ke Akun</Text>
          <Text style={styles.cardDesc}>Gunakan akun petani atau penyuluh Anda untuk melanjutkan</Text>

          <Text style={styles.label}>Username</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="person-outline" size={19} color="#64748B" style={styles.leftIcon} />
            <TextInput
              style={styles.input}
              placeholder="Masukkan username Anda"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              autoCorrect={false}
              value={username}
              onChangeText={setUsername}
            />
          </View>

          <Text style={styles.label}>Kata Sandi</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="lock-closed-outline" size={19} color="#64748B" style={styles.leftIcon} />
            <TextInput
              style={styles.input}
              placeholder="Masukkan kata sandi"
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(!showPassword)}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.forgotLink}
            onPress={() => {
              setResetUsername(username);
              setResetStep(1);
              setResetOtp('');
              setOtpInfoMsg('');
              setForgotVisible(true);
            }}
          >
            <Text style={styles.forgotText}>Lupa Kata Sandi?</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.loginBtn} onPress={handleLogin} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="log-in-outline" size={20} color="#FFFFFF" />
                <Text style={styles.loginBtnText}>Masuk</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.registerRow}>
            <Text style={styles.registerPrompt}>Belum punya akun? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.registerLink}>Daftar Sekarang</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Pengaturan Server Tersembunyi (Ketuk Logo 5x) */}
        {showServerConfig && (
          <View style={styles.serverCard}>
            <Text style={styles.serverTitle}>Pengaturan Alamat Server (Developer)</Text>
            <TextInput
              style={styles.serverInput}
              value={serverIp}
              onChangeText={setServerIp}
              placeholder="https://..."
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={styles.serverSaveBtn}
              onPress={async () => {
                const saved = await setServerUrl(serverIp);
                setServerIp(saved);
                Alert.alert('Tersimpan', `Alamat server diatur ke:\n${saved}`);
              }}
            >
              <Text style={styles.serverSaveText}>Simpan Alamat Server</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Modal Lupa Kata Sandi dengan OTP 6 Digit */}
      <Modal
        visible={forgotVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setForgotVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.stepHeader}>
              <Text style={styles.modalTitle}>Atur Ulang Kata Sandi</Text>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>Langkah {resetStep}/2</Text>
              </View>
            </View>

            {resetStep === 1 ? (
              <>
                <Text style={styles.modalSub}>
                  Masukkan username dan nomor HP/WhatsApp terdaftar untuk meminta kode OTP 6 digit.
                </Text>

                <Text style={styles.label}>Username</Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    style={[styles.input, { paddingLeft: 12 }]}
                    placeholder="Masukkan username Anda"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    value={resetUsername}
                    onChangeText={setResetUsername}
                  />
                </View>

                <Text style={styles.label}>Nomor HP / WhatsApp Terdaftar</Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    style={[styles.input, { paddingLeft: 12 }]}
                    placeholder="Contoh: 0812xxxxxxxx"
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                    value={resetNoHp}
                    onChangeText={setResetNoHp}
                  />
                </View>

                <TouchableOpacity
                  style={styles.alreadyOtpLink}
                  onPress={() => {
                    if (!resetUsername.trim() || !resetNoHp.trim()) {
                      Alert.alert('Isi Data Dulu', 'Isi username dan nomor HP terdaftar terlebih dahulu.');
                      return;
                    }
                    setResetStep(2);
                  }}
                >
                  <Text style={styles.alreadyOtpText}>Sudah punya kode OTP? Masukkan kode</Text>
                </TouchableOpacity>

                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setForgotVisible(false)}>
                    <Text style={styles.cancelText}>Batal</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.confirmBtn}
                    onPress={handleRequestOtp}
                    disabled={resetLoading}
                  >
                    <Text style={styles.confirmText}>
                      {resetLoading ? 'Memproses...' : 'Kirim Kode OTP'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <View style={styles.otpBanner}>
                  <Ionicons name="logo-whatsapp" size={18} color="#15803D" />
                  <Text style={styles.otpBannerText}>
                    {otpInfoMsg ||
                      'Masukkan kode OTP 6 digit yang dikirimkan ke WhatsApp Anda atau melalui Penyuluh Kecamatan.'}
                  </Text>
                </View>

                <Text style={styles.label}>Kode OTP (6 Digit Angka)</Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    style={[styles.input, styles.otpInput]}
                    placeholder="• • • • • •"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    maxLength={6}
                    value={resetOtp}
                    onChangeText={setResetOtp}
                  />
                </View>

                <Text style={styles.label}>Kata Sandi Baru</Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    style={[styles.input, { paddingLeft: 12 }]}
                    placeholder="Minimal 6 karakter"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showResetPass}
                    value={resetNewPass}
                    onChangeText={setResetNewPass}
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowResetPass(!showResetPass)}
                  >
                    <Ionicons
                      name={showResetPass ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color="#64748B"
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.resendRow}>
                  <TouchableOpacity onPress={() => setResetStep(1)}>
                    <Text style={styles.backStepText}>Ubah Data Akun</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    disabled={resendCooldown > 0 || resetLoading}
                    onPress={handleRequestOtp}
                  >
                    <Text
                      style={[
                        styles.resendText,
                        resendCooldown > 0 && { color: '#94A3B8' },
                      ]}
                    >
                      {resendCooldown > 0
                        ? `Kirim Ulang (${resendCooldown}d)`
                        : 'Kirim Ulang OTP'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setForgotVisible(false)}>
                    <Text style={styles.cancelText}>Batal</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.confirmBtn}
                    onPress={handleResetPassword}
                    disabled={resetLoading}
                  >
                    <Text style={styles.confirmText}>
                      {resetLoading ? 'Menyimpan...' : 'Verifikasi & Simpan'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brandSection: { alignItems: 'center', marginBottom: 22 },
  appTitle: { fontSize: 23, fontWeight: '800', color: '#14532D', marginTop: 12, letterSpacing: 0.8 },
  appSubtitle: { fontSize: 12.5, color: '#475569', textAlign: 'center', marginTop: 4 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  cardDesc: { fontSize: 12.5, color: '#64748B', marginTop: 2, marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6, marginTop: 8 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 11,
    backgroundColor: '#F8FAFC',
    height: 46,
  },
  leftIcon: { marginLeft: 12, marginRight: 8 },
  input: { flex: 1, fontSize: 14, color: '#0F172A', height: '100%' },
  otpInput: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 8,
    color: '#14532D',
  },
  eyeBtn: { paddingHorizontal: 12, height: '100%', justifyContent: 'center' },
  forgotLink: { alignSelf: 'flex-end', marginTop: 10, marginBottom: 16 },
  forgotText: { fontSize: 13, fontWeight: '700', color: '#1B5E20' },
  loginBtn: {
    backgroundColor: '#1B5E20',
    borderRadius: 12,
    height: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  loginBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  registerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  registerPrompt: { fontSize: 13, color: '#64748B' },
  registerLink: { fontSize: 13, fontWeight: '800', color: '#1B5E20' },
  serverCard: {
    marginTop: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  serverTitle: { fontSize: 12.5, fontWeight: '700', color: '#334155', marginBottom: 8 },
  serverInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
    fontSize: 13,
    backgroundColor: '#F8FAFC',
  },
  serverSaveBtn: {
    backgroundColor: '#14532D',
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: 'center',
    marginTop: 8,
  },
  serverSaveText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalBox: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18 },
  stepHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  stepBadgeText: { fontSize: 11, fontWeight: '800', color: '#15803D' },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  modalSub: { fontSize: 12.5, color: '#64748B', marginTop: 4, marginBottom: 8, lineHeight: 18 },
  otpBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
    marginBottom: 4,
  },
  otpBannerText: { flex: 1, fontSize: 12, color: '#14532D', lineHeight: 17 },
  alreadyOtpLink: { marginTop: 10, alignSelf: 'flex-start' },
  alreadyOtpText: { fontSize: 12, fontWeight: '700', color: '#1B5E20' },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  backStepText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  resendText: { fontSize: 12, fontWeight: '700', color: '#1B5E20' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, backgroundColor: '#F1F5F9' },
  cancelText: { fontWeight: '600', color: '#475569' },
  confirmBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8, backgroundColor: '#1B5E20' },
  confirmText: { fontWeight: '700', color: '#FFFFFF' },
});