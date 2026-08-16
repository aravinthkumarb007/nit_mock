import React from "react";
import { Typography } from "antd";
import { space } from "./tokens";

const { Title, Paragraph } = Typography;

// Consistent page-header row (title + optional subtitle + right-aligned
// action) — replaces the near-identical flex-row header duplicated across
// 6 of the 8 Student Info screens. Deliberately minimal prop surface: no
// eyebrow/report-id schema, just what every caller actually needs.
export default function PageHeader({ title, subtitle, action, style }) {
  return (
    <div
      style={{
        marginBottom: space.lg,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        ...style,
      }}
    >
      <div>
        <Title level={2} style={{ margin: 0 }}>{title}</Title>
        {subtitle && <Paragraph style={{ marginTop: space.xs, marginBottom: 0 }}>{subtitle}</Paragraph>}
      </div>
      {action}
    </div>
  );
}
