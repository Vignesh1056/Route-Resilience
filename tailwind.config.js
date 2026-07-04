/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cosmic: {
          bg: '#0a0a0f',
          card: 'rgba(255, 255, 255, 0.03)',
          border: 'rgba(0, 245, 255, 0.15)',
          cyan: '#00f5ff',
          magenta: '#ff00ff',
          orange: '#ff6b00',
          red: '#ff3333',
          green: '#00ff88',
          textPrimary: '#ffffff',
          textSecondary: '#8892a4',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'dot-grid': 'radial-gradient(rgba(0, 245, 255, 0.1) 1px, transparent 1px)',
      },
      boxShadow: {
        'cyan-glow': '0 0 15px rgba(0, 245, 255, 0.3)',
        'magenta-glow': '0 0 15px rgba(255, 0, 255, 0.3)',
        'orange-glow': '0 0 15px rgba(255, 107, 0, 0.3)',
        'red-glow': '0 0 15px rgba(255, 51, 51, 0.4)',
        'card-glow': '0 0 20px rgba(0, 245, 255, 0.05)',
      }
    },
  },
  plugins: [],
}
