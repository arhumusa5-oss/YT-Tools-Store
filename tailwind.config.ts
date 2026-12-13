import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        orange: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#FF5500', // Iconic vibrant Nexus orange
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
          950: '#431407',
        },
        brand: {
          orange: '#FFE600',
          orangeHover: '#E0CA00',
          orangeLight: '#FFF04D',
          yellow: '#FFE600',
          yellowHover: '#E0CA00',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['var(--font-bricolage)', 'Bricolage Grotesque', 'sans-serif'],
      },
      boxShadow: {
        'glow-orange': '0 0 25px -4px rgba(255, 230, 0, 0.4)',
        'glow-yellow': '0 0 25px -4px rgba(255, 230, 0, 0.4)',
        'glow-sm': '0 0 15px -3px rgba(255, 230, 0, 0.25)',
      },
    },
  },
  plugins: [],
};

export default config;
