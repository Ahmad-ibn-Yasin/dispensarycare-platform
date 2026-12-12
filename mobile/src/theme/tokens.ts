export const COLORS = {
  primary: '#159B72',
  primaryDark: '#087653',
  primaryLight: '#E8F7F2',
  navy: '#0E3A5D',
  sidebarSlate: '#1E4356',
  teal: '#12A89A',
  background: '#F4F8FB',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  text: '#172B35',
  textSecondary: '#64748B',
  border: '#DCE7F0',
  danger: '#DC2626',
  dangerLight: '#FEF2F2',
  warning: '#D97706',
  warningLight: '#FFFBEB',
  success: '#159B72',
  successLight: '#ECFDF5',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 9999,
} as const;

export const SHADOWS = {
  card: {
    shadowColor: '#172B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  button: {
    shadowColor: '#159B72',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
} as const;
