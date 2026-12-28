/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: '#C8102E',
        brandDark: '#9E0C24',
        charcoal: '#1F1F1F',
        cream: '#FAF7F2',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Oswald', 'Arial Narrow', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
