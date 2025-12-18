/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#2563EB',
          700: '#1D4ED8',
          800: '#1E40AF',
          900: '#1E3A8A',
        },
        secondary: {
          50: '#FAF5FF',
          100: '#F3E8FF',
          200: '#E9D5FF',
          300: '#D8B4FE',
          400: '#C084FC',
          500: '#A855F7',
          600: '#8B5CF6',
          700: '#7C3AED',
          800: '#6D28D9',
          900: '#5B21B6',
        },
        background: {
          main: '#F3F4F6',
        },
        card: {
          DEFAULT: '#FFFFFF',
        },
        text: {
          main: '#0F172A',
          muted: '#6B7280',
        },
        success: '#16A34A',
        border: {
          subtle: '#E5E7EB',
        }
      },
      backgroundImage: {
        'hero-gradient': 'radial-gradient(circle at top left, #EEF2FF 0%, #EFF6FF 30%, #E0F2FE 60%, #F9FAFB 100%)',
        'primary-gradient': 'linear-gradient(to right, #2563EB, #8B5CF6)',
      },
      boxShadow: {
        'indigo-glow': '0 0 35px rgba(79, 70, 229, 0.55)',
        'card-hover': '0 22px 55px rgba(15, 23, 42, 0.18)',
        'card-default': '0 10px 30px rgba(15, 23, 42, 0.03)',
        'button-glow': '0 10px 25px rgba(99, 102, 241, 0.6)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(-8px)' },
          '50%': { transform: 'translateY(8px)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
