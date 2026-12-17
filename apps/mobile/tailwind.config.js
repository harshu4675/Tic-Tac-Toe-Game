module.exports = {
  content: ['./App.js', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ink: '#09090B',
        surface: '#FFFFFF',
        subtle: '#FAFAFA',
        muted: '#F4F4F5',
        line: '#E4E4E7'
      }
    }
  },
  plugins: []
};
