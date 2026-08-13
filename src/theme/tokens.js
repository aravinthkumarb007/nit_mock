// Shared design tokens used across every module's page components.
// Centralized here so all `./components/tokens.js` re-exports stay in sync.

export const colors = {
  primary: '#1677ff',
  ink: '#1f1f1f',
  paper: '#ffffff',
  muted: '#8c8c8c',
  danger: '#ff4d4f',
  success: '#52c41a',
  warning: '#faad14',
  border: '#f0f0f0',
  hover: '#f5f7fa',
};

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 4,
  md: 6,
  lg: 8,
};

// Keeps long forms/tables from stretching edge-to-edge on wide monitors.
export const contentMaxWidth = 1280;
