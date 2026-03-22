import {
  Pressable, ScrollView, StyleSheet, Text, View,
  Image, Dimensions, FlatList, Modal, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useRef, useState } from 'react';

import ErrorView from '../components/ErrorView';
import LoadingView from '../components/LoadingView';
import { useVehicleDetail, useVehicles } from '../hooks/useVehicles';
import { useVehicleStore } from '../store/useVehicleStore';
import { RootStackParamList } from '../navigation/AppNavigator';
import { Vehicle } from '../services/vehicleService';

const { width: SCREEN_W } = Dimensions.get('window');

const ASSETS = {
  banner: require('../../assets/images/home/banner_city.png'),
  carGrid: require('../../assets/images/home/car_grid.png'),
  rescueBanner: require('../../assets/images/home/banner_rescue.png'),
  fabIcon: require('../../assets/icons/ic_rescue.png'),
  iconNapTien: require('../../assets/icons/Wallet.png'),
  iconLoyalty: require('../../assets/icons/Sparkles.png'),
  iconNganHang: require('../../assets/icons/Building2.png'),
  iconGiayTo: require('../../assets/icons/WalletCards.png'),
  iconBaoHiem: require('../../assets/icons/CarFront.png'),
  iconCuuHo: require('../../assets/icons/Siren.png'),
  iconGoiCuuHo: require('../../assets/icons/Dock.png'),
  iconTatCa: require('../../assets/icons/Grid2x2.png'),
};

const QUICK_ACTIONS = [
  { id: '1', asset: 'iconNapTien', label: 'Nạp tiền', badge: null },
  { id: '2', asset: 'iconLoyalty', label: 'AI Plus', badge: null },
  { id: '3', asset: 'iconNganHang', label: 'Liên kết NH', badge: null },
  { id: '4', asset: 'iconGiayTo', label: 'Ví giấy tờ', badge: 'Mới' },
  { id: '5', asset: 'iconBaoHiem', label: 'Bảo hiểm TNDS', badge: 'Mới' },
  { id: '6', asset: 'iconCuuHo', label: 'Cứu hộ toàn quốc', badge: 'Mới' },
  { id: '7', asset: 'iconGoiCuuHo', label: 'Quản lý gói cứu hộ', badge: null },
  { id: '8', asset: 'iconTatCa', label: 'Tất cả', badge: null },
];

const CARD_GAP = 10;
const H_PAD = 12;
const CARD_TOTAL = SCREEN_W - H_PAD * 2;
const VEH_W = CARD_TOTAL * (3 / 5) - CARD_GAP / 2;
const WAL_W = CARD_TOTAL * (2 / 5) - CARD_GAP / 2;

const CAR_IMAGES: Record<string, any> = {
  // Format: `${manufacturerName}_${modelName}` viết thường, khoảng trắng → _
  'toyota_vios': require('../../assets/images/home/car_toyota_vios.png'),
  'toyota_fortuner': require('../../assets/images/home/car_toyota_fortuner.png'),
  'toyota_supra': require('../../assets/images/home/car_toyota_supra.png'),
  'honda_cr-v': require('../../assets/images/home/car_honda_cr-v.png'),
  'mazda_mazda 3': require('../../assets/images/home/car_mazda_mazda 3.png'),
};

const DEFAULT_CAR = require('../../assets/images/home/car_toyota_supra.png');

// Hàm lấy ảnh theo model
function getCarImage(manufacturerName?: string, modelName?: string) {
  if (!manufacturerName || !modelName) return DEFAULT_CAR;
  const key = `${manufacturerName}_${modelName}`.toLowerCase();
  return CAR_IMAGES[key] ?? DEFAULT_CAR;
}

function CarSlide({ vehicle }: { vehicle: Vehicle }) {
  const { data: detail } = useVehicleDetail(vehicle.id);

  const carImage = getCarImage(
    detail?.model?.manufacturerName,
    detail?.model?.modelName,
  );

  return (
    <View style={slide.wrap}>
      <Image source={ASSETS.carGrid} style={slide.grid} resizeMode="contain" />
      <Image source={carImage} style={slide.car} resizeMode="contain" />
    </View>
  );
}

