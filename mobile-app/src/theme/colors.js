export const LIGHT_COLORS = {
  mode: 'light',
  bg: '#f1f5f9',
  surface: '#ffffff',
  surfaceAlt: '#f8fafc',
  border: '#e2e8f0',
  text: '#0f172a',
  textMuted: '#64748b',
  primary: '#0284c7',
  primaryDark: '#0369a1',
  primarySoft: '#e0f2fe',
  accent: '#10b981',
  accentSoft: '#d1fae5',
  dealer: '#7c3aed',
  dealerSoft: '#ede9fe',
  danger: '#ef4444',
  dangerSoft: '#fee2e2',
  warning: '#f59e0b',
  warningSoft: '#fef3c7',
  tabBar: '#ffffff',
};

export const DARK_COLORS = {
  mode: 'dark',
  bg: '#020617',
  surface: '#0f172a',
  surfaceAlt: '#1e293b',
  border: '#1e293b',
  text: '#f8fafc',
  textMuted: '#94a3b8',
  primary: '#0ea5e9',
  primaryDark: '#0284c7',
  primarySoft: 'rgba(14,165,233,0.16)',
  accent: '#10b981',
  accentSoft: 'rgba(16,185,129,0.16)',
  dealer: '#a855f7',
  dealerSoft: 'rgba(168,85,247,0.16)',
  danger: '#f43f5e',
  dangerSoft: 'rgba(244,63,94,0.16)',
  warning: '#f59e0b',
  warningSoft: 'rgba(245,158,11,0.16)',
  tabBar: '#0f172a',
};

export function formatINR(amount = 0) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}
