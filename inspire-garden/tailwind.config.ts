import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        cream: '#faf6f0',
        'mist-pink': '#f2e4da',
        'warm-brown': '#d9b299',
        'deep-brown': '#947453',
        gold: '#e5c872',
        'dark-gold': '#d3a76d',
        coral: '#ed726e',
        'text-primary': '#69562c',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      borderRadius: {
        capsule: '9999px',
      },
    },
  },
  plugins: [],
};
export default config;
