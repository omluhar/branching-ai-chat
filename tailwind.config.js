/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dark: {
          900: '#0d0d0f',
          800: '#141416',
          700: '#1c1c1f',
          600: '#26262b',
          500: '#313138',
        },
        accent: {
          DEFAULT: '#7c6af7',
          hover: '#9585f9',
        },
      },
    },
  },
  plugins: [],
}
