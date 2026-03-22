import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';

import { useVehicleDetail } from '../hooks/useVehicles';
import LoadingView from '../components/LoadingView';
import { RootStackParamList } from '../navigation/AppNavigator';
import { Part, VehicleDetail } from '../services/vehicleService';

type RouteProps = RouteProp<RootStackParamList, 'VehicleDetail'>;

// Màu và icon theo category
const CATEGORY_CONFIG: Record<string, { color: string; bg: string; icon: string }> = {
    engine: { color: '#EA580C', bg: '#FFF7ED', icon: 'engine' },
    brake: { color: '#DC2626', bg: '#FEF2F2', icon: 'car-brake-alert' },
    filter: { color: '#2563EB', bg: '#EFF6FF', icon: 'air-filter' },
    ignition: { color: '#7C3AED', bg: '#F5F3FF', icon: 'lightning-bolt' },
};

const DEFAULT_CONFIG = { color: '#374151', bg: '#F9FAFB', icon: 'cog-outline' };

function PartCard({ part }: { part: Part }) {
    const cfg = CATEGORY_CONFIG[part.category] ?? DEFAULT_CONFIG;

    // Tính % đã dùng so với OEM
    const pctKm = Math.min((part.kmSinceLastService / part.oemIntervalKm) * 100, 100);
    const healthPct = Math.round(100 - pctKm);  // 100% = mới, 0% = quá hạn

    const statusColor = part.isOverdue
        ? '#DC2626'
        : pctKm >= 70 ? '#F59E0B' : '#16A34A';

    const statusLabel = part.isOverdue
        ? 'Cần kiểm tra'
        : pctKm >= 70 ? 'Sắp đến hạn' : 'Tốt';

    return (
        <View style={pc.card}>
            {/* Header */}
            <View style={pc.header}>
                <View style={[pc.iconBox, { backgroundColor: cfg.bg }]}>
                    <MaterialCommunityIcons name={cfg.icon as any} size={22} color={cfg.color} />
                </View>
                <View style={pc.headerText}>
                    <Text style={pc.partName}>{part.partName}</Text>
                    <Text style={pc.partDesc} numberOfLines={1}>{part.description}</Text>
                </View>
                <View style={[pc.statusPill, { backgroundColor: statusColor + '1A' }]}>
                    <Text style={[pc.statusText, { color: statusColor }]}>{statusLabel}</Text>
                </View>
            </View>

            {/* Progress bar */}
            <View style={pc.progressBg}>
                <View style={[pc.progressFill, {
                    width: `${healthPct}%` as any,
                    backgroundColor: statusColor,
                }]} />
            </View>
            <View style={pc.progressRow}>
                <Text style={pc.progressLabel}>Sức khoẻ</Text>
                <Text style={[pc.progressPct, { color: statusColor }]}>{healthPct}%</Text>
            </View>

            {/* Stats */}
            <View style={pc.statsRow}>
                <View style={pc.stat}>
                    <MaterialCommunityIcons name="speedometer" size={14} color="#6B7280" />
                    <Text style={pc.statVal}>{part.kmSinceLastService.toLocaleString('vi-VN')} km</Text>
                    <Text style={pc.statLbl}>Đã đi từ lần thay</Text>
                </View>
                <View style={pc.divider} />
                <View style={pc.stat}>
                    <MaterialCommunityIcons name="map-marker-distance" size={14} color="#6B7280" />
                    <Text style={pc.statVal}>{part.oemIntervalKm.toLocaleString('vi-VN')} km</Text>
                    <Text style={pc.statLbl}>Chu kỳ OEM</Text>
                </View>
                <View style={pc.divider} />
                <View style={pc.stat}>
                    <MaterialCommunityIcons name="calendar-outline" size={14} color="#6B7280" />
                    <Text style={pc.statVal}>{part.lastServiceDate}</Text>
                    <Text style={pc.statLbl}>Lần thay cuối</Text>
                </View>
            </View>

            {/* OEM note */}
            {part.oemNotes ? (
                <View style={pc.noteBox}>
                    <MaterialCommunityIcons name="information-outline" size={13} color="#6B7280" />
                    <Text style={pc.noteText}>{part.oemNotes}</Text>
                </View>
            ) : null}
        </View>
    );
}

