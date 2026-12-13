/** @type {import('tailwindcss').Config} */
const halfSpacing = {};
for (let i = 0; i <= 48; i++) {
  const val = i / 2;
  const key = Number.isInteger(val) ? String(val) : String(val);
  halfSpacing[key] = `${val * 0.25}rem`;
}

const fullOpacities = {};
for (let i = 0; i <= 100; i++) {
  fullOpacities[String(i)] = String(i / 100);
}

module.exports = {
  content: ['./index.html'],
  darkMode: 'class',
  theme: {
    extend: {
      spacing: halfSpacing,
      opacity: fullOpacities,
      fontFamily: {
        sans: ['Roboto', 'Plus Jakarta Sans', 'system-ui', '-apple-system', 'sans-serif'],
        epilogue: ['Epilogue', 'Plus Jakarta Sans', 'sans-serif'],
        roboto: ['Roboto', 'sans-serif']
      },
      boxShadow: {
        '2xs': '0 1px 1px 0 rgb(0 0 0 / 0.04)',
        'xs': '0 1px 2px 0 rgb(0 0 0 / 0.06)'
      },
      scale: {
        '98': '0.98',
        '102': '1.02',
        '115': '1.15'
      },
      transitionDuration: {
        '250': '250ms',
        '450': '450ms'
      }
    }
  }
};
