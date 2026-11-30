/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#174D35',
        deep: '#103D2B',
        secondary: '#28764B',
        leaf: '#6B9D70',
        sage: '#E8F0E7',
        ivory: '#F6F7F1',
        gold: '#D9A441',
        charcoal: '#202820',
        muted: '#7D857E',
        danger: '#C74B4B',
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'Noto Sans Tamil', 'system-ui', 'sans-serif'],
        tamil: ['Noto Sans Tamil', 'Manrope', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(16, 61, 43, 0.06), 0 1px 3px rgba(16, 61, 43, 0.04)',
        card: '0 8px 28px -6px rgba(16, 61, 43, 0.08), 0 2px 6px -1px rgba(16, 61, 43, 0.04)',
        elevated: '0 16px 40px -10px rgba(16, 61, 43, 0.14)',
      },
    },
  },
  plugins: [],
};
