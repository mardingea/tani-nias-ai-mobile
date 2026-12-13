import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { apiRequest } from '../services/api';

function cleanDisplayText(raw) {
  return (raw || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/^\s*[\*\-]\s+/gm, '• ')
    .replace(/[*#`~_]/g, '')
    .trim();
}

function cleanSpeechText(raw, lang = 'id') {
  let text = cleanDisplayText(raw)
    .replace(/•/g, '')
    .replace(/\n+/g, '. ... ')
    .replace(/\.\s+/g, '. ... ')
    .trim();

  if (lang === 'nias') {
    text = text
      .replace(/ö/g, 'eu')
      .replace(/Ö/g, 'Eu')
      .replace(/ŵ/g, 'w')
      .replace(/Ŵ/g, 'W')
      .replace(/([a-zA-Z])'([a-zA-Z])/g, '$1 $2')
      .replace(/'/g, '');
  }
  return text;
}

export default function TanyaAIScreen({ user }) {
  const [bahasa, setBahasa] = useState('id');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [speechRate, setSpeechRate] = useState(0.78); // 0.78 = Pelan & Jelas, 0.95 = Normal
  const flatListRef = useRef(null);

  const getInitialMessage = (lang) => ({
    id: 'welcome',
    sender: 'ai',
    text:
      lang === 'nias'
        ? "Ya'ahowu! Sofu hadia manö sanandrösa ba wökhö wakhe, pupuk, ba fanaro nowi."
        : 'Halo! Tanyakan apa saja seputar penyakit padi, dosis pupuk, dan perawatan sawah.',
  });

  const [messages, setMessages] = useState([getInitialMessage('id')]);

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const handleToggleBahasa = (lang) => {
    Speech.stop();
    setSpeakingId(null);
    setIsPaused(false);
    setBahasa(lang);
    if (messages.length === 1 && messages[0].id === 'welcome') {
      setMessages([getInitialMessage(lang)]);
    }
  };

  const handleToggleSpeed = () => {
    const nextRate = speechRate < 0.85 ? 0.95 : 0.78;
    setSpeechRate(nextRate);
    if (speakingId) {
      Speech.stop();
      setSpeakingId(null);
      setIsPaused(false);
    }
  };

  const handleClearChat = () => {
    Alert.alert(
      'Bersihkan Percakapan',
      'Hapus semua riwayat tanya jawab di layar ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Bersihkan',
          style: 'destructive',
          onPress: () => {
            Speech.stop();
            setSpeakingId(null);
            setIsPaused(false);
            setMessages([getInitialMessage(bahasa)]);
            apiRequest('/api/chat/riwayat', { method: 'DELETE' }).catch(() => {});
          },
        },
      ]
    );
  };

  const handlePlaySpeech = (msgId, rawText) => {
    const clean = cleanSpeechText(rawText, bahasa);
    if (!clean) return;

    if (speakingId === msgId) {
      if (isPaused) {
        Speech.resume();
        setIsPaused(false);
      } else {
        Speech.pause();
        setIsPaused(true);
      }
      return;
    }

    Speech.stop();
    setSpeakingId(msgId);
    setIsPaused(false);
    Speech.speak(clean, {
      language: 'id-ID',
      rate: speechRate,
      pitch: 1.0,
      onDone: () => {
        setSpeakingId(null);
        setIsPaused(false);
      },
      onStopped: () => {
        setSpeakingId(null);
        setIsPaused(false);
      },
      onError: () => {
        setSpeakingId(null);
        setIsPaused(false);
      },
    });
  };

  const handleStopSpeech = () => {
    Speech.stop();
    setSpeakingId(null);
    setIsPaused(false);
  };

  const sendQuestion = async (customText) => {
    const question = (customText || input).trim();
    if (!question || loading) return;

    const userMsg = { id: Date.now().toString(), sender: 'user', text: question };
    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput('');
    setLoading(true);

    try {
      const data = await apiRequest('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          pesan_user: question,
          pesan: question,
          bahasa,
          kecamatan: user?.kecamatan || 'Kepulauan Nias',
        }),
      });
      const rawReply =
        data?.data?.balasan_ai ||
        data?.balasan_ai ||
        data?.jawaban ||
        data?.reply ||
        'Maaf, belum ada jawaban.';
      setMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), sender: 'ai', text: cleanDisplayText(rawReply) },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: `Maaf, gagal terhubung ke asisten AI: ${err.message}`,
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 150);
    }
  };

  const quickChips =
    bahasa === 'nias'
      ? ['Daludalu wökhö blast', "Hawa'oya pupuk Urea"]
      : ['Obat penyakit blast', 'Jadwal pemupukan padi'];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>Konsultasi AI</Text>
        <View style={styles.topActions}>
          <View style={styles.langSwitch}>
            <TouchableOpacity
              style={[styles.langBtn, bahasa === 'id' && styles.langBtnActive]}
              onPress={() => handleToggleBahasa('id')}
            >
              <Text style={[styles.langText, bahasa === 'id' && styles.langTextActive]}>Indonesia</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.langBtn, bahasa === 'nias' && styles.langBtnActive]}
              onPress={() => handleToggleBahasa('nias')}
            >
              <Text style={[styles.langText, bahasa === 'nias' && styles.langTextActive]}>Li Niha</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.clearBtn} onPress={handleClearChat}>
            <Ionicons name="trash-outline" size={18} color="#DC2626" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.chatList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => {
          const isUser = item.sender === 'user';
          const isCurrentSpeaking = speakingId === item.id;
          return (
            <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
              {!isUser && (
                <Text style={styles.senderTag}>
                  TANI NIAS AI ({bahasa === 'nias' ? 'Li Niha' : 'Indonesia'})
                </Text>
              )}
              <Text style={[styles.msgText, isUser && styles.userMsgText]}>
                {cleanDisplayText(item.text)}
              </Text>

              {!isUser && (
                <View style={styles.audioControls}>
                  <TouchableOpacity
                    style={[styles.audioBtn, isCurrentSpeaking && styles.audioBtnActive]}
                    onPress={() => handlePlaySpeech(item.id, item.text)}
                  >
                    <Ionicons
                      name={isCurrentSpeaking ? (isPaused ? 'play' : 'pause') : 'volume-high-outline'}
                      size={16}
                      color={isCurrentSpeaking ? '#FFFFFF' : '#1B5E20'}
                    />
                    <Text style={[styles.audioBtnText, isCurrentSpeaking && styles.audioBtnTextActive]}>
                      {isCurrentSpeaking ? (isPaused ? 'Lanjut' : 'Jeda') : 'Dengarkan'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.speedBtn} onPress={handleToggleSpeed}>
                    <Ionicons name="speedometer-outline" size={14} color="#1E40AF" />
                    <Text style={styles.speedBtnText}>
                      {speechRate < 0.85 ? 'Pelan' : 'Normal'}
                    </Text>
                  </TouchableOpacity>

                  {isCurrentSpeaking && (
                    <TouchableOpacity style={styles.stopAudioBtn} onPress={handleStopSpeech}>
                      <Ionicons name="stop" size={15} color="#DC2626" />
                      <Text style={styles.stopAudioText}>Stop</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          );
        }}
      />

      {loading && (
        <View style={styles.typingRow}>
          <ActivityIndicator size="small" color="#1B5E20" />
          <Text style={styles.typingText}>Asisten sedang menyiapkan jawaban...</Text>
        </View>
      )}

      <View style={styles.chipsRow}>
        {quickChips.map((q, idx) => (
          <TouchableOpacity key={idx} style={styles.chip} onPress={() => sendQuestion(q)}>
            <Text style={styles.chipText} numberOfLines={1}>{q}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder={bahasa === 'nias' ? 'Sura wanofu ba Li Niha...' : 'Tulis pertanyaan pertanian...'}
          placeholderTextColor="#94A3B8"
          value={input}
          onChangeText={setInput}
          multiline
        />
        <TouchableOpacity style={styles.sendBtn} onPress={() => sendQuestion()} disabled={loading}>
          <Ionicons name="send" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  topTitle: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  langSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 2,
  },
  langBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  langBtnActive: { backgroundColor: '#1B5E20' },
  langText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  langTextActive: { color: '#FFFFFF' },
  clearBtn: {
    padding: 7,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  chatList: { padding: 14, paddingBottom: 20 },
  bubble: {
    maxWidth: '90%',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#1B5E20',
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  senderTag: { fontSize: 11, fontWeight: '700', color: '#1B5E20', marginBottom: 4 },
  msgText: { fontSize: 14, color: '#1E293B', lineHeight: 21 },
  userMsgText: { color: '#FFFFFF' },
  audioControls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 10 },
  audioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A5D6A7',
  },
  audioBtnActive: { backgroundColor: '#1B5E20', borderColor: '#1B5E20' },
  audioBtnText: { fontSize: 12, fontWeight: '700', color: '#1B5E20' },
  audioBtnTextActive: { color: '#FFFFFF' },
  speedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  speedBtnText: { fontSize: 11.5, fontWeight: '700', color: '#1E40AF' },
  stopAudioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  stopAudioText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 6 },
  typingText: { fontSize: 12, color: '#64748B' },
  chipsRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 6 },
  chip: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 7,
    alignItems: 'center',
  },
  chipText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 14,
    maxHeight: 90,
    color: '#0F172A',
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1B5E20',
    justifyContent: 'center',
    alignItems: 'center',
  },
});