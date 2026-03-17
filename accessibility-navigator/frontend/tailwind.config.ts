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
        "acc-high": { bg: "#0a0a0a", fg: "#f5f5f5", accent: "#22c55e", danger: "#ef4444", warn: "#f59e0b" },
      },
    },
  },
  plugins: [],
};

export default config;
