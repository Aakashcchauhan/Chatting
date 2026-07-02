/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          950: '#0B0F1E', // main background
          900: '#111827',
          800: '#1A2135',
        },
        bubble: {
          in: '#1E2740', // received message bubble
        },
        brand: {
          DEFAULT: '#4F46E5',
          light: '#7C6FF0',
        },
        online: '#22C55E',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #6D5FF3 0%, #4F46E5 100%)',
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.35)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
