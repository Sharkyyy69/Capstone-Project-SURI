/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Atkinson Hyperlegible Next"', '"Atkinson Hyperlegible"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      // Market-tag palette. Values live in index.css so dark mode can swap them.
      colors: {
        mist: token('mist'),
        paper: token('paper'),
        ink: token('ink'),
        muted: token('muted'),
        line: token('line'),
        leaf: { DEFAULT: token('leaf'), soft: token('leaf-soft') },
        mango: { DEFAULT: token('mango'), ink: token('mango-ink') },
        caution: { DEFAULT: token('caution'), soft: token('caution-soft') },
        plum: { DEFAULT: token('plum'), soft: token('plum-soft') },
        primary: {
          50: '#ecfdf5',
          100: '#d1fae5',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(16, 185, 129, 0.15), 0 15px 40px rgba(16, 185, 129, 0.15)',
        tag: '0 1px 0 rgb(var(--line)), 0 6px 16px -8px rgb(23 33 28 / 0.25)',
      },
    },
  },
  plugins: [],
};
