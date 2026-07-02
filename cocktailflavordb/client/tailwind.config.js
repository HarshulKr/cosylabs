/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cream: {
          DEFAULT: '#F2E6D6',
        },
        surface: {
          white: '#FFFFFF',
          offwhite: '#FAFAF8',
          dark: '#1E1B17',
        },
        ink: {
          DEFAULT: '#20180F',
          muted: '#6B645C',
        },
        accent: {
          coral: '#C44B3E',
        },
        node: {
          cocktail: '#D9453E',
          ingredient: '#2FAE6B',
          compound: '#3B82C4',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
