/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F6F5F0",
        "paper-light": "#FAF9F6",
        ink: "#141414",
        graphite: "#5A5A56",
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
