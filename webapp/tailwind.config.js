/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'agri-dark': '#0f172a',
        'agri-panel': 'rgba(30, 41, 59, 0.7)',
        'agri-primary': '#10b981',
        'agri-accent': '#3b82f6',
        'agri-text': '#f8fafc'
      }
    },
  },
  plugins: [],
}
