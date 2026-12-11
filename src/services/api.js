import AsyncStorage from '@react-native-async-storage/async-storage';

// Default IP lokal laptop di jaringan Wi-Fi (bisa diubah langsung dari layar Login/Profil)
const DEFAULT_SERVER_URL = 'http://192.168.1.10:5000';
const OFFLINE_QUEUE_KEY = 'tani_nias_offline_scans';

export async function getServerUrl() {
  const saved = await AsyncStorage.getItem('server_url');
  return saved || DEFAULT_SERVER_URL;
}

export async function setServerUrl(url) {
  const cleanUrl = url.trim().replace(/\/+$/, '');
  await AsyncStorage.setItem('server_url', cleanUrl);
  return cleanUrl;
}

export async function apiRequest(endpoint, options = {}) {
  const baseUrl = await getServerUrl();
  const token = await AsyncStorage.getItem('user_token');

  const headers = {
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Terjadi kesalahan pada server.');
  }
  return data;
}

export async function uploadLeafScan(imageUri, lokasiLahan) {
  const formData = new FormData();
  const filename = imageUri.split('/').pop() || `daun-${Date.now()}.jpg`;
  const match = /\.(\w+)$/.exec(filename);
  const mimeType = match ? `image/${match[1].toLowerCase() === 'jpg' ? 'jpeg' : match[1].toLowerCase()}` : 'image/jpeg';

  formData.append('foto_daun', {
    uri: imageUri,
    name: filename,
    type: mimeType,
  });
  formData.append('lokasi_lahan', lokasiLahan || 'Kepulauan Nias');

  return apiRequest('/api/deteksi/scan', {
    method: 'POST',
    body: formData,
  });
}

// --- MEKANISME ANTREAN OFFLINE (SAAT SINYAL SAWAH HILANG) ---
export async function saveOfflineScan(imageUri, lokasiLahan) {
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
  const queue = raw ? JSON.parse(raw) : [];
  const item = {
    id: Date.now().toString(),
    imageUri,
    lokasiLahan,
    savedAt: new Date().toISOString(),
  };
  queue.push(item);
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
    try {
      await uploadLeafScan(item.imageUri, item.lokasiLahan);
      syncedCount++;
    } catch (err) {
      remaining.push(item);
    }
  }

  await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  return { synced: syncedCount, remaining: remaining.length };
}