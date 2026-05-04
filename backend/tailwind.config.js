/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Nunito', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(120, 113, 108, 0.12), 0 4px 24px -4px rgba(120, 113, 108, 0.08)',
        'soft-lg': '0 4px 20px -2px rgba(120, 113, 108, 0.14), 0 8px 32px -6px rgba(120, 113, 108, 0.1)',
      },
    },
  },
  plugins: [],
}
