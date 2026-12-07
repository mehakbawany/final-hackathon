const c = (v) => `rgb(var(--${v}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: c('bg'), surface: c('surface'), soft: c('soft'), ink: c('ink'), muted: c('muted'), edge: c('edge'),
        marigold: c('marigold'), chili: c('chili'), peacock: c('peacock'), rose: c('rose'), sky: c('sky'),
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        urdu: ['"Noto Nastaliq Urdu"', '"Noto Naskh Arabic"', 'serif'],
      },
      boxShadow: {
        hard: '4px 4px 0 0 rgb(var(--shadow))',
        'hard-sm': '2px 2px 0 0 rgb(var(--shadow))',
        'hard-lg': '8px 8px 0 0 rgb(var(--shadow))',
      },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        pop: { '0%': { transform: 'scale(.9)', opacity: 0 }, '100%': { transform: 'scale(1)', opacity: 1 } },
        flash: { '0%,100%': { boxShadow: '0 0 0 0 rgb(var(--marigold) / 0)' }, '30%': { boxShadow: '0 0 0 8px rgb(var(--marigold) / .55)' } },
        wiggle: { '0%,100%': { transform: 'rotate(-4deg)' }, '50%': { transform: 'rotate(4deg)' } },
      },
      animation: { marquee: 'marquee 38s linear infinite', pop: 'pop .25s ease-out', flash: 'flash 1.4s ease-out 1', wiggle: 'wiggle 1.2s ease-in-out infinite' },
    },
  },
  plugins: [],
};
