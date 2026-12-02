import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#12172B",      // deep navy — primary text / dark surfaces
        paper: "#F7F5F0",    // warm paper background
        brass: "#B8895A",    // signature accent — case-seal brass
        sage: "#4C7A6D",     // verified / strength
        rust: "#A6432B",     // weakness / gap
        line: "#DAD4C6",     // hairline dividers on paper
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      borderRadius: {
        seal: "2px",
      },
    },
  },
  plugins: [],
};
export default config;
