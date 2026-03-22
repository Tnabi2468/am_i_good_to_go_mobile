import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/AppNavigator';
import { useAuthStore } from '../store/useAuthStore';

export default function LoginScreen() {
  const [phone, setPhone] = useState('0933456003');
  const [password, setPassword] = useState('Adm!n123');
  const [showPassword, setShowPassword] = useState(false);

  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const login = useAuthStore((s) => s.login);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);

  const onSubmit = async () => {
    try {
      await login(phone, password);
      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    } catch {
      return;
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={styles.header}>
          <Text style={styles.title}>AutoCare</Text>
          <Text style={styles.subtitle}>Quản lý xe thông minh</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Số điện thoại</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="0901234567"
            autoCapitalize="none"
            style={styles.input}
          />

          <Text style={[styles.label, styles.labelSpacing]}>Mật khẩu</Text>
          <View style={styles.passwordRow}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              style={[styles.input, styles.passwordInput]}
            />
            <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.toggleBtn}>
              <Text style={styles.toggleText}>{showPassword ? 'Ẩn' : 'Hiện'}</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={onSubmit}
            disabled={isLoading}
            style={({ pressed }) => [
              styles.loginBtn,
              (pressed || isLoading) && styles.loginBtnPressed,
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.loginText}>Đăng nhập</Text>
            )}
          </Pressable>

          {!!error && <Text style={styles.errorText}>{error}</Text>}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  container: { flex: 1, paddingHorizontal: 20, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: 28 },
  title: { fontSize: 34, fontWeight: '800', color: '#00C853', letterSpacing: 0.5 },
  subtitle: { marginTop: 6, fontSize: 14, color: '#6B7280' },
  form: { width: '100%' },
  label: { fontSize: 13, color: '#374151', marginBottom: 8, fontWeight: '600' },
  labelSpacing: { marginTop: 14 },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    fontSize: 16,
  },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1 },
  toggleBtn: { marginLeft: 10, paddingHorizontal: 12, paddingVertical: 10 },
  toggleText: { color: '#00C853', fontWeight: '700' },
  loginBtn: {
    marginTop: 18,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#00C853',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnPressed: { opacity: 0.85 },
  loginText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  errorText: { marginTop: 12, color: '#DC2626', fontWeight: '600' },
});
