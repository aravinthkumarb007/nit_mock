import React from 'react';
import { Table, Typography } from 'antd';
import { space } from './tokens';

const { Text } = Typography;

// Titled read-only history table used across the Health Checkup History tab
// (medical/hearing/body/blood sub-sections) — each health-checkup record is
// most-recent-first per the R-series display sort rules documented for the
// Student Card's own 健康診断 panel (검사年月日 descending), so callers pass
// already-sorted dataSource here rather than this component re-sorting.
export default function HistoryTable({ title, dataSource, columns, scroll, style }) {
  return (
    <div style={{ marginBottom: space.lg, ...style }}>
      {title && (
        <Text strong style={{ display: 'block', marginBottom: space.xs }}>
          {title}
        </Text>
      )}
      <Table
        size="small"
        dataSource={dataSource}
        columns={columns}
        rowKey={(r, i) => r.id ?? r.key ?? i}
        pagination={false}
        scroll={scroll}
        locale={{ emptyText: 'No records on file.' }}
      />
    </div>
  );
}
