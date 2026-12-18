import { Stack } from 'expo-router';
export default function Layout() {
  return (
    <Stack screenOptions={{ title: 'ScanBite', headerStyle: { backgroundColor: '#f5f6ed' } }} />
  );
}
