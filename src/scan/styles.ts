import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  screen: { flexGrow: 1, padding: 20, gap: 16, backgroundColor: '#f5f6ed' },
  title: { fontSize: 32, fontWeight: '700', color: '#172d23' },
  heading: { fontSize: 18, fontWeight: '700', color: '#172d23' },
  card: { padding: 14, gap: 8, backgroundColor: '#fff', borderRadius: 16 },
  input: { borderWidth: 1, borderColor: '#819487', borderRadius: 8, padding: 10 },
  label: { minHeight: 120, textAlignVertical: 'top' },
  camera: { height: 250 },
  preview: { height: 180 },
  notice: { padding: 12, backgroundColor: '#fff0c6', borderRadius: 8 },
});
