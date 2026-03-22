import {
  ActivityIndicator, Pressable, ScrollView,
  StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Polyline, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useRef, useState, useEffect } from 'react';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';

import { RootStackParamList } from '../navigation/AppNavigator';
import { useVehicleStore } from '../store/useVehicleStore';
import { apiClient } from '../services/apiClient';

// ⚠️ Thay bằng Google API key của bạn
// Bật 2 API: Directions API + Places API
const GOOGLE_API_KEY = 'YOUR_GOOGLE_API_KEY';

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

// ── Circle progress ───────────────────────────────────────────
function CircleProgress({ percent }: { percent: number }) {
  const rotation = (percent / 100) * 360;
  return (
    <View style={cp.wrap}>
      <View style={cp.track}>
        <View style={[cp.fill, { transform: [{ rotate: `${rotation}deg` }] }]} />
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

// ── Decode Google polyline ────────────────────────────────────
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

// ── Main Screen ───────────────────────────────────────────────
export default function TripPlannerScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const selected   = useVehicleStore((s) => s.selectedVehicle);

  // Dùng tọa độ thực thay vì text "Vị trí của tôi"
  const [originCoord, setOriginCoord] = useState<{lat: number; lng: number} | null>(null);
  const [originLabel, setOriginLabel] = useState('Vị trí của tôi');
  const [destCoord,   setDestCoord]   = useState<{lat: number; lng: number} | null>(null);
  const [destLabel,   setDestLabel]   = useState('');

  const [phase,      setPhase]      = useState<'input' | 'loading' | 'result'>('input');
  const [loadingPct, setLoadingPct] = useState(0);
  const [result,     setResult]     = useState<TripResult | null>(null);
  const [error,      setError]      = useState('');

  const mapRef = useRef<MapView>(null);

  const handleAnalyze = async () => {
    if (!destCoord)  { setError('Vui lòng chọn điểm đến từ gợi ý'); return; }
    if (!selected?.id) { setError('Chưa chọn xe'); return; }

    setError('');
    setPhase('loading');
    setLoadingPct(0);

    const totalMs = 2000 + Math.random() * 1000;
    const interval = 50;
    let current = 0;
    const steps = totalMs / interval;
    const timer = setInterval(() => {
      current++;
      setLoadingPct(Math.min((current / steps) * 100, 95));
      if (current >= steps) clearInterval(timer);
    }, interval);

    try {
      // Origin: dùng tọa độ nếu có, fallback về TP.HCM
      const originStr = originCoord
        ? `${originCoord.lat},${originCoord.lng}`
        : '10.7769,106.7009';  // TP.HCM fallback

      const destStr = `${destCoord.lat},${destCoord.lng}`;

      // Gọi Google Directions API với tọa độ thay vì text
      const url =
        `https://maps.googleapis.com/maps/api/directions/json` +
        `?origin=${originStr}` +
        `&destination=${destStr}` +
        `&key=${GOOGLE_API_KEY}` +
        `&language=vi`;

      const gRes  = await fetch(url);
      const gData = await gRes.json();

      if (gData.status !== 'OK') {
        throw new Error(`Google API: ${gData.status} — ${gData.error_message ?? 'Không tìm thấy tuyến đường'}`);
      }

      const leg          = gData.routes[0].legs[0];
      const distanceKm   = leg.distance.value / 1000;
      const durationText = leg.duration.text;
      const polylineCoords = decodePolyline(gData.routes[0].overview_polyline.points);

      // Gọi BE analyze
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
          parts:            beData.parts,
          warningCount:     beData.warningCount,
          polylineCoords,
          destinationCoord: destCoord ? { latitude: destCoord.lat, longitude: destCoord.lng }
                                      : { latitude: 10.7769, longitude: 106.7009 },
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

  return (
    <SafeAreaView style={s.safe} edges={['top']}>

      {/* Header */}
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color="#1A1A1A" />
        </Pressable>
        <Text style={s.title}>Dự báo lộ trình</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Input box — Google Places Autocomplete */}
      <View style={s.inputBox}>

        {/* Điểm xuất phát */}
        <GooglePlacesAutocomplete
          placeholder="Điểm xuất phát"
          fetchDetails
          query={{ key: GOOGLE_API_KEY, language: 'vi' }}
          onPress={(data, details) => {
            setOriginLabel(data.description);
            if (details?.geometry?.location) {
              setOriginCoord({
                lat: details.geometry.location.lat,
                lng: details.geometry.location.lng,
              });
            }
          }}
          textInputProps={{
            defaultValue: originLabel,
            placeholderTextColor: '#9CA3AF',
          }}
          styles={{
            textInput:   s.placeInput,
            container:   { flex: 0 },
            listView:    s.dropdownList,
            row:         s.dropdownRow,
            description: s.dropdownText,
          }}
          renderLeftButton={() => <View style={s.dotGreen} />}
          enablePoweredByContainer={false}
        />

        <View style={s.inputDivider} />

        {/* Điểm đến */}
        <GooglePlacesAutocomplete
          placeholder="Nhập điểm đến..."
          fetchDetails
          query={{ key: GOOGLE_API_KEY, language: 'vi' }}
          onPress={(data, details) => {
            setDestLabel(data.description);
            if (details?.geometry?.location) {
              setDestCoord({
                lat: details.geometry.location.lat,
                lng: details.geometry.location.lng,
              });
            }
          }}
          textInputProps={{ placeholderTextColor: '#9CA3AF' }}
          styles={{
            textInput:   s.placeInput,
            container:   { flex: 0 },
            listView:    s.dropdownList,
            row:         s.dropdownRow,
            description: s.dropdownText,
          }}
          renderLeftButton={() => <View style={s.dotRed} />}
          enablePoweredByContainer={false}
        />

        {error ? <Text style={s.errorText}>{error}</Text> : null}
      </View>

      {/* Phase: INPUT */}
      {phase === 'input' && (
        <Pressable
          style={[s.analyzeBtn, !destCoord && s.analyzeBtnDisabled]}
          onPress={handleAnalyze}>
          <Text style={s.analyzeBtnText}>Phân tích lộ trình</Text>
        </Pressable>
      )}

      {/* Phase: LOADING */}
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

      {/* Phase: RESULT */}
      {phase === 'result' && result && (
        <ScrollView showsVerticalScrollIndicator={false}>
          <MapView
            ref={mapRef}
            provider={PROVIDER_GOOGLE}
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
                {result.warningCount} linh kiện cần chú ý
              </Text>
            </View>
          )}

          <View style={s.partsCard}>
            {result.parts.map((p) => <PartWarningRow key={p.partId} part={p} />)}
          </View>

          <Pressable
            style={s.retryBtn}
            onPress={() => { setPhase('input'); setResult(null); setDestCoord(null); setDestLabel(''); }}>
            <Text style={s.retryBtnText}>Nhập lộ trình khác</Text>
          </Pressable>
        </ScrollView>
      )}

    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:             { flex: 1, backgroundColor: '#fff' },
  header:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  backBtn:          { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title:            { fontSize: 16, fontWeight: '700', color: '#111827' },

  inputBox:         { margin: 12, backgroundColor: '#F9FAFB', borderRadius: 16, padding: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  placeInput:       { fontSize: 14, color: '#111827', backgroundColor: 'transparent', height: 44 },
  inputDivider:     { height: 1, backgroundColor: '#E5E7EB', marginHorizontal: 4, marginVertical: 2 },
  dotGreen:         { width: 10, height: 10, borderRadius: 5, backgroundColor: '#00C853', marginTop: 17, marginLeft: 8, marginRight: 4 },
  dotRed:           { width: 10, height: 10, borderRadius: 5, backgroundColor: '#EF4444', marginTop: 17, marginLeft: 8, marginRight: 4 },
  dropdownList:     { position: 'absolute', top: 46, left: 0, right: 0, backgroundColor: '#fff', borderRadius: 12, elevation: 4, zIndex: 999 },
  dropdownRow:      { paddingVertical: 10, paddingHorizontal: 12 },
  dropdownText:     { fontSize: 13, color: '#111827' },
  errorText:        { fontSize: 12, color: '#EF4444', paddingHorizontal: 8, paddingBottom: 6 },

  analyzeBtn:       { margin: 16, backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  analyzeBtnDisabled:{ backgroundColor: '#D1D5DB' },
  analyzeBtnText:   { color: '#fff', fontWeight: '700', fontSize: 15 },

  loadingWrap:      { flex: 1 },
  mapPlaceholder:   { flex: 1, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center', height: 280 },
  loadingBottom:    { height: 160, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingLabel:     { fontSize: 14, color: '#6B7280', fontWeight: '500' },

  map:              { height: 280 },
  statsRow:         { flexDirection: 'row', margin: 12, backgroundColor: '#F9FAFB', borderRadius: 16, padding: 16 },
  statCard:         { flex: 1, alignItems: 'center', gap: 4 },
  statDivider:      { width: 1, backgroundColor: '#E5E7EB' },
  statLabel:        { fontSize: 12, color: '#9CA3AF' },
  statValue:        { fontSize: 16, fontWeight: '800', color: '#111827' },
  warningBanner:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginBottom: 8, backgroundColor: '#FFFBEB', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#FDE68A' },
  warningBannerText:{ fontSize: 14, fontWeight: '600', color: '#92400E' },
  partsCard:        { margin: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#F3F4F6' },
  retryBtn:         { margin: 12, borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 16, paddingVertical: 12, alignItems: 'center', marginBottom: 40 },
  retryBtnText:     { fontSize: 14, fontWeight: '600', color: '#374151' },
});