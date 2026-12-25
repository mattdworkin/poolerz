import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            fontFamily: { sans: ["var(--font-geist-sans)", "Arial", "sans-serif"] },
            borderRadius: { panel: "1.25rem", control: "0.75rem" },
            spacing: { gutter: "clamp(1rem, 4vw, 3rem)" },
            boxShadow: { panel: "0 8px 28px rgba(27, 65, 83, 0.06)" },
            colors: {
                brand: "#24647E",
                mist: "#F4F8FA",
                line: "#DCE7EC",
                background: "var(--background)",
                foreground: "var(--foreground)",
                lightblue: "#A5C2CF",
                blue: "#4B859F",
                b: "#4B859F",
                yellow: "#FECC01",
                y: "#FECC01",
                p: "#FFBFA0",
                d: "#282936",
                w: "#FFFFFF",
                white: "#FFFFFF",
                offwhite: "#EDEDED",
                offwhite2: "#F5F5F5",
                black: "#000000",
                lightgray: "#F7F7F7",
                gray: "#575757",
                darkgray: "#666666",
                r: "#E60606",
                dr: "#7d0101",
                red: "#E60606",
                darkred: "#7d0101",
            },
        },
    },
    plugins: [],
};
export default config;