export default function VehicleDetailScreen() {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const { vehicleId } = route.params;

    // Lấy từ cache React Query — không gọi API mới
    const { data: detail, isLoading } = useVehicleDetail(vehicleId);

    const overdueCount = detail?.parts?.filter((p) => p.isOverdue).length ?? 0;
    const displayName = detail?.model
        ? `${detail.model.manufacturerName} ${detail.model.modelName}`
        : vehicleId;

    if (isLoading) return <LoadingView label="Đang tải..." />;

    return (
        <SafeAreaView style={s.safe} edges={['top']}>
            {/* Header */}
            <View style={s.header}>
                <Pressable onPress={() => navigation.goBack()} style={s.backBtn}>
                    <MaterialCommunityIcons name="chevron-left" size={28} color="#1A1A1A" />
                </Pressable>
                <Text style={s.title}>{displayName}</Text>
                <View style={{ width: 36 }} />
            </View>

            <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
                {detail && <CarDiagramSection detail={detail} />}

                {/* Km + trạng thái */}
                <View style={s.kmRow}>
                    <Text style={s.kmText}>
                        {detail?.currentKm.toLocaleString('vi-VN')} km
                    </Text>
                    <View style={s.activePill}>
                        <View style={s.activeDot} />
                        <Text style={s.activeText}>Đang sử dụng</Text>
                    </View>
                </View>

                {/* Summary badges */}
                <View style={s.summaryRow}>
                    <View style={[s.summaryCard, { backgroundColor: '#F0FDF4' }]}>
                        <Text style={[s.summaryNum, { color: '#16A34A' }]}>
                            {(detail?.parts?.length ?? 0) - overdueCount}
                        </Text>
                        <Text style={s.summaryLbl}>Bình thường</Text>
                    </View>
                    <View style={[s.summaryCard, { backgroundColor: '#FEF2F2' }]}>
                        <Text style={[s.summaryNum, { color: '#DC2626' }]}>{overdueCount}</Text>
                        <Text style={s.summaryLbl}>Cần kiểm tra</Text>
                    </View>
                    <View style={[s.summaryCard, { backgroundColor: '#EFF6FF' }]}>
                        <Text style={[s.summaryNum, { color: '#2563EB' }]}>
                            {detail?.parts?.length ?? 0}
                        </Text>
                        <Text style={s.summaryLbl}>Tổng linh kiện</Text>
                    </View>
                </View>

                {/* Danh sách linh kiện */}
                <Text style={s.sectionTitle}>Chi tiết linh kiện</Text>
                {detail?.parts?.map((part) => (
                    <PartCard key={part.partId} part={part} />
                ))}

            </ScrollView>
        </SafeAreaView>
    );
}

// ── Styles màn hình chính
const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#F5F5F5' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
    scroll: { padding: 16, gap: 12, paddingBottom: 40 },
    kmRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderRadius: 14, padding: 16 },
    kmText: { fontSize: 26, fontWeight: '900', color: '#111827' },
    activePill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#F0FDF4', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
    activeDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#16A34A' },
    activeText: { fontSize: 12, color: '#16A34A', fontWeight: '600' },
    summaryRow: { flexDirection: 'row', gap: 10 },
    summaryCard: { flex: 1, borderRadius: 14, padding: 12, alignItems: 'center', gap: 2 },
    summaryNum: { fontSize: 22, fontWeight: '900' },
    summaryLbl: { fontSize: 11, color: '#6B7280', fontWeight: '600', textAlign: 'center' },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: '#111827', marginTop: 4 },
});

