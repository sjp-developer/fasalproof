/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#174D35',
        primary: '#216B45',
        fresh: '#3D9460',
        sage: '#E8F0E7',
        ivory: '#F7F8F3',
        gold: '#D9A441',
        ink: '#202820',
        muted: '#788078',
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'Noto Sans Tamil', 'system-ui', 'sans-serif'],
        tamil: ['Noto Sans Tamil', 'Manrope', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(23, 77, 53, 0.06), 0 1px 4px -1px rgba(23, 77, 53, 0.04)',
        card: '0 1px 3px rgba(23, 77, 53, 0.06), 0 8px 24px -4px rgba(23, 77, 53, 0.05)',
      },
    },
  },
  plugins: [],
};
