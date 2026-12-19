module.exports = {
  preset: 'jest-expo',
  transform: { '^.+\\.mjs$': 'babel-jest' },
  testMatch: ['**/*.test.ts?(x)'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|@react-navigation/.*|@unimodules/.*|unimodules|@gorhom/.*|nativewind|lucide-react-native|react-native-svg|@scanbite/.*))',
  ],
};
