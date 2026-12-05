/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#2A1B3D',
        sunny: '#FFD23F',
        mint: '#3DDBB0',
        blush: '#FF6B8A',
        sky: '#6FB7FF',
        lilac: '#F4F0FF',
        /** Menü: Hakkımızda */
        lavender: '#C9B6FF',
        /** Menü: İletişim */
        apricot: '#FFB04D',
      },
      fontFamily: {
        display: ['Fredoka', 'sans-serif'],
        body: ['Nunito', 'sans-serif'],
      },
      boxShadow: {
        sticker: '0 5px 0 #2A1B3D',
        'sticker-sm': '0 3px 0 #2A1B3D',
      },
      borderWidth: {
        3: '3px',
      },
    },
  },
  plugins: [],
}
