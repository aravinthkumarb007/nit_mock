import React from 'react';
import { Modal } from 'antd';
import { ExclamationCircleOutlined } from '@ant-design/icons';

// Shared confirmation-dialog helpers used by every module's save/delete/print
// actions. Centralizing these means every "Register this new record?" /
// "Delete this record?" / "Print now?" prompt across all 7 modules renders
// with the same title/icon/button conventions, matching the confirmation-page
// pattern documented in nearly every Cognos design doc reviewed in this
// project (受付票/学生情報保守/screen "入力確認" step before a real save).

export function confirmSave({ t, title, detail, onOk, onCancel }) {
  Modal.confirm({
    title: title || 'Confirm Save',
    icon: <ExclamationCircleOutlined />,
    content: detail || 'Save the entered information?',
    okText: t ? t('save') : 'Save',
    cancelText: t ? t('cancel') : 'Cancel',
    onOk,
    onCancel,
  });
}

export function confirmDelete({ t, title, itemLabel, detail, onOk, onCancel }) {
  Modal.confirm({
    title: title || 'Confirm Delete',
    icon: <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />,
    content:
      detail ||
      (itemLabel
        ? `Delete ${itemLabel}? This action cannot be undone.`
        : 'Delete this record? This action cannot be undone.'),
    okText: t ? t('delete') : 'Delete',
    okType: 'danger',
    cancelText: t ? t('cancel') : 'Cancel',
    onOk,
    onCancel,
  });
}

export function confirmPrint({ t, title, detail, onOk, onCancel }) {
  Modal.confirm({
    title: title || 'Confirm Print',
    icon: <ExclamationCircleOutlined />,
    content: detail || 'Print now?',
    okText: t ? t('print') : 'Print',
    cancelText: t ? t('cancel') : 'Cancel',
    onOk,
    onCancel,
  });
}
