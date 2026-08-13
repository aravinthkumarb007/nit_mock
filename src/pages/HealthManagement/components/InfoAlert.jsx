import React from 'react';
import { Alert } from 'antd';
import { space } from './tokens';

const toneToType = {
  info: 'info',
  danger: 'error',
  warning: 'warning',
  success: 'success',
};

// Small wrapper around antd's Alert so every Health Management confirmation/
// warning banner (delete warnings, pre-save review banners) shares one
// consistent visual treatment instead of each screen hand-rolling its own
// colored box.
export default function InfoAlert({ tone = 'info', message, style }) {
  return (
    <Alert
      type={toneToType[tone] || 'info'}
      message={message}
      showIcon
      style={{ marginBottom: space.md, ...style }}
    />
  );
}
