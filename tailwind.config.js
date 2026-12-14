/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFF8EC',
        'cream-dark': '#F5E9D3',
        golden: {
          DEFAULT: '#B7791F',
          light: '#D69E2E',
          dark: '#975A16',
        },
        bakery: {
          accent: '#F6993F',
          text: '#3B2A1A',
          muted: '#6E5641',
          border: '#E8D7BC',
          surface: '#FFFFFF',
        },
        status: {
          low: '#DC2626',
          normal: '#16A34A',
          high: '#2563EB',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
      },
      boxShadow: {
        card: '0 2px 12px rgba(59, 42, 26, 0.06)',
        elevated: '0 8px 28px rgba(59, 42, 26, 0.12)',
      },
    },
  },
  plugins: [],
};
