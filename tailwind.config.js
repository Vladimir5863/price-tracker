/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: "class",
    content: [
        "./src/**/*.{js,jsx,ts,tsx}",
        "./components/**/*.{js,jsx,ts,tsx}",
    ],
    presets: [require("nativewind/preset")],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: "#6D28D9",
                    dark: "#4C1D95",
                    light: "#EDE9FE",
                },
                background: "#F5F3FF",
            },
        },
    },
    plugins: [],
};
