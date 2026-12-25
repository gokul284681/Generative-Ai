import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./design-system/**/*.{js,ts,jsx,tsx,mdx}",
    "./characters/**/*.{js,ts,jsx,tsx,mdx}",
    "./environments/**/*.{js,ts,jsx,tsx,mdx}",
    "./features/**/*.{js,ts,jsx,tsx,mdx}",
    "./scenarios/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        midnight: "#080D25",
        sapphireDeep: "#111C46",
        royalIndigo: "#1E3273",
        electricBlue: "#3656A8",
        sapphire: "#6286D6",
        paleBlue: "#91ACEB",
        iceBlue: "#C4D3F6",
        sagaWhite: "#F5F7FF",
        sagaGold: "#D5B77C",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-cinzel)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
