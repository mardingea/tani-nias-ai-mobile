import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_SERVER_URL = 'https://tani-nias-ai-backend.vercel.app';
const OFFLINE_QUEUE_KEY = 'tani_nias_offline_scans';

function normalizeUrl(rawUrl) {
  let clean = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!clean) return DEFAULT_SERVER_URL;
  if (!/^https?:\/\//i.test(clean)) {
    clean = `http://${clean}`;
  }
  return clean;
}

export async function getServerUrl() {
  const saved = await AsyncStorage.getItem('server_url');
  const isOldUrl = saved && (saved.includes('10.87.78.184') || saved.includes('pinggy') || saved.includes('localhost') || saved.includes('192.168.'));
  return normalizeUrl((!saved || isOldUrl) ? DEFAULT_SERVER_URL : saved);
}

export async function setServerUrl(url) {
  const cleanUrl = normalizeUrl(url);
  await AsyncStorage.setItem('server_url', cleanUrl);
  return cleanUrl;
}

export async function apiRequest(endpoint, options = {}) {
  const baseUrl = await getServerUrl();
  const token = await AsyncStorage.getItem('user_token');

  const headers = { ...(options.headers || {}) };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = await response.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`Respons tidak valid dari ${baseUrl}`);
    }

    if (!response.ok) {
      throw new Error(data.message || 'Terjadi kesalahan pada server.');
    }
    return data;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error(`Koneksi timeout ke ${baseUrl}. Pastikan server backend aktif.`);
    }
    throw err;
  }
}

export async function uploadLeafScan(imageUri, lokasiLahan, imageBase64 = null) {
  if (!imageBase64) {
    throw new Error('Data gambar Base64 tidak tersedia. Silakan pilih ulang foto dari kamera atau galeri.');
  }

  return apiRequest('/api/deteksi/scan', {
    method: 'POST',
    body: JSON.stringify({
      foto_base64: imageBase64,
      mime_type: 'image/jpeg',
      lokasi_lahan: lokasiLahan || 'Kepulauan Nias',
    }),
  });
}

export async function saveOfflineScan(imageUri, lokasiLahan, imageBase64 = null) {
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
  const queue = raw ? JSON.parse(raw) : [];
  queue.push({
    id: Date.now().toString(),
    imageUri,
    imageBase64,
    lokasiLahan,
    savedAt: new Date().toISOString(),
  });
  await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  return queue.length;
}

export async function getOfflineScans() {
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function syncOfflineScans() {
  const queue = await getOfflineScans();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  let syncedCount = 0;
  const remaining = [];
  for (const item of queue) {
    if (!item.imageBase64) {
      // Buang item antrean lama yang belum memakai format Base64
      continue;
    }
    try {
      await uploadLeafScan(item.imageUri, item.lokasiLahan, item.imageBase64);
      syncedCount++;
    } catch (err) {
      remaining.push(item);
    }
  }
  await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  return { synced: syncedCount, remaining: remaining.length };
}