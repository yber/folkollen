import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0F1419",
        card: "#1A222B",
        line: "#2C3744",
        ink: "#F8FAFC",
        muted: "#94A3B8",
        ok: "#34D399",
        watch: "#F59E0B",
        danger: "#EF4444",
      },
    },
  },
  plugins: [],
};

export default config;
