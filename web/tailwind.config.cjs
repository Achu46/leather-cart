/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f7f4ef",
          100: "#eee4d6",
          200: "#dfc7a8",
          300: "#d0aa7a",
          400: "#c18f53",
          500: "#a87539",
          600: "var(--color-primary)",
          700: "#694625",
          800: "#4b311b",
          900: "#2c1d12"
        }
      },
      boxShadow: {
        glow: "0 12px 32px rgba(32, 20, 10, 0.18)"
      },
      backgroundImage: {
        mesh:
          "radial-gradient(circle at 20% 20%, rgba(255,225,185,0.45), transparent 32%), radial-gradient(circle at 85% 0%, rgba(170,110,60,0.22), transparent 30%), radial-gradient(circle at 50% 95%, rgba(120,80,40,0.16), transparent 32%)"
      }
    }
  },
  plugins: []
};
