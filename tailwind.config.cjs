/** Tailwind CSS 3 config for the static Smart Access site. */
module.exports = {
  content: [
    "./*.html",
    "./assets/js/**/*.js"
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EEF3FF", 100: "#DCE6FF", 200: "#B9CCFF", 300: "#8AABFF",
          400: "#5B85FF", 500: "#2E5BFF", 600: "#1D47E0", 700: "#1738B4",
          800: "#122C8C", 900: "#0C1E63"
        },
        navy: {
          800: "#0D1730", 850: "#0A1226", 900: "#070D1F", 950: "#050A18"
        },
        page: "rgb(var(--c-bg) / <alpha-value>)",
        card: "rgb(var(--c-card) / <alpha-value>)",
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        line: "rgb(var(--c-line) / <alpha-value>)"
      },
      fontFamily: {
        display: ["Sora", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["Manrope", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      boxShadow: {
        soft: "0 18px 50px -18px rgb(7 20 60 / .28)",
        card: "0 10px 34px -12px rgb(7 20 60 / .18)",
        phone: "0 40px 80px -30px rgb(2 8 30 / .55)"
      }
    }
  },
  plugins: []
};
