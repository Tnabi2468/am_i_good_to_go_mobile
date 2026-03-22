import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

type Props = {
  label?: string;
};

export default function LoadingView({ label }: Props) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#00C853" />
      {!!label && <Text style={styles.label}>{label}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
  },
  label: {
    marginTop: 12,
    color: '#6B7280',
    fontWeight: '600',
    textAlign: 'center',
  },
});
