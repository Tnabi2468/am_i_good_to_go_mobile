import { StyleSheet, Text, View } from 'react-native';

type Props = {
  displayName: string;
  licensePlate: string;
  kmText: string;
  unreadCount: number;
  hasCriticalUnread: boolean;
};

export default function VehicleCard({
  displayName,
  licensePlate,
  kmText,
  unreadCount,
  hasCriticalUnread,
}: Props) {
  const showBadge = unreadCount > 0;
  const badgeColor = hasCriticalUnread ? '#DC2626' : '#F59E0B';

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>{displayName}</Text>
          <Text style={styles.subtitle}>{licensePlate}</Text>
        </View>
        {showBadge && (
          <View style={[styles.badge, { backgroundColor: badgeColor }]}>
            <Text style={styles.badgeText}>{unreadCount}</Text>
          </View>
        )}
      </View>
      <Text style={styles.km}>{kmText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
  },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  titleWrap: { paddingRight: 12, flex: 1 },
  title: { fontSize: 18, fontWeight: '900', color: '#111827' },
  subtitle: { marginTop: 4, fontSize: 13, color: '#6B7280', fontWeight: '600' },
  km: { marginTop: 12, fontSize: 14, color: '#374151', fontWeight: '700' },
  badge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
});
