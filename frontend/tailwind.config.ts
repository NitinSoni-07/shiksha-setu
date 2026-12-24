import type { Config } from 'tailwindcss';
import colors from 'tailwindcss/colors';

export default {
  content: ['./app/**/*.{ts,tsx}', './frontend/**/*.{ts,tsx}', './shared/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#10233F',
        blue: {
          ...colors.blue,
          DEFAULT: '#2457D6',
        },
        gold: '#F5A623',
        mist: '#F8FAFC',
      },
      boxShadow: {
        soft: '0 16px 50px rgba(16, 35, 63, 0.08)',
      },
    },
  },
  plugins: [],
} satisfies Config;
