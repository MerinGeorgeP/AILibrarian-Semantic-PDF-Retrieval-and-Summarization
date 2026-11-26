/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        background: {
          DEFAULT: '#0B0F17',
          card: '#111827',
          subtle: '#1E293B',
          hover: '#1F293D',
        },
        border: {
          DEFAULT: '#1F2937',
          subtle: '#374151',
          highlight: '#3B82F6',
        },
        accent: {
          DEFAULT: '#6366F1',
          hover: '#4F46E5',
          light: '#818CF8',
          glow: 'rgba(99, 102, 241, 0.15)',
        },
      },
    },
  },
  plugins: [],
}
