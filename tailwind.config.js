import animate from "tailwindcss-animate";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#2563EB",
        secondary: "#0F172A",
        success: "#22C55E",
        danger: "#EF4444",
        warning: "#F59E0B"
      },
      boxShadow: {
        glass: "0 20px 70px rgba(15,23,42,.12)"
      }
    }
  },
  plugins: [animate]
};
