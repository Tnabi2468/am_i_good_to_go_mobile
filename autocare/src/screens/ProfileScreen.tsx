import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuthStore } from '../store/useAuthStore';

export default function ProfileScreen() {
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{user?.full_name ?? 'Tài khoản'}</Text>
      <Pressable onPress={logout} style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}>
        <Text style={styles.btnText}>Đăng xuất</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  title: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 16 },
  btn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPressed: { opacity: 0.85 },
  btnText: { color: '#FFFFFF', fontWeight: '800' },
});
