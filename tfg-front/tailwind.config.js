/** @type {import('tailwindcss').Config} */

/**
 * tailwind.config.js
 * Extiende Tailwind con los tokens de diseño exactos del sistema.
 * Usar siempre las clases de este config en lugar de valores arbitrarios.
 */

module.exports = {
  content: [
    './src/**/*.{html,ts}',
  ],
  theme: {
    extend: {

      // ── Colores ───────────────────────────────────────────────────────────
      colors: {
        // Primario
        blue: {
          DEFAULT: '#2563eb',
          light:   '#eff6ff',
          border:  '#bfdbfe',
        },
        // Destructivo
        red: {
          DEFAULT: '#dc2626',
          light:   '#fef2f2',
        },
        // Éxito
        green: {
          DEFAULT: '#15803d',
          light:   '#dcfce7',
        },
        // Advertencia
        amber: {
          DEFAULT: '#d97706',
          light:   '#fffbeb',
        },
        // Grises del sistema
        gray: {
          50:  '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          700: '#374151',
          900: '#1e293b',
        },
        // Fondos
        bg:         '#f0f2f5',
        'field-bg': '#f8fafc',
      },

      // ── Tipografía ────────────────────────────────────────────────────────
      fontFamily: {
        sans: ["'Segoe UI'", 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'xs':   ['10px',   { lineHeight: '1.4' }],
        'sm':   ['11px',   { lineHeight: '1.4' }],
        'sm+':  ['11.5px', { lineHeight: '1.4' }],
        'base': ['13px',   { lineHeight: '1.5' }],
        'md':   ['13.5px', { lineHeight: '1.5' }],
        'lg':   ['14px',   { lineHeight: '1.5' }],
        'xl':   ['15px',   { lineHeight: '1.5' }],
        '2xl':  ['16px',   { lineHeight: '1.5' }],
        '3xl':  ['18px',   { lineHeight: '1.4' }],
        '4xl':  ['20px',   { lineHeight: '1.3' }],
      },

      // ── Border radius ─────────────────────────────────────────────────────
      borderRadius: {
        'sm':      '6px',
        'md':      '8px',
        'DEFAULT': '10px',   // inputs, botones, chips
        'lg':      '12px',   // cards, tabla
        'xl':      '16px',   // modales, cards principales
        'full':    '9999px', // badges, avatares
      },

      // ── Bordes ────────────────────────────────────────────────────────────
      borderWidth: {
        DEFAULT: '1px',
        '1.5':   '1.5px',
        '2':     '2px',
      },
      borderColor: {
        DEFAULT:  '#e2e8f0',
        input:    '#e2e8f0',
        focus:    '#2563eb',
        card:     '#e2e8f0',
        row:      '#f1f5f9',
        checkbox: '#cbd5e1',
      },

      // ── Alturas (componentes) ─────────────────────────────────────────────
      height: {
        'field':    '46px',   // inputs en formularios
        'filter':   '38px',   // inputs en filtros/buscadores
        'btn':      '40px',   // botones del header de página
        'btn-sm':   '32px',   // botones secundarios pequeños
        'btn-form': '46px',   // botones dentro de modales
        'btn-xs':   '28px',   // botones de acción mínimos
        'avatar':   '24px',   // avatares de operarios
      },
      width: {
        'avatar': '24px',
      },

      // ── Sombras ───────────────────────────────────────────────────────────
      boxShadow: {
        'card':           '0 1px 3px rgba(0,0,0,0.06)',
        'card-hover':     '0 4px 12px rgba(0,0,0,0.10)',
        'modal':          '0 8px 24px rgba(0,0,0,0.12)',
        'dropdown':       '0 4px 12px rgba(0,0,0,0.08)',
        'checkbox':       '0 1px 2px rgba(0,0,0,0.06)',
        'checkbox-checked': '0 1px 4px rgba(37,99,235,0.30)',
      },

      // ── Espaciado extra ───────────────────────────────────────────────────
      spacing: {
        '4.5': '18px',
        '13':  '52px',
        '18':  '72px',
      },

    },
  },
  plugins: [],
};