/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: "#102747",
        deep: "#0b1d36",
        royal: "#214f91",
        warm: "#faf8f3",
        mist: "#edf1f7",
        gold: "#c6a66b",
        "gold-light": "#e2cb9b",
        ink: {
          50: "#f8fafc",
          100: "#f1f5f9",
          200: "#e2e8f0",
          400: "#94a3b8",
          500: "#64748b",
          600: "#475569",
          700: "#334155",
          800: "#1e293b",
          900: "#0f172a",
        },
        modern: {
          base: "#12213e",
          gold: "#c9a35a",
          paper: "#f7f3ea",
        },
        classic: {
          base: "#6b1e2a",
          cream: "#f4ede1",
          line: "#d8c6a5",
        },
        compact: {
          base: "#0f5257",
          paper: "#f2f7f6",
          slate: "#334155",
        },
      },
      fontFamily: {
        display: ["Syne", "sans-serif"],
      },
      boxShadow: {
        card: "0 14px 36px rgba(15, 23, 42, 0.1)",
      },
      height: {
        "card-h-px": "204px",
      },
      width: {
        "card-w-px": "324px",
      },
    },
  },
  plugins: [],
};