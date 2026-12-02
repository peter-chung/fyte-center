import animatePlugin from "tailwindcss-animate";

// Theme colors for shadcn/ui components come from CSS variables in
// src/index.css, tuned to the site's existing neutral/red/blue palette.
// Tailwind's default border radii are kept so existing classes don't shift.
const themeColor = (name) => `hsl(var(--${name}))`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: themeColor("background"),
        foreground: themeColor("foreground"),
        card: { DEFAULT: themeColor("card"), foreground: themeColor("card-foreground") },
        popover: { DEFAULT: themeColor("popover"), foreground: themeColor("popover-foreground") },
        primary: { DEFAULT: themeColor("primary"), foreground: themeColor("primary-foreground") },
        secondary: {
          DEFAULT: themeColor("secondary"),
          foreground: themeColor("secondary-foreground"),
        },
        muted: { DEFAULT: themeColor("muted"), foreground: themeColor("muted-foreground") },
        accent: { DEFAULT: themeColor("accent"), foreground: themeColor("accent-foreground") },
        destructive: {
          DEFAULT: themeColor("destructive"),
          foreground: themeColor("destructive-foreground"),
        },
        border: themeColor("border"),
        input: themeColor("input"),
        ring: themeColor("ring"),
        chart: {
          1: themeColor("chart-1"),
          2: themeColor("chart-2"),
          3: themeColor("chart-3"),
          4: themeColor("chart-4"),
          5: themeColor("chart-5"),
        },
      },
    },
  },
  plugins: [animatePlugin],
};
