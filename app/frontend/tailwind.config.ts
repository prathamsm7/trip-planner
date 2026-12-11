import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "sans-serif"],
        display: ["var(--font-display)", "Plus Jakarta Sans", "sans-serif"],
      },
      colors: {
        terracotta: {
          400: "#38BDF8",
          500: "#0284C7",
          600: "#0369A1",
        },
        editorial: {
          cream: "#F8FAFC",
          sand: "#F1F5F9",
          ink: "#0F172A",
        },
        surface: {
          950: "#08111E",
          900: "#0F1E33",
          850: "#173049",
          800: "#1C3A58",
          700: "#24466A",
        },
        safar: {
          red: "#0284C7",
          navy: "#0F172A",
          cream: "#F8FAFC",
        },
      },
      boxShadow: {
        card: "0 12px 40px -24px rgba(8, 17, 30, 0.45)",
      },
    },
  },
  plugins: [],
};

export default config;
