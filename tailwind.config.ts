import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

// ---- Light / dark colour ramps -------------------------------------------------------------
// Screens keep using slate-*, red-50, bg-white ... The classes read CSS variables, and the variables
// change with the `dark` class, so one switch re-colours every screen. Tweak the dark values here.
const palette = require("tailwindcss/colors");
const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (hex: string, base: number[], amount: number) =>
  rgb(hex).map((c, i) => Math.round(base[i] + (c - base[i]) * amount));
const ref = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

const DARK_BASE = [17, 17, 19];
const SLATE_DARK: Record<string, number[]> = {
  50: [22, 22, 25], 100: [29, 29, 33], 200: [42, 42, 47], 300: [60, 60, 66], 400: [108, 108, 116],
  500: [140, 140, 148], 600: [170, 170, 177], 700: [197, 197, 203], 800: [221, 221, 226], 900: [240, 240, 243], 950: [250, 250, 251],
};
const BLUE_LIGHT: Record<string, string> = {
  50: "#f0f3fb", 100: "#e3e9f8", 200: "#cbd7f2", 300: "#aebfe9", 400: "#8da3de",
  500: "#7089d0", 600: "#566fbd", 700: "#445a9f", 800: "#394a80", 900: "#2f3d66", 950: "#1f2944",
};
const SLATE_STEPS = Object.keys(SLATE_DARK);
const TINT_FAMILIES = ["red", "rose", "amber", "yellow", "emerald", "green", "purple", "indigo", "orange", "violet"];
const TINT_BG: Record<string, number> = { 50: 0.14, 100: 0.2, 200: 0.3 };
const TINT_TEXT: Record<string, string> = { 600: "400", 700: "300", 800: "200", 900: "200" };

const light: Record<string, string> = {};
const dark: Record<string, string> = {};
const colorMap: Record<string, Record<string, string>> = {};
const put = (name: string, l: number[], d: number[]) => {
  light[`--c-${name}`] = l.join(" ");
  dark[`--c-${name}`] = d.join(" ");
};

colorMap.slate = {};
colorMap.gray = {};
for (const step of SLATE_STEPS) {
  put(`slate-${step}`, rgb(palette.slate[step]), SLATE_DARK[step]);
  colorMap.slate[step] = ref(`slate-${step}`);
  colorMap.gray[step] = ref(`slate-${step}`);
}
colorMap.blue = {};
for (const step of Object.keys(BLUE_LIGHT)) {
  const n = Number(step);
  const GREY_TINT: Record<string, number[]> = { 50: [30, 30, 34], 100: [38, 38, 43], 200: [52, 52, 58], 600: [190, 190, 198], 700: [215, 215, 222], 800: [235, 235, 240] };
  const darkValue = GREY_TINT[step] || rgb(BLUE_LIGHT[step]);
  put(`blue-${step}`, rgb(BLUE_LIGHT[step]), darkValue);
  colorMap.blue[step] = ref(`blue-${step}`);
}
for (const family of TINT_FAMILIES) {
  colorMap[family] = {};
  for (const step of Object.keys(TINT_BG)) {
    put(`${family}-${step}`, rgb(palette[family][step]), mix(palette[family]["500"], DARK_BASE, TINT_BG[step]));
    colorMap[family][step] = ref(`${family}-${step}`);
  }
  for (const step of Object.keys(TINT_TEXT)) {
    put(`${family}-${step}`, rgb(palette[family][step]), rgb(palette[family][TINT_TEXT[step]]));
    colorMap[family][step] = ref(`${family}-${step}`);
  }
}
put("surface", [255, 255, 255], [34, 34, 38]); // what bg-white means
put("white-line", [255, 255, 255], [34, 34, 38]); // white borders / rings that match the surface

const themeColors = plugin(({ addBase }) => {
  addBase({ ":root": light, ".dark": dark });
});


export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ['Manrope', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        xs: ['0.8125rem', { lineHeight: '1.125rem' }],
        sm: ['0.9375rem', { lineHeight: '1.375rem' }],
        display: ['2.75rem', { lineHeight: '3rem' }],     // 44
        title: ['1.5rem', { lineHeight: '2rem' }],        // 24
        section: ['1.1875rem', { lineHeight: '1.625rem' }], // 19
        body: ['1rem', { lineHeight: '1.5rem' }],          // 16
        label: ['0.90625rem', { lineHeight: '1.25rem' }], // 14.5
        caption: ['0.8125rem', { lineHeight: '1.125rem' }],  // 13 (smallest)
      },
      colors: {
        ...colorMap,
        brand: "hsl(var(--brand))",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        portal: {
          header: "hsl(var(--portal-header))",
          hover: "hsl(var(--portal-hover))",
          "light-bg": "hsl(var(--portal-light-bg))",
          "card-border": "hsl(var(--portal-card-border))",
        },
        status: {
          pending: "hsl(var(--status-pending))",
          approved: "hsl(var(--status-approved))",
          rejected: "hsl(var(--status-rejected))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      backgroundColor: { white: ref("surface") },
      borderColor: { white: ref("white-line") },
      ringColor: { white: ref("white-line") },
      divideColor: { white: ref("white-line") },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        'portal-card': '0 1px 3px 0 rgb(30 40 70 / 0.05), 0 1px 2px -1px rgb(30 40 70 / 0.05)',
        'pill': '0 10px 22px -8px rgb(16 19 26 / 0.45)',
        'soft': '0 22px 44px -18px rgb(54 76 128 / 0.28)',
        'portal-card-hover': '0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.05)',
        'portal-dropdown': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(-10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        rise: {
          from: { opacity: "0", transform: "translateY(14px) scale(0.985)", filter: "blur(6px)" },
          to: { opacity: "1", transform: "none", filter: "blur(0)" },
        },
        pop: {
          from: { opacity: "0", transform: "scale(0.94)" },
          to: { opacity: "1", transform: "none" },
        },
        bar: {
          from: { transform: "scaleX(0)" },
          to: { transform: "scaleX(1)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.2s ease-out",
        rise: "rise 600ms cubic-bezier(0.22, 1, 0.36, 1) backwards",
        pop: "pop 380ms cubic-bezier(0.22, 1, 0.36, 1) backwards",
        bar: "bar 900ms cubic-bezier(0.22, 1, 0.36, 1) backwards",
      },
    },
  },
  plugins: [require("tailwindcss-animate"), themeColors],
} satisfies Config;
