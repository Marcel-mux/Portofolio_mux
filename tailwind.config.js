/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        p: {
          bg: 'rgb(var(--p-bg-rgb) / <alpha-value>)',
          text: 'rgb(var(--p-text-rgb) / <alpha-value>)',
          accent: 'rgb(var(--p-accent-rgb) / <alpha-value>)',
          'btn-bg': 'rgb(var(--p-btn-bg-rgb) / <alpha-value>)',
          'btn-ink': 'rgb(var(--p-btn-ink-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'var(--font-sans)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
