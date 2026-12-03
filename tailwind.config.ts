import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Alias de primer nivel: los componentes usan bg-primary / text-gold /
        // border-secondary / ring-primary, etc. Apuntan a la misma paleta que bingo.*
        primary: {
          DEFAULT: '#4A90E2',
          hover: '#357ABD',
          light: '#DBEAFE',
        },
        secondary: {
          DEFAULT: '#D0021B',
          hover: '#A80116',
          light: '#FEE2E2',
        },
        gold: {
          DEFAULT: '#F5A623',
          light: '#FFC84D',
        },
        bingo: {
          primary: '#4A90E2',
          'primary-hover': '#357ABD',
          secondary: '#D0021B',
          'secondary-hover': '#A80116',
          gold: '#F5A623',
          'gold-light': '#FFC84D',
          paper: '#FFFDF5',
          'paper-dark': '#1A1A2E',
          ink: '#1A1A2E',
          'ink-light': '#2D2D44',
          slate: {
            50: '#F8FAFC',
            100: '#F1F5F9',
            200: '#E2E8F0',
            300: '#CBD5E1',
            400: '#94A3B8',
            500: '#64748B',
            600: '#475569',
            700: '#334155',
            800: '#1E293B',
            900: '#0F172A',
            950: '#020617',
          },
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        bingo: ['Bangers', 'cursive'], // para números grandes estilo bingo
      },
      fontSize: {
        'bingo-xl': ['4.5rem', { lineHeight: '1', letterSpacing: '-0.02em' }],
        'bingo-2xl': ['6rem', { lineHeight: '1', letterSpacing: '-0.02em' }],
        'bingo-3xl': ['8rem', { lineHeight: '1', letterSpacing: '-0.02em' }],
        // Escala fluida: se adapta de móvil a Smart TV sin media queries extra.
        display: ['clamp(1.75rem, 4.5vw, 4rem)', { lineHeight: '1.05', letterSpacing: '-0.02em' }],
        ball: ['clamp(3rem, 11vmin, 9rem)', { lineHeight: '1', letterSpacing: '-0.02em' }],
        tile: ['clamp(0.65rem, 1.6vmin, 1.35rem)', { lineHeight: '1' }],
        num: ['clamp(0.8rem, 2.1vmin, 1.2rem)', { lineHeight: '1' }],
        // Escala semántica SaaS
        h1: ['var(--text-h1)', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
        h2: ['var(--text-h2)', { lineHeight: '1.3' }],
        caption: ['var(--text-caption)', { lineHeight: '1.4' }],
        micro: ['var(--text-micro)', { lineHeight: '1.3', letterSpacing: '0.06em' }],
      },
      minHeight: {
        touch: '2.75rem',
      },
      minWidth: {
        touch: '2.75rem',
      },
      gridTemplateColumns: {
        '15': 'repeat(15, minmax(0, 1fr))',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-subtle': 'bounceSubtle 2s ease-in-out infinite',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'slide-out-right': 'slideOutRight 0.3s ease-in',
        'fade-in': 'fadeIn 0.2s ease-out',
        'fade-out': 'fadeOut 0.2s ease-in',
        'scale-in': 'scaleIn 0.2s ease-out',
        'spin-slow': 'spin 3s linear infinite',
        'wiggle': 'wiggle 1s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideOutRight: {
          '0%': { transform: 'translateX(0)', opacity: '1' },
          '100%': { transform: 'translateX(100%)', opacity: '0' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeOut: {
          '0%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
        'card-hover': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
        'card-lg': '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
        'inner-glow': 'inset 0 0 20px rgb(245 166 35 / 0.3)',
        'glow-gold': '0 0 20px rgb(245 166 35 / 0.5)',
        'glow-red': '0 0 20px rgb(208 2 27 / 0.5)',
        'glow-blue': '0 0 20px rgb(74 144 226 / 0.5)',
        // Elevación semántica (sigue el tema)
        'elev-1': 'var(--elev-1)',
        'elev-2': 'var(--elev-2)',
        'elev-3': 'var(--elev-3)',
      },
      transitionDuration: {
        fast: 'var(--dur-fast)',
        base: 'var(--dur-base)',
        slow: 'var(--dur-slow)',
      },
      borderRadius: {
        'card': '0.75rem',
        'card-lg': '1rem',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '128': '32rem',
      },
      zIndex: {
        'sidebar': '40',
        'header': '50',
        'modal': '60',
        'toast': '70',
        'projection': '80',
      },
    },
  },
  plugins: [],
};

export default config;