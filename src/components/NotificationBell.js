import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';

const KATEGORI_META = {
  bahaya: {
    label: 'BAHAYA',
    icon: 'warning',
    color: '#DC2626',
    bg: '#FEF2F2',
    border: '#FECACA',
  },
  login: {
    label: 'LOGIN & AKUN',
    icon: 'shield-checkmark',
    color: '#1D4ED8',
    bg: '#EFF6FF',
    border: '#BFDBFE',
  },
  validasi: {
    label: 'VALIDASI PPL',
    icon: 'checkmark-done-circle',
    color: '#15803D',
    bg: '#F0FDF4',
    border: '#BBF7D0',
  },
  info: {
    label: 'INFO SISTEM',
    icon: 'information-circle',
    color: '#B45309',
    bg: '#FFFBEB',
    border: '#FDE68A',
  },
};

export default function NotificationBell({ user }) {
  const [visible, setVisible] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('semua');

  const fetchNotifications = useCallback(async (silent = true) => {
    if (!user) return;
    if (!silent) setLoading(true);
    try {
      const res = await apiRequest('/api/notifikasi');
      setItems(res.data || []);
      setUnreadCount(Number(res.unread_count || 0));
    } catch (err) {
      // Tetap aman saat offline
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications(true);
    const interval = setInterval(() => fetchNotifications(true), 25000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const openModal = () => {
    setVisible(true);
    fetchNotifications(false);
  };

  const handleMarkRead = async (item) => {
    if (Number(item.is_read) === 1) return;
    try {
      await apiRequest(`/api/notifikasi/${item.id_notifikasi}/read`, { method: 'PUT' });
      setItems((prev) =>
        prev.map((x) => (x.id_notifikasi === item.id_notifikasi ? { ...x, is_read: 1 } : x))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (e) {}
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/notifikasi/read-all', { method: 'PUT' });
      setItems((prev) => prev.map((x) => ({ ...x, is_read: 1 })));
      setUnreadCount(0);
    } catch (err) {
      Alert.alert('Gagal', err.message);
    }
  };

  const handleDeleteOne = async (id) => {
    try {
      await apiRequest(`/api/notifikasi/${id}`, { method: 'DELETE' });
      const target = items.find((x) => x.id_notifikasi === id);
      setItems((prev) => prev.filter((x) => x.id_notifikasi !== id));
      if (target && Number(target.is_read) === 0) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch (err) {
      Alert.alert('Gagal', err.message);
    }
  };

  const handleClearAll = () => {
    Alert.alert('Bersihkan Notifikasi', 'Hapus semua pesan masuk dan riwayat notifikasi Anda?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Bersihkan',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest('/api/notifikasi', { method: 'DELETE' });
            setItems([]);
            setUnreadCount(0);
          } catch (err) {
            Alert.alert('Gagal', err.message);
          }
        },
      },
    ]);
  };

  const extractOtpForward = (pesan) => {
    const waMatch = String(pesan || '').match(/WA:\s*([0-9+]+)/i);
    const otpMatch = String(pesan || '').match(/Kode OTP[^:]*:\s*(\d{6})/i);
    if (!waMatch || !otpMatch) return null;
    let waNum = waMatch[1].replace(/\D/g, '');
    if (waNum.startsWith('0')) waNum = '62' + waNum.slice(1);
    return { waNum, otp: otpMatch[1] };
  };

  const openWhatsAppOtp = (waNum, otp) => {
    const msg = `Ya'ahowu, kode OTP untuk mengatur ulang kata sandi akun TANI NIAS AI Anda adalah: *${otp}* (berlaku 10 menit). Jangan bagikan kode ini kepada siapa pun.`;
    Linking.openURL(`https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`).catch(() =>
      Alert.alert('Gagal', 'Aplikasi WhatsApp tidak ditemukan di perangkat ini.')
    );
  };
  const filteredItems =
    filter === 'semua' ? items : items.filter((item) => item.kategori === filter);

  const formatTime = (ts) => {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <>
      <TouchableOpacity style={styles.bellBtn} onPress={openModal} activeOpacity={0.75}>
        <Ionicons
          name={unreadCount > 0 ? 'notifications' : 'notifications-outline'}
          size={22}
          color={unreadCount > 0 ? '#FBBF24' : '#FFFFFF'}
        />
        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
          </View>
        )}
      </TouchableOpacity>

      <Modal visible={visible} animationType="slide" transparent onRequestClose={() => setVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>Notifikasi & Pesan Masuk</Text>
                <Text style={styles.subtitle}>
                  {unreadCount > 0
                    ? `${unreadCount} pemberitahuan belum dibaca`
                    : 'Semua pemberitahuan sudah dibaca'}
                </Text>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setVisible(false)}>
                <Ionicons name="close" size={22} color="#334155" />
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filterRow}
              contentContainerStyle={{ gap: 6 }}
            >
              {[
                { key: 'semua', label: 'Semua' },
                { key: 'bahaya', label: 'Bahaya' },
                { key: 'login', label: 'Login & Akun' },
                { key: 'validasi', label: 'Validasi PPL' },
              ].map((tab) => (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.chip, filter === tab.key && styles.chipActive]}
                  onPress={() => setFilter(tab.key)}
                >
                  <Text style={[styles.chipText, filter === tab.key && styles.chipTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {items.length > 0 && (
              <View style={styles.actionBar}>
                <TouchableOpacity style={styles.actionBtn} onPress={handleMarkAllRead}>
                  <Ionicons name="checkmark-done" size={15} color="#1B5E20" />
                  <Text style={styles.actionText}>Tandai Semua Dibaca</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={handleClearAll}>
                  <Ionicons name="trash-outline" size={15} color="#DC2626" />
                  <Text style={[styles.actionText, { color: '#DC2626' }]}>Bersihkan</Text>
                </TouchableOpacity>
              </View>
            )}

            {loading ? (
              <ActivityIndicator size="large" color="#1B5E20" style={{ marginVertical: 30 }} />
            ) : filteredItems.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="notifications-off-outline" size={40} color="#94A3B8" />
                <Text style={styles.emptyTitle}>Belum Ada Notifikasi</Text>
                <Text style={styles.emptySub}>
                  Peringatan bahaya wabah, info login, dan validasi penyuluh akan muncul di sini.
                </Text>
              </View>
            ) : (
              <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
                {filteredItems.map((item) => {
                  const meta = KATEGORI_META[item.kategori] || KATEGORI_META.info;
                  const isUnread = Number(item.is_read) === 0;
                  return (
                    <TouchableOpacity
                      key={item.id_notifikasi}
                      activeOpacity={0.85}
                      onPress={() => handleMarkRead(item)}
                      style={[
                        styles.card,
                        isUnread && { backgroundColor: meta.bg, borderColor: meta.border },
                      ]}
                    >
                      <View style={[styles.iconBox, { backgroundColor: meta.bg }]}>
                        <Ionicons name={meta.icon} size={20} color={meta.color} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.cardTop}>
                          <Text style={[styles.catBadge, { color: meta.color }]}>{meta.label}</Text>
                          <Text style={styles.timeText}>{formatTime(item.created_at)}</Text>
                        </View>
                        <Text style={styles.cardTitle}>{item.judul}</Text>
                        <Text style={styles.cardBody}>{item.pesan}</Text>
                        {(() => {
                          const waData = extractOtpForward(item.pesan);
                          if (!waData) return null;
                          return (
                            <TouchableOpacity
                              onPress={() => openWhatsAppOtp(waData.waNum, waData.otp)}
                              style={{
                                marginTop: 8,
                                alignSelf: 'flex-start',
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 6,
                                backgroundColor: '#15803D',
                                paddingHorizontal: 10,
                                paddingVertical: 6,
                                borderRadius: 8,
                              }}
                            >
                              <Ionicons name="logo-whatsapp" size={14} color="#FFFFFF" />
                              <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' }}>
                                Kirim OTP ({waData.otp}) ke WA Petani
                              </Text>
                            </TouchableOpacity>
                          );
                        })()}
                      </View>
                      <TouchableOpacity
                        style={styles.delOneBtn}
                        onPress={() => handleDeleteOne(item.id_notifikasi)}
                      >
                        <Ionicons name="close-circle-outline" size={18} color="#94A3B8" />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  );
                })}
                <View style={{ height: 20 }} />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#EF4444',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#1B5E20',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    maxHeight: '85%',
    minHeight: '55%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  subtitle: { fontSize: 12, color: '#64748B', marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterRow: { maxHeight: 36, marginBottom: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
  },
  chipActive: { backgroundColor: '#1B5E20' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#FFFFFF' },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 10,
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontSize: 12, fontWeight: '700', color: '#1B5E20' },
  list: { flexGrow: 0 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  catBadge: { fontSize: 10, fontWeight: '800' },
  timeText: { fontSize: 10.5, color: '#94A3B8' },
  cardTitle: { fontSize: 13.5, fontWeight: '700', color: '#0F172A', marginBottom: 2 },
  cardBody: { fontSize: 12, color: '#475569', lineHeight: 17 },
  delOneBtn: { padding: 2 },
  emptyBox: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#334155', marginTop: 10 },
  emptySub: { fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 4, lineHeight: 18 },
});