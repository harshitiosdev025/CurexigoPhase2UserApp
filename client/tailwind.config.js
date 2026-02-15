/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#06B6D4', // Primary Teal
                    dark: '#0891B2',    // Dark Teal
                    light: '#67E8F9',   // Light Teal
                },
                status: {
                    success: '#10B981', // Success Green
                    warning: '#F59E0B', // Warning Orange
                    error: '#EF4444',   // Error Red
                    info: '#3B82F6',    // Info Blue
                },
                neutral: {
                    white: '#FFFFFF',
                    light: '#F3F4F6',   // Light Gray
                    medium: '#6B7280',  // Medium Gray
                    dark: '#1F2937',    // Dark Gray
                    black: '#000000',
                }
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            }
        },
    },
    plugins: [],
}
