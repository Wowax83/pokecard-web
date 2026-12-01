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
        surface: "var(--surface)",
        "surface-light": "var(--surface-light)",
        edge: "var(--edge)",
        primary: "var(--primary)",
        dim: "var(--dim)",
        gain: "var(--gain)",
        loss: "var(--loss)",
      },
    },
  },
  plugins: [],
};
export default config;
