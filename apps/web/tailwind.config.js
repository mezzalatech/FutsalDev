/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{html,js,svelte,ts}"],
  theme: {
    extend: {
      colors: {
        // Sapphire Frost Palette (Deep Sapphire, Royal Blue, Ice Frost Cyan, Obsidian Midnight)
        brand: {
          50: "#f0f8ff",
          100: "#e0f2fe",
          200: "#bae6fd",
          300: "#7dd3fc", // Iced Frost Cyan
          400: "#38bdf8", // Vivid Frost Sky
          500: "#0284c7", // Sapphire Blue Accent
          600: "#2563eb", // Royal Sapphire Blue
          700: "#1d4ed8", // Deep Royal
          800: "#1e40af",
          900: "#1e3a8a",
          950: "#0d2040",
        },
        navy: {
          800: "#0f2347",
          850: "#0a1936",
          900: "#061226", // Deep Sapphire Obsidian Dark
          950: "#030a17", // Pitch Midnight Frost Black
        },
        // Frost Cyan override for teal utilities across the application
        teal: {
          50: "#f0f9ff",
          100: "#e0f2fe",
          200: "#bae6fd", // Frost Ice 200
          300: "#7dd3fc", // Frost Ice 300
          400: "#38bdf8", // Frost Sky 400
          500: "#0284c7", // Sapphire 500
          600: "#0369a1", // Deep Sapphire 600
          700: "#075985",
          800: "#0c4a6e",
          900: "#082f49",
          950: "#041c2e",
        },
        sapphire: {
          frost: "#7dd3fc",
          light: "#38bdf8",
          DEFAULT: "#2563eb",
          deep: "#1e40af",
          dark: "#0f2347",
        },
        frost: {
          50: "#f0f9ff",
          100: "#e0f2fe",
          200: "#bae6fd",
          300: "#7dd3fc",
          400: "#38bdf8",
          500: "#0ea5e9",
        },
      },
      fontFamily: {
        sans: ["Ubuntu", "Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
