/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#E8F0EC',
          100: '#C5D9CE',
          200: '#9FBFAD',
          300: '#7AA58D',
          400: '#4F8A6B',
          500: '#2D6A4F',
          600: '#1B4332',
          700: '#163A2B',
          800: '#112F23',
          900: '#0C241B',
        },
        gold: {
          50: '#FDF8F0',
          100: '#FAECD4',
          200: '#F5D9A8',
          300: '#EFC47D',
          400: '#D4A574',
          500: '#C48F55',
          600: '#A87744',
          700: '#8C5F35',
          800: '#704928',
          900: '#54341C',
        },
        cream: '#F8F6F3',
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', 'Georgia', 'serif'],
        sans: ['"Noto Sans SC"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
