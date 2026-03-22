import {
  FlatList, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Polyline, Marker } from 'react-native-maps';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useRef, useState, useEffect, useCallback } from 'react';

import { RootStackParamList } from '../navigation/AppNavigator';
import { useVehicleStore } from '../store/useVehicleStore';
import { apiClient } from '../services/apiClient';

// Không cần API key — OSRM + Nominatim hoàn toàn miễn phí

interface Coord { lat: number; lng: number; }

interface NominatimResult {
  place_id: string;
  display_name: string;
  lat: string;
  lon: string;
}

interface PartTripHealth {
  partId: number;
  partName: string;
  category: string;
  currentHealthPct: number;
  healthAfterTrip: number;
  needsAttention: boolean;
  remainingKm: number;
}

interface TripResult {
  distanceKm: number;
  durationText: string;
  parts: PartTripHealth[];
  warningCount: number;
  polylineCoords: { latitude: number; longitude: number }[];
  destinationCoord: { latitude: number; longitude: number };
}

// ── Decode OSRM polyline (cùng format Google) ─────────────────
function decodePolyline(encoded: string): { latitude: number; longitude: number }[] {
  const poly: { latitude: number; longitude: number }[] = [];
  let index = 0, lat = 0, lng = 0;
  while (index < encoded.length) {
    let b, shift = 0, result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0; result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    poly.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return poly;
}

// ── Circle progress ───────────────────────────────────────────
function CircleProgress({ percent }: { percent: number }) {
  return (
    <View style={cp.wrap}>
      <View style={cp.track}>
        <View style={[cp.fill, { transform: [{ rotate: `${(percent / 100) * 360}deg` }] }]} />
      </View>
      <Text style={cp.pct}>{Math.round(percent)}%</Text>
    </View>
  );
}

const cp = StyleSheet.create({
  wrap:  { width: 100, height: 100, alignItems: 'center', justifyContent: 'center' },
  track: { width: 90, height: 90, borderRadius: 45, borderWidth: 6, borderColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
  fill:  { position: 'absolute', width: 90, height: 90, borderRadius: 45, borderWidth: 6, borderColor: '#00C853', borderTopColor: 'transparent', borderRightColor: 'transparent' },
  pct:   { fontSize: 18, fontWeight: '800', color: '#111827' },
});

// ── Part warning row ──────────────────────────────────────────
function PartWarningRow({ part }: { part: PartTripHealth }) {
  const color = part.healthAfterTrip < 10 ? '#DC2626'
              : part.healthAfterTrip < 25 ? '#F59E0B' : '#16A34A';
  return (
    <View style={pw.row}>
      <MaterialCommunityIcons
        name={part.needsAttention ? 'alert-circle' : 'check-circle'}
        size={20} color={color} />
      <View style={pw.text}>
        <Text style={pw.name}>{part.partName}</Text>
        <Text style={pw.sub}>
          Sau chuyến:{' '}
          <Text style={{ color, fontWeight: '700' }}>
            {Math.round(part.healthAfterTrip)}%
          </Text>
          {'  '}(hiện tại: {Math.round(part.currentHealthPct)}%)
        </Text>
      </View>
    </View>
  );
}

const pw = StyleSheet.create({
  row:  { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  text: { flex: 1 },
  name: { fontSize: 14, fontWeight: '600', color: '#111827' },
  sub:  { fontSize: 12, color: '#6B7280', marginTop: 2 },
});

// ── Nominatim search input + dropdown ────────────────────────
function PlaceInput({
  placeholder,
  value,
  dotColor,
  onSelect,
}: {
  placeholder: string;
  value: string;
  dotColor: string;
  onSelect: (label: string, coord: Coord) => void;
}) {
  const [text, setText]           = useState(value);
  const [results, setResults]     = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const debounceRef               = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback((q: string) => {
    if (q.length < 3) { setResults([]); return; }
    setSearching(true);
    const url =
      `https://nominatim.openstreetmap.org/search` +
      `?q=${encodeURIComponent(q)}` +
      `&format=json&countrycodes=vn&limit=5&addressdetails=0`;

    fetch(url, { headers: { 'User-Agent': 'AutoCareApp/1.0' } })
      .then((r) => r.json())
      .then((data: NominatimResult[]) => setResults(data))
      .catch(() => setResults([]))
      .finally(() => setSearching(false));
  }, []);

  const onChangeText = (t: string) => {
    setText(t);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(t), 400);
  };

  const onPick = (item: NominatimResult) => {
    const parts = item.display_name.split(', ');
    const label = parts.slice(0, 2).join(', ');
    setText(label);
    setResults([]);
    onSelect(item.display_name, { lat: parseFloat(item.lat), lng: parseFloat(item.lon) });
  };

  return (
    <View>
      <View style={pi.row}>
        <View style={[pi.dot, { backgroundColor: dotColor }]} />
        <TextInput
          style={pi.input}
          value={text}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
        />
        {searching && (
          <MaterialCommunityIcons name="loading" size={16} color="#9CA3AF" />
        )}
      </View>

      {results.length > 0 && (
        <View style={pi.dropdown}>
          <FlatList
            data={results}
            keyExtractor={(item) => item.place_id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const parts = item.display_name.split(', ');
              const main  = parts[0];
              const sub   = parts.slice(1, 3).join(', ');
              return (
                <Pressable
                  style={({ pressed }) => [pi.item, pressed && { backgroundColor: '#F9FAFB' }]}
                  onPress={() => onPick(item)}>
                  <MaterialCommunityIcons name="map-marker-outline" size={16} color="#9CA3AF" />
                  <View style={pi.itemText}>
                    <Text style={pi.itemMain} numberOfLines={1}>{main}</Text>
                    {sub ? <Text style={pi.itemSub} numberOfLines={1}>{sub}</Text> : null}
                  </View>
                </Pressable>
              );
            }}
          />
        </View>
      )}
    </View>
  );
}

const pi = StyleSheet.create({
  row:      { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 4 },
  dot:      { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  input:    { flex: 1, fontSize: 14, color: '#111827', height: 44 },
  dropdown: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', marginHorizontal: 8, marginBottom: 4, overflow: 'hidden', elevation: 4 },
  item:     { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
  itemText: { flex: 1 },
  itemMain: { fontSize: 13, fontWeight: '600', color: '#111827' },
  itemSub:  { fontSize: 11, color: '#9CA3AF', marginTop: 1 },
});

// ── Main Screen ───────────────────────────────────────────────
export default function TripPlannerScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const selected   = useVehicleStore((s) => s.selectedVehicle);

  const [originCoord, setOriginCoord] = useState<Coord | null>(null);
  const [destCoord,   setDestCoord]   = useState<Coord | null>(null);
  const [destLabel,   setDestLabel]   = useState('');

  const [phase,      setPhase]      = useState<'input' | 'loading' | 'result'>('input');
  const [loadingPct, setLoadingPct] = useState(0);
  const [result,     setResult]     = useState<TripResult | null>(null);
  const [error,      setError]      = useState('');

  const mapRef = useRef<MapView>(null);

  const handleAnalyze = async () => {
    if (!destCoord)    { setError('Vui lòng chọn điểm đến từ gợi ý'); return; }
    if (!selected?.id) { setError('Chưa chọn xe'); return; }

    setError('');
    setPhase('loading');
    setLoadingPct(0);

    const steps = (2000 + Math.random() * 1000) / 50;
    let current = 0;
    const timer = setInterval(() => {
      current++;
      setLoadingPct(Math.min((current / steps) * 100, 95));
      if (current >= steps) clearInterval(timer);
    }, 50);

    try {
      // Origin fallback: TP.HCM nếu chưa chọn
      const oLng = originCoord?.lng ?? 106.7009;
      const oLat = originCoord?.lat ?? 10.7769;

      // ── 1. OSRM — miễn phí, không cần key ───────────────────
      const osrmUrl =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${oLng},${oLat};${destCoord.lng},${destCoord.lat}` +
        `?overview=full&geometries=polyline`;

      const osrmRes  = await fetch(osrmUrl);
      const osrmData = await osrmRes.json();

      if (osrmData.code !== 'Ok' || !osrmData.routes?.length) {
        throw new Error('Không tìm được tuyến đường. Thử lại với địa điểm khác.');
      }

      const route        = osrmData.routes[0];
      const distanceKm   = route.distance / 1000;
      const totalMin     = Math.round(route.duration / 60);
      const durationText = totalMin >= 60
        ? `${Math.floor(totalMin / 60)} giờ ${totalMin % 60} phút`
        : `${totalMin} phút`;

      const polylineCoords = decodePolyline(route.geometry);

      // ── 2. Gọi BE analyze ────────────────────────────────────
      const beRes  = await apiClient.post('/api/v1/trips/analyze', {
        vehicleId:   selected.id,
        distanceKm,
        destination: destLabel,
      });
      const beData = beRes.data?.data ?? beRes.data;

      clearInterval(timer);
      setLoadingPct(100);

      setTimeout(() => {
        setResult({
          distanceKm,
          durationText,
          parts:            beData.parts ?? [],
          warningCount:     beData.warningCount ?? 0,
          polylineCoords,
          destinationCoord: { latitude: destCoord.lat, longitude: destCoord.lng },
        });
        setPhase('result');
      }, 400);

    } catch (err: any) {
      clearInterval(timer);
      setError(err.message ?? 'Có lỗi xảy ra');
      setPhase('input');
    }
  };

  useEffect(() => {
    if (phase === 'result' && result && mapRef.current) {
      setTimeout(() => {
        mapRef.current?.fitToCoordinates(result.polylineCoords, {
          edgePadding: { top: 60, right: 40, bottom: 40, left: 40 },
          animated: true,
        });
      }, 300);
    }
  }, [phase, result]);

  const resetForm = () => {
    setPhase('input');
    setResult(null);
    setDestCoord(null);
    setDestLabel('');
    setError('');
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>

      {/* ── Header ─────────────────────────────────────────── */}
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color="#1A1A1A" />
        </Pressable>
        <Text style={s.title}>Dự báo lộ trình</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* ── Input box ──────────────────────────────────────── */}
      <View style={s.inputBox}>
        <PlaceInput
          placeholder="Điểm xuất phát"
          value="Vị trí của tôi"
          dotColor="#00C853"
          onSelect={(_, coord) => setOriginCoord(coord)}
        />
        <View style={s.inputDivider} />
        <PlaceInput
          placeholder="Nhập điểm đến..."
          value={destLabel}
          dotColor="#EF4444"
          onSelect={(label, coord) => { setDestLabel(label); setDestCoord(coord); }}
        />
        {error ? <Text style={s.errorText}>{error}</Text> : null}
      </View>

      {/* ── Phase: INPUT ───────────────────────────────────── */}
      {phase === 'input' && (
        <Pressable
          style={[s.analyzeBtn, !destCoord && s.analyzeBtnDisabled]}
          onPress={handleAnalyze}>
          <Text style={s.analyzeBtnText}>Phân tích lộ trình</Text>
        </Pressable>
      )}

      {/* ── Phase: LOADING ─────────────────────────────────── */}
      {phase === 'loading' && (
        <View style={s.loadingWrap}>
          <View style={s.mapPlaceholder}>
            <MaterialCommunityIcons name="map" size={48} color="#D1D5DB" />
          </View>
          <View style={s.loadingBottom}>
            <CircleProgress percent={loadingPct} />
            <Text style={s.loadingLabel}>Đang ước tính lộ trình</Text>
          </View>
        </View>
      )}

      {/* ── Phase: RESULT ──────────────────────────────────── */}
      {phase === 'result' && result && (
        <ScrollView showsVerticalScrollIndicator={false}>

          <MapView
            ref={mapRef}
            style={s.map}
            initialRegion={{
              latitude:       result.destinationCoord.latitude,
              longitude:      result.destinationCoord.longitude,
              latitudeDelta:  2,
              longitudeDelta: 2,
            }}>
            {result.polylineCoords.length > 0 && (
              <Polyline
                coordinates={result.polylineCoords}
                strokeColor="#2563EB"
                strokeWidth={3}
              />
            )}
            <Marker coordinate={result.destinationCoord} pinColor="red" />
          </MapView>

          <View style={s.statsRow}>
            <View style={s.statCard}>
              <Text style={s.statLabel}>Ước tính</Text>
              <Text style={s.statValue}>{result.durationText}</Text>
            </View>
            <View style={s.statDivider} />
            <View style={s.statCard}>
              <Text style={s.statLabel}>Khoảng cách</Text>
              <Text style={s.statValue}>
                {result.distanceKm.toLocaleString('vi-VN', { maximumFractionDigits: 0 })} km
              </Text>
            </View>
          </View>

          {result.warningCount > 0 && (
            <View style={s.warningBanner}>
              <MaterialCommunityIcons name="alert" size={18} color="#F59E0B" />
              <Text style={s.warningBannerText}>
                {result.warningCount} linh kiện cần chú ý sau chuyến đi
              </Text>
            </View>
          )}

          <View style={s.partsCard}>
            {result.parts.map((p) => <PartWarningRow key={p.partId} part={p} />)}
          </View>

          <Pressable style={s.retryBtn} onPress={resetForm}>
            <Text style={s.retryBtnText}>Nhập lộ trình khác</Text>
          </Pressable>

        </ScrollView>
      )}

    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:              { flex: 1, backgroundColor: '#fff' },
  header:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  backBtn:           { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title:             { fontSize: 16, fontWeight: '700', color: '#111827' },

  inputBox:          { margin: 12, backgroundColor: '#F9FAFB', borderRadius: 16, paddingVertical: 4, borderWidth: 1, borderColor: '#E5E7EB', zIndex: 10 },
  inputDivider:      { height: 1, backgroundColor: '#E5E7EB', marginHorizontal: 12 },
  errorText:         { fontSize: 12, color: '#EF4444', paddingHorizontal: 14, paddingBottom: 8, marginTop: 4 },

  analyzeBtn:        { margin: 16, backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  analyzeBtnDisabled:{ backgroundColor: '#D1D5DB' },
  analyzeBtnText:    { color: '#fff', fontWeight: '700', fontSize: 15 },

  loadingWrap:       { flex: 1 },
  mapPlaceholder:    { height: 280, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' },
  loadingBottom:     { height: 160, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingLabel:      { fontSize: 14, color: '#6B7280', fontWeight: '500' },

  map:               { height: 280 },
  statsRow:          { flexDirection: 'row', margin: 12, backgroundColor: '#F9FAFB', borderRadius: 16, padding: 16 },
  statCard:          { flex: 1, alignItems: 'center', gap: 4 },
  statDivider:       { width: 1, backgroundColor: '#E5E7EB' },
  statLabel:         { fontSize: 12, color: '#9CA3AF' },
  statValue:         { fontSize: 16, fontWeight: '800', color: '#111827' },
  warningBanner:     { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginBottom: 8, backgroundColor: '#FFFBEB', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#FDE68A' },
  warningBannerText: { fontSize: 14, fontWeight: '600', color: '#92400E', flex: 1 },
  partsCard:         { margin: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#F3F4F6' },
  retryBtn:          { margin: 12, borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 16, paddingVertical: 12, alignItems: 'center', marginBottom: 40 },
  retryBtnText:      { fontSize: 14, fontWeight: '600', color: '#374151' },
});
