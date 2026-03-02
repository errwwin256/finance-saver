/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          950: "#0F0A1F",
          900: "#140C2E",
          800: "#1A1235",
          700: "#24164B",
          600: "#7C3AED",
          500: "#8B5CF6",
          400: "#A78BFA",
          300: "#C4B5FD",
          100: "#F3F0FF",
        },
      },
    },
  },
  plugins: [],
};
