import { useEffect, useRef, useState } from 'react';
import {
  Animated, FlatList, Image,
  Pressable, StyleSheet, Text, View, Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';

import { RootStackParamList } from '../navigation/AppNavigator';
import { useVehicleDetail } from '../hooks/useVehicles';
import { apiClient } from '../services/apiClient';

type RouteProps = RouteProp<RootStackParamList, 'Diagnostic'>;

interface Part {
  partId: number;
  partName: string;
  category: string;
}

// ── Map ảnh xe upper ─────────────────────────────────────────
const CAR_UPPER: Record<string, any> = {
  'toyota_vios':     require('../../assets/images/home/car_toyota_vios_upper.png'),
  'toyota_fortuner': require('../../assets/images/home/car_toyota_fortuner_upper.png'),
  'toyota_supra':    require('../../assets/images/home/car_toyota_supra_upper.png'),
  'honda_cr-v':      require('../../assets/images/home/car_honda_cr-v_upper.png'),
  'mazda_mazda 3':   require('../../assets/images/home/car_mazda_mazda 3_upper.png'),
};
const DEFAULT_UPPER = require('../../assets/images/home/car_toyota_supra_upper.png');

function getUpperImage(mfr?: string, model?: string) {
  if (!mfr || !model) return DEFAULT_UPPER;
  return CAR_UPPER[`${mfr}_${model}`.toLowerCase()] ?? DEFAULT_UPPER;
}

// ── Circle progress dùng react-native-svg ───────────────────
const R      = 44;
const STROKE = 6;
const CIRCUM = 2 * Math.PI * R;
const SZ     = (R + STROKE) * 2;

function CircleProgress({ percent }: { percent: number }) {
  const offset = CIRCUM - (percent / 100) * CIRCUM;
  return (
    <View style={cp.wrap}>
      <Svg width={SZ} height={SZ}>
        <Circle cx={SZ/2} cy={SZ/2} r={R}
          fill="none" stroke="#E5E7EB" strokeWidth={STROKE} />
        <Circle cx={SZ/2} cy={SZ/2} r={R}
          fill="none" stroke="#00C853" strokeWidth={STROKE}
          strokeDasharray={`${CIRCUM} ${CIRCUM}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${SZ/2}, ${SZ/2}`}
        />
      </Svg>
      <View style={cp.center}>
        <Text style={cp.pct}>{Math.round(percent)}%</Text>
      </View>
    </View>
  );
}

const cp = StyleSheet.create({
  wrap:   { width: SZ, height: SZ },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  pct:    { fontSize: 16, fontWeight: '800', color: '#111827' },
});

// ── Part row với progress bar random ────────────────────────
function PartRow({ name, startDelay }: { name: string; startDelay: number }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const duration = 2000 + Math.random() * 1000; // 2s–3s
    const timer = setTimeout(() => {
      Animated.timing(anim, {
        toValue: 1,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }, startDelay);
    return () => clearTimeout(timer);
  }, []);

  const width = anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={pr.row}>
      <Text style={pr.name}>{name}</Text>
      <View style={pr.track}>
        <Animated.View style={[pr.fill, { width }]} />
      </View>
    </View>
  );
}

const pr = StyleSheet.create({
  row:   { gap: 6, marginBottom: 14 },
  name:  { fontSize: 14, fontWeight: '500', color: '#111827' },
  track: { height: 4, backgroundColor: '#E5E7EB', borderRadius: 2, overflow: 'hidden' },
  fill:  { height: '100%', backgroundColor: '#00C853', borderRadius: 2 },
});

// ── Main Screen ──────────────────────────────────────────────
export default function DiagnosticScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route      = useRoute<RouteProps>();
  const { vehicleId } = route.params;

  const { data: detail } = useVehicleDetail(vehicleId);
  const [parts, setParts]   = useState<Part[]>([]);
  const [percent, setPercent] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const carImage = getUpperImage(
    detail?.model?.manufacturerName,
    detail?.model?.modelName,
  );

  const displayName = detail?.model
    ? `${detail.model.manufacturerName} ${detail.model.modelName}`
    : '...';

  // ── Load danh sách linh kiện
  useEffect(() => {
    apiClient.get('/api/v1/parts/all')
      .then((res) => {
        const data = res.data?.data ?? res.data;
        setParts(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        // Fallback nếu API lỗi
        setParts([
          { partId: 1, partName: 'Dầu động cơ', category: 'engine' },
          { partId: 2, partName: 'Lọc dầu', category: 'engine' },
          { partId: 3, partName: 'Má phanh trước', category: 'brake' },
          { partId: 4, partName: 'Lọc gió động cơ', category: 'filter' },
          { partId: 5, partName: 'Bugi', category: 'ignition' },
        ]);
      });
  }, []);

  // ── Circle progress: random 2s–4s chạy từ 0 → 100
  useEffect(() => {
    const totalMs = 2000 + Math.random() * 2000; // 2000–4000ms
    const interval = 50;
    const steps    = totalMs / interval;
    let current    = 0;

    const timer = setInterval(() => {
      current += 1;
      setPercent(Math.min((current / steps) * 100, 100));

      if (current >= steps) {
        clearInterval(timer);
        // Chuyển sang VehicleDetail khi circle xong
        navigation.replace('VehicleDetail', { vehicleId });
      }
    }, interval);

    return () => clearInterval(timer);
  }, []);

  const visibleParts = showAll ? parts : parts.slice(0, 6);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>

      {/* ── Header */}
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color="#1A1A1A" />
        </Pressable>
        <Text style={s.title}>Chẩn đoán</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* ── Ảnh xe + circle */}
      <View style={s.carSection}>
        <View style={s.carWrap}>
          <Image source={carImage} style={s.carImg} resizeMode="contain" />
          <Text style={s.carName}>{displayName}</Text>
        </View>
        <View style={s.circleWrap}>
          <CircleProgress percent={percent} />
          <Text style={s.diagLabel}>Đang chẩn đoán</Text>
        </View>
      </View>

      {/* ── Danh sách linh kiện */}
      <View style={s.partsSection}>
        <Text style={s.sectionTitle}>Dữ liệu chẩn đoán</Text>
        {visibleParts.map((p, i) => (
          <PartRow
            key={p.partId}
            name={p.partName}
            startDelay={i * 150}   // stagger mỗi row 150ms
          />
        ))}

        {parts.length > 6 && !showAll && (
          <Pressable style={s.viewAll} onPress={() => setShowAll(true)}>
            <Text style={s.viewAllText}>Xem tất cả</Text>
          </Pressable>
        )}
      </View>

    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:        { flex: 1, backgroundColor: '#fff' },

  // Header
  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  backBtn:     { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title:       { fontSize: 16, fontWeight: '700', color: '#111827' },

  // Car + circle
  carSection:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 20, gap: 12 },
  carWrap:     { flex: 1, alignItems: 'center', gap: 8 },
  carImg:      { width: '100%', height: 160 },
  carName:     { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  circleWrap:  { alignItems: 'center', gap: 8 },
  diagLabel:   { fontSize: 12, color: '#6B7280', fontWeight: '500' },

  // Parts
  partsSection:{ flex: 1, paddingHorizontal: 20, paddingTop: 8 },
  sectionTitle:{ fontSize: 17, fontWeight: '800', color: '#111827', marginBottom: 16 },
  viewAll:     { alignItems: 'center', paddingVertical: 12 },
  viewAllText: { fontSize: 14, color: '#00C853', fontWeight: '600' },
});