// ── Styles PartCard
const pc = StyleSheet.create({
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 14, gap: 10 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    headerText: { flex: 1 },
    partName: { fontSize: 14, fontWeight: '700', color: '#111827' },
    partDesc: { fontSize: 11, color: '#6B7280', marginTop: 1 },
    statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
    statusText: { fontSize: 11, fontWeight: '700' },
    progressBg: { height: 7, backgroundColor: '#F3F4F6', borderRadius: 4, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 4 },
    progressRow: { flexDirection: 'row', justifyContent: 'space-between' },
    progressLabel: { fontSize: 11, color: '#6B7280' },
    progressPct: { fontSize: 11, fontWeight: '700' },
    statsRow: { flexDirection: 'row', alignItems: 'flex-start' },
    stat: { flex: 1, alignItems: 'center', gap: 2 },
    statVal: { fontSize: 12, fontWeight: '700', color: '#111827', textAlign: 'center' },
    statLbl: { fontSize: 10, color: '#9CA3AF', textAlign: 'center' },
    divider: { width: 1, height: 36, backgroundColor: '#F3F4F6' },
    noteBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, backgroundColor: '#F9FAFB', borderRadius: 8, padding: 8 },
    noteText: { flex: 1, fontSize: 11, color: '#6B7280', lineHeight: 15 },
});

const CAR_UPPER: Record<string, any> = {
    'toyota_vios': require('../../assets/images/home/car_toyota_vios_upper.png'),
    'toyota_fortuner': require('../../assets/images/home/car_toyota_fortuner_upper.png'),
    'toyota_supra': require('../../assets/images/home/car_toyota_supra_upper.png'),
    'honda_cr-v': require('../../assets/images/home/car_honda_cr-v_upper.png'),
    'mazda_mazda 3': require('../../assets/images/home/car_mazda_mazda 3_upper.png'),
};
const DEFAULT_UPPER = require('../../assets/images/home/car_toyota_supra_upper.png');

function getUpperImage(mfr?: string, model?: string) {
    if (!mfr || !model) return DEFAULT_UPPER;
    return CAR_UPPER[`${mfr}_${model}`.toLowerCase()] ?? DEFAULT_UPPER;
}

// ── Vị trí 5 linh kiện trên ảnh xe chụp từ trên xuống ───────
// x, y: % so với container (0–100). Xe đầu hướng lên trên.
// side: label hiển thị bên trái hay phải
// row: thứ tự xếp label trên mỗi bên (0 = cao nhất)
interface PartPin {
    x: number;
    y: number;
    side: 'left' | 'right';
    row: number;
}

const PART_PINS: Record<string, PartPin> = {
    'Dầu động cơ': { x: 42, y: 28, side: 'left', row: 0 },  // khoang máy, trái
    'Lọc dầu': { x: 55, y: 33, side: 'left', row: 1 },  // khoang máy, phải hơn
    'Má phanh trước': { x: 28, y: 24, side: 'left', row: 2 },  // bánh trước trái
    'Lọc gió động cơ': { x: 62, y: 24, side: 'right', row: 0 },  // khoang máy bên phải
    'Bugi': { x: 50, y: 38, side: 'right', row: 1 },  // giữa khoang máy
};


// ── Tính màu + score từ data part ────────────────────────────
function getPartScore(part: Part) {
    const raw = Math.round((1 - part.kmSinceLastService / part.oemIntervalKm) * 10);
    const score = Math.max(0, Math.min(10, raw));
    const color = part.isOverdue || score < 4
        ? '#DC2626'
        : score < 7 ? '#F59E0B' : '#16A34A';
    return { score, color };
}

// ── Component chính ───────────────────────────────────────────
function CarDiagramSection({ detail }: { detail: VehicleDetail }) {
  const { width: SCREEN_W } = useWindowDimensions();

  const carImage = getUpperImage(
    detail.model?.manufacturerName,
    detail.model?.modelName,
  );

  return (
    <View style={{ backgroundColor: '#fff', marginBottom: 12, alignItems: 'center' }}>
      <Image
        source={carImage}
        style={{ width: SCREEN_W, height: 260 }}
        resizeMode="contain"
      />
    </View>
  );
}