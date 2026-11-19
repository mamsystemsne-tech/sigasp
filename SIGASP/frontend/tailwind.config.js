export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0f172a",
        mist: "#f6f7fb",
        coral: "#ff6b6b",
        ocean: "#0f766e",
        gold: "#f59e0b",
        success: "#16a34a",
        warning: "#f59e0b",
        info: "#0ea5e9",
        surface: {
          DEFAULT: "#f8fafc",
          light: "#ffffff",
          muted: "#eef2ff"
        },
        brand: {
          50: "#eef5ff",
          100: "#dfe9ff",
          200: "#c7d7ff",
          300: "#a7b8ff",
          400: "#7f8dff",
          500: "#5665f0",
          600: "#3d4cdf",
          700: "#303ab7",
          800: "#273190",
          900: "#20286f"
        }
      },
      boxShadow: {
        soft: "0 30px 60px rgba(15, 23, 42, 0.08)",
        card: "0 18px 42px rgba(15, 23, 42, 0.08)",
        overlay: "0 24px 80px rgba(15, 23, 42, 0.14)"
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem'
      },
      fontFamily: {
        display: ["Poppins", "sans-serif"],
        body: ["Manrope", "sans-serif"]
      }
    }
  },
  plugins: []
};
