import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        navy: "#1E3A5F",
        accent: "#2E75B6",
        success: "#1A7A4A",
        warning: "#C45F0A",
        danger: "#B91C1C",
        bg: "#F8FAFC",
      },
    },
  },
  plugins: [],
};
export default config;
