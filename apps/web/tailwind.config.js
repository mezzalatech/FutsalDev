/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{html,js,svelte,ts}"],
  theme: {
    extend: {
      colors: {
        // Ocean Breeze Tosca Palette (#00C5CD, #00CED1, #20B2AA, #48D1CC, #40E0D0)
        brand: {
          50: "#e6faf9",
          100: "#c0f4f2",
          200: "#89eae6",
          300: "#40E0D0", // Turquoise Mint
          400: "#48D1CC", // Medium Turquoise
          500: "#00CED1", // Dark Turquoise (Primary Accent)
          600: "#00C5CD", // Deep Turquoise
          700: "#20B2AA", // Light Sea Green (Hijau Tosca)
          800: "#167a75",
          900: "#0e4e4a",
          950: "#072e2c",
        },
        navy: {
          800: "#0e3842",
          850: "#0a2930",
          900: "#061d22", // Deep Ocean Dark
          950: "#031114", // Pitch Ocean Black
        },
        tosca: {
          light: "#40E0D0",
          DEFAULT: "#00CED1",
          medium: "#48D1CC",
          sea: "#20B2AA",
          dark: "#00C5CD",
        },
      },
      fontFamily: {
        sans: ["Ubuntu", "Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
