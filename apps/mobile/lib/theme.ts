export const theme = {
  colors: {
    bg: '#0f0f0e',
    surface: '#151513',
    fg: '#ece7dc',
    muted: '#a09b90',
    faint: '#6e6a61',
    accent: '#c8ae7f',
    alert: '#dc7a62',
    line: 'rgba(236, 231, 220, 0.12)',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  typography: {
    h1: 32,
    h2: 24,
    h3: 20,
    body: 17,
    small: 14,
    tiny: 12,
  },
  borderRadius: {
    sm: 6,
    md: 10,
    lg: 14,
    full: 9999,
  },
};

export type Theme = typeof theme;
