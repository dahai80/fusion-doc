/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                brand: {
                    50: '#eef2ff',
                    100: '#e0e7ff',
                    200: '#c7d2fe',
                    300: '#a5b4fc',
                    400: '#818cf8',
                    500: '#6366f1',
                    600: '#4f46e5',
                    700: '#4338ca',
                    800: '#3730a3',
                    900: '#312e81',
                },
                surface: {
                    0: 'var(--surface-0)',
                    1: 'var(--surface-1)',
                    2: 'var(--surface-2)',
                    3: 'var(--surface-3)',
                    fg: 'var(--text-primary)',
                    'fg-2': 'var(--text-secondary)',
                },
                // Solid action color: white text stays >= 4.5:1 in both themes
                primary: {
                    DEFAULT: '#4f46e5',
                    hover: '#4338ca',
                },
                // Theme-aware focus indicator (>= 3:1 against light and dark surfaces)
                'focus-ring': 'var(--focus-ring)',
                // Theme-aware accent text for selected items (>= 4.5:1 on brand tint)
                'accent-fg': 'var(--accent-fg)',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
                mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
            },
        },
    },
    plugins: [],
};
