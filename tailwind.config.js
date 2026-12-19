module.exports = {
  content: ['./app/**/*.{tsx,ts}', './src/**/*.{tsx,ts}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: { forest: '#092F20', lime: '#D4FF32', cream: '#FAF8F2', lavender: '#EBD5FF' },
    },
  },
};
