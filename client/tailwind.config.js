/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef2f9',
          100: '#d8e2f2',
          200: '#b3c6e6',
          300: '#819fd4',
          400: '#4e75be',
          500: '#2d53a1',
          600: '#1e3c82',
          700: '#172e66',
          800: '#12224c',
          900: '#0b1533',
          950: '#060c1f',
        },
        brand: {
          purple: '#7c3aed',
          violet: '#8b5cf6',
          indigo: '#4f46e5',
          gold: '#d4a843',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(11, 21, 51, 0.08)',
        'glass-dark': '0 8px 32px rgba(0, 0, 0, 0.35)',
        glow: '0 0 28px rgba(124, 58, 237, 0.25)',
      },
    },
  },
  plugins: [],
};