// ── Dropdown chọn xe ─────────────────────────────────────────
function VehicleDropdown({
  vehicles,
  selected,
  onSelect,
  visible,
  onClose,
}: {
  vehicles: Vehicle[];
  selected: Vehicle | null;
  onSelect: (v: Vehicle) => void;
  visible: boolean;
  onClose: () => void;
}) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={dd.overlay} onPress={onClose}>
        <View style={dd.menu}>
          {vehicles.map((v) => {
            const isActive = v.id === selected?.id;
            return (
              <TouchableOpacity
                key={v.id}
                style={[dd.item, isActive && dd.itemActive]}
                onPress={() => { onSelect(v); onClose(); }}>
                <MaterialCommunityIcons
                  name="car"
                  size={18}
                  color={isActive ? '#00C853' : '#6B7280'}
                />
                <View style={dd.itemText}>
                  <Text style={[dd.itemName, isActive && dd.itemNameActive]}>
                    {v.licensePlate}
                  </Text>
                  <Text style={dd.itemSub}>{v.year} · {v.currentKm.toLocaleString('vi-VN')} km</Text>
                </View>
                {isActive && (
                  <MaterialCommunityIcons name="check-circle" size={18} color="#00C853" />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </Pressable>
    </Modal>
  );
}

export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { isLoading, isError, refetch } = useVehicles();
  const vehicles = useVehicleStore((s) => s.vehicles);
  const selected = useVehicleStore((s) => s.selectedVehicle);
  const selectVehicle = useVehicleStore((s) => s.selectVehicle);

  const [dropdownOpen, setDropdownOpen] = useState(false);

  // React Query cache — không gọi API mới nếu vehicleId đã được fetch
  const { data: detail } = useVehicleDetail(selected?.id);
  const overdueCount = detail?.parts?.filter((p) => p.isOverdue).length ?? 0;

  const displayName = detail?.model
    ? `${detail.model.manufacturerName} ${detail.model.modelName}`
    : selected?.licensePlate ?? 'Xe của tôi';

  // FlatList ref để scroll programmatically khi chọn từ dropdown
  const flatRef = useRef<FlatList<Vehicle>>(null);
  const activeIndex = vehicles.findIndex((v) => v.id === selected?.id);

  // Khi scroll FlatList dừng → cập nhật xe đang chọn
  const onSlideEnd = (e: any) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / VEH_W);
    if (vehicles[index]) selectVehicle(vehicles[index]);
  };

  // Khi chọn từ dropdown → scroll FlatList đến đúng vị trí
  const onDropdownSelect = (v: Vehicle) => {
    selectVehicle(v);
    const idx = vehicles.findIndex((x) => x.id === v.id);
    flatRef.current?.scrollToIndex({ index: idx, animated: true });
  };

  if (isLoading) return <LoadingView label="Đang tải dữ liệu..." />;
  if (isError) return <ErrorView onRetry={refetch} />;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ── BANNER ─────────────────────────────────────── */}
        <View style={s.banner}>
          <Image source={ASSETS.banner} style={StyleSheet.absoluteFill} resizeMode="cover" />
        </View>

        {/* ── HEADER ─────────────────────────────────────── */}
        <View style={s.header}>
          <View style={s.avatar}><Text style={s.avatarText}>A</Text></View>
          <View style={s.headerRight}>
            <Pressable style={s.iconBtn}>
              <MaterialCommunityIcons name="magnify" size={24} color="#1A1A1A" />
            </Pressable>
            <Pressable style={s.iconBtn}>
              <MaterialCommunityIcons name="bell-outline" size={24} color="#1A1A1A" />
              {overdueCount > 0 && (
                <View style={s.notifBadge}>
                  <Text style={s.notifBadgeText}>{overdueCount}</Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>

        {/* ── XE + VÍ ────────────────────────────────────── */}
        <View style={s.vehicleRow}>

          {/* Khối xe */}
          <View style={s.vehicleCard}>

            {/* Badge cảnh báo góc trên phải */}
            {overdueCount > 0 && (
              <View style={s.cardWarningBadge}>
                <MaterialCommunityIcons name="alert" size={18} color="#fff" />
                <Text style={s.cardWarningText}>{overdueCount}</Text>
              </View>
            )}

            {/* Dropdown pill */}
            <Pressable style={s.vehiclePill} onPress={() => setDropdownOpen(true)}>
              <Text style={s.vehiclePillText}>{displayName}</Text>
              <MaterialCommunityIcons name="chevron-down" size={14} color="#1A1A1A" />
            </Pressable>

            {/* FlatList ngang — swipe đổi xe */}
            <FlatList
              ref={flatRef}
              data={vehicles}
              keyExtractor={(v) => v.id}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              snapToInterval={VEH_W}
              decelerationRate="fast"
              onMomentumScrollEnd={onSlideEnd}
              style={{ width: VEH_W - 24, alignSelf: 'center' }}
              renderItem={({ item }) => <CarSlide vehicle={item} />}
            />

            {/* Dots indicator */}
            {vehicles.length > 1 && (
              <View style={s.dotsRow}>
                {vehicles.map((_, i) => (
                  <View key={i} style={[s.dot, i === activeIndex && s.dotActive]} />
                ))}
              </View>
            )}

            <Pressable
              style={s.checkBtn}
              onPress={() => selected?.id &&
                navigation.navigate('Diagnostic', { vehicleId: selected.id })}>
              <Text style={s.checkBtnText}>Kiểm tra</Text>
            </Pressable>
          </View>

          {/* Khối ví */}
          <View style={s.walletCard}>
            <Text style={s.walletTitle}>Ví Tasco</Text>
            <Text style={s.walletAmount}>300.000đ</Text>
            <Text style={s.walletSub}>~3 lần qua BOT</Text>
            <Pressable style={s.payBtn}>
              <Text style={s.payBtnText}>Thanh toán</Text>
            </Pressable>
          </View>
        </View>

        {/* ── QUICK ACTIONS ──────────────────────────────── */}
        <View style={s.actionsWrap}>
          {QUICK_ACTIONS.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => {
                if (item.id === '2') {
                  navigation.navigate('TripPlanner');
                }
              }}
              style={({ pressed }) => [s.actionCard, pressed && { opacity: 0.6 }]}>
              {item.badge && (
                <View style={s.actionBadge}>
                  <Text style={s.actionBadgeText}>{item.badge}</Text>
                </View>
              )}
              <Image source={(ASSETS as any)[item.asset]} style={s.actionIcon} resizeMode="contain" />
              <Text style={s.actionLabel} numberOfLines={2}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

      </ScrollView>

      {/* ── RESCUE BANNER sát trên tab bar ─────────────── */}
      <View style={s.rescueWrap}>
        <Image source={ASSETS.rescueBanner} style={s.rescueImg} resizeMode="cover" />
        <Pressable style={s.fab}>
          <Image source={ASSETS.fabIcon} style={s.fabIcon} resizeMode="contain" />
        </Pressable>
      </View>

      {/* ── DROPDOWN MODAL ─────────────────────────────── */}
      <VehicleDropdown
        vehicles={vehicles}
        selected={selected}
        onSelect={onDropdownSelect}
        visible={dropdownOpen}
        onClose={() => setDropdownOpen(false)}
      />

    </SafeAreaView>
  );
}

// ── Dropdown styles
const dd = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-start', paddingTop: 200, paddingHorizontal: H_PAD },
  menu: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', elevation: 8 },
  item: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  itemActive: { backgroundColor: '#F0FDF4' },
  itemText: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '600', color: '#111827' },
  itemNameActive: { color: '#00C853' },
  itemSub: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
});

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F3F4F6' },
  scroll: { paddingBottom: 180, gap: 12 },

  banner: { height: 155, overflow: 'hidden', backgroundColor: '#22C55E' },
  bannerPills: { position: 'absolute', top: 14, left: 14, gap: 7 },
  pill: { backgroundColor: 'rgba(255,255,255,0.88)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  pillText: { fontSize: 11, color: '#14532D', fontWeight: '600' },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8, backgroundColor: 'transparent' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#D1D5DB', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '700', color: '#555' },
  headerRight: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 6, position: 'relative' },
  notifBadge: { position: 'absolute', top: 2, right: 2, backgroundColor: '#EF4444', borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  notifBadgeText: { fontSize: 9, color: '#fff', fontWeight: '700' },

  vehicleRow: { flexDirection: 'row', marginHorizontal: H_PAD, gap: CARD_GAP, alignItems: 'stretch' },
  vehicleCard: { width: VEH_W, backgroundColor: '#fff', borderRadius: 16, padding: 12, gap: 8, position: 'relative', overflow: 'visible' },
  cardWarningBadge: { position: 'absolute', top: 8, right: 8, backgroundColor: '#F97316', borderRadius: 18, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, gap: 5, zIndex: 10 },
  cardWarningText: { fontSize: 16, color: '#fff', fontWeight: '900' },
  vehiclePill: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: '#F3F4F6', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20 },
  vehiclePillText: { fontSize: 12, fontWeight: '600', color: '#1A1A1A' },

  // gridImg:          { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.18 },
  // carImg:           { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },

  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 5 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#D1D5DB' },
  dotActive: { backgroundColor: '#00C853', width: 14 },
  checkBtn: { backgroundColor: '#00C853', paddingVertical: 7, borderRadius: 20, alignItems: 'center' },
  checkBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  walletCard: { width: WAL_W, backgroundColor: '#fff', borderRadius: 16, padding: 12, justifyContent: 'space-between' },
  walletTitle: { fontSize: 11, color: '#9CA3AF' },
  walletAmount: { fontSize: 18, fontWeight: '900', color: '#111827' },
  walletSub: { fontSize: 10, color: '#9CA3AF' },
  payBtn: { borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 16, paddingVertical: 6, alignItems: 'center', marginTop: 4 },
  payBtnText: { fontSize: 11, fontWeight: '600', color: '#374151' },

  actionsWrap: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: H_PAD, gap: 8 },
  actionCard: { width: (CARD_TOTAL - 8 * 3) / 4, aspectRatio: 1, backgroundColor: '#fff', borderRadius: 14, alignItems: 'center', justifyContent: 'center', padding: 8, gap: 5, position: 'relative' },
  actionBadge: { position: 'absolute', top: 5, right: 5, backgroundColor: '#00C853', borderRadius: 8, paddingHorizontal: 4, paddingVertical: 1 },
  actionBadgeText: { fontSize: 9, color: '#fff', fontWeight: '700' },
  actionIcon: { width: 28, height: 28 },
  actionLabel: { fontSize: 10, textAlign: 'center', color: '#1A1A1A', lineHeight: 13 },

  rescueWrap: { position: 'absolute', bottom: 80, left: 12, right: 12, height: 88, borderRadius: 18, overflow: 'hidden' },
  rescueImg: { width: '100%', height: '100%' },
  rescueLabel: { position: 'absolute', top: 10, left: 14, backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  rescueLabelText: { fontSize: 12, fontWeight: '700', color: '#111827' },
  fab: { position: 'absolute', right: 12, bottom: 10, width: 48, height: 48, borderRadius: 24, backgroundColor: '#00C853', alignItems: 'center', justifyContent: 'center' },
  fabIcon: { width: 26, height: 26, tintColor: '#fff' },
});

const slide = StyleSheet.create({
  wrap: {
    width: VEH_W - 24,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0.18,
  },
  car: {
    width: '100%',
    height: '100%',
  },
});