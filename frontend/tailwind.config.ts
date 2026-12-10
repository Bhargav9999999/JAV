import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        jarvis: {
          primary: '#0EA5E9',
          secondary: '#06B6D4',
          accent: '#E2E8F0',
        },
        verona: {
          primary: '#DC2626',
          secondary: '#991B1B',
          accent: '#A8A29E',
        },
      },
    },
  },
  plugins: [],
}
export default config