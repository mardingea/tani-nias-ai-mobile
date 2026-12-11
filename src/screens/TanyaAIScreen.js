import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { COLORS } from '../utils/theme';
import { apiRequest } from '../services/api';

export default function TanyaAIScreen() {
  const [bahasa, setBahasa] = useState('id');
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    apiRequest('/api/chat/riwayat')
      .then((res) => setMessages(res.data || []))
      .catch(() => {});
  }, []);

  const sendMessage = async (customText) => {
    const textToSend = (customText || inputText).trim();
    if (!textToSend || sending) return;

    setInputText('');
    setSending(true);

    try {
      const res = await apiRequest('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ pesan_user: textToSend, bahasa }),
      });
      setMessages((prev) => [...prev, res.data]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id_chat: Date.now(),
          pesan_user: textToSend,
          balasan_ai: `Gagal terhubung ke asisten AI: ${error.message}`,
          bahasa,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const speakReply = (text) => {
    Speech.stop();
    Speech.speak(text, { language: 'id-ID', rate: 0.95 });
  };

  const quickPrompts =
    bahasa === 'nias'
      ? [
          "Hadia dalu-dalu na a'usö mbulu wakhe?",
          'Hauga kali mufabu\'u pupu ba nowi?',
        ]
      : [
          'Cara mengatasi penyakit blast pada padi?',
          'Jadwal pemupukan padi umur 14-35 hari?',
        ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      {/* Header & Pemilih Bahasa */}
      <View style={styles.header}>
        <Text style={styles.title}>Konsultasi Tani AI</Text>
        <View style={styles.langSwitch}>
          <TouchableOpacity
            style={[styles.langBtn, bahasa === 'id' && styles.langBtnActive]}
            onPress={() => setBahasa('id')}
          >
            <Text style={[styles.langText, bahasa === 'id' && styles.langTextActive]}>Indonesia</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.langBtn, bahasa === 'nias' && styles.langBtnActive]}
            onPress={() => setBahasa('nias')}
          >
            <Text style={[styles.langText, bahasa === 'nias' && styles.langTextActive]}>Li Niha</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Daftar Percakapan */}
      <ScrollView
        ref={scrollRef}
        style={styles.chatArea}
        contentContainerStyle={{ paddingBottom: 16 }}
      >
        <View style={styles.welcomeBubble}>
          <Text style={styles.welcomeText}>
            {bahasa === 'nias'
              ? "Ya'ahowu! Sofu khögu sanandrösa ba wökhö wakhe, pupu, ma lala wozago nowi."
              : 'Halo! Tanyakan apa saja seputar penyakit padi, dosis pupuk, dan perawatan sawah.'}
          </Text>
        </View>

        {messages.map((m) => (
          <View key={m.id_chat} style={styles.pairBox}>
            <View style={styles.userBubble}>
              <Text style={styles.userText}>{m.pesan_user}</Text>
            </View>
            <View style={styles.aiBubble}>
              <Text style={styles.aiTag}>
                TANI NIAS AI ({m.bahasa === 'nias' ? 'Li Niha' : 'Indonesia'})
              </Text>
              <Text style={styles.aiText}>{m.balasan_ai}</Text>
              <TouchableOpacity style={styles.listenRow} onPress={() => speakReply(m.balasan_ai)}>
                <Ionicons name="volume-high-outline" size={16} color={COLORS.primary} />
                <Text style={styles.listenText}>Dengarkan</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {sending && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.loadingText}>Asisten sedang menyiapkan jawaban...</Text>
          </View>
        )}
      </ScrollView>

      {/* Saran Pertanyaan Cepat */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.promptBar}>
        {quickPrompts.map((q) => (
          <TouchableOpacity key={q} style={styles.promptChip} onPress={() => sendMessage(q)}>
            <Text style={styles.promptText}>{q}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Kotak Input Pesan */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder={bahasa === 'nias' ? 'Sura wanofu ba Li Niha...' : 'Tulis pertanyaan pertanian...'}
          value={inputText}
          onChangeText={setInputText}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={() => sendMessage()}>
          <Ionicons name="send" size={18} color="#FFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  langSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  langBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  langBtnActive: { backgroundColor: COLORS.primary },
  langText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  langTextActive: { color: '#FFF' },
  chatArea: { flex: 1, padding: 16 },
  welcomeBubble: {
    backgroundColor: COLORS.primarySoft,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  welcomeText: { fontSize: 13, color: COLORS.primary, lineHeight: 19 },
  pairBox: { marginBottom: 14 },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
    padding: 12,
    borderRadius: 14,
    borderBottomRightRadius: 4,
    maxWidth: '82%',
    marginBottom: 6,
  },
  userText: { color: '#FFF', fontSize: 14 },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: 14,
    borderTopLeftRadius: 4,
    maxWidth: '90%',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  aiTag: { fontSize: 10, fontWeight: '800', color: COLORS.primaryLight, marginBottom: 4 },
  aiText: { fontSize: 14, color: COLORS.text, lineHeight: 20 },
  listenRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  listenText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  loadingText: { fontSize: 12, color: COLORS.textMuted },
  promptBar: { maxHeight: 42, paddingHorizontal: 12, marginBottom: 6 },
  promptChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    marginRight: 8,
  },
  promptText: { fontSize: 12, color: COLORS.text },
  inputRow: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});