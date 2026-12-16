/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "rgb(var(--color-paper) / <alpha-value>)",
        "paper-light": "rgb(var(--color-paper-light) / <alpha-value>)",
        ink: "rgb(var(--color-ink) / <alpha-value>)",
        graphite: "rgb(var(--color-graphite) / <alpha-value>)",
        cobalt: "#1E62D0",
        botanical: "#2E8B57",
        ochre: "#D99B26",
        editorial: "#C83E37",
      },
      fontFamily: {
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', "sans-serif"],
        serif: ['"Newsreader"', '"Lora"', "Georgia", "serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      letterSpacing: {
        editorial: "0.15em",
        wide2: "0.22em",
      },
    },
  },
  plugins: [],
};
