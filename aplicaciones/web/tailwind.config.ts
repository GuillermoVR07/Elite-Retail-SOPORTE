import type { Config } from 'tailwindcss';

const config: Config = {
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: ['./src/app/**/*.{ts,tsx}', './src/componentes/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        lienzo: '#FAF8F5',
        superficie: '#FFFFFF',
        borde: '#E7E5E4',
        tinta: {
          principal: '#1C1917',
          secundaria: '#57534E',
          suave: '#78716C',
        },
        corporativo: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          200: '#FED7AA',
          500: '#EA580C',
          600: '#C2410C',
          700: '#9A3412',
          900: '#7C2D12',
        },
        jade: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          600: '#0D9488',
          700: '#0F766E',
          800: '#115E59',
        },
      },
      fontFamily: {
        sans: ['var(--fuente-principal)', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['var(--fuente-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        editorial: '0 1px 2px rgba(28, 25, 23, 0.04), 0 6px 18px -6px rgba(28, 25, 23, 0.06)',
        'editorial-hover': '0 4px 10px rgba(28, 25, 23, 0.06), 0 12px 24px -8px rgba(194, 65, 12, 0.12)',
      },
    },
  },
  plugins: [],
};

export default config;
