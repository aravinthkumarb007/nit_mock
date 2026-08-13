import React from "react";
import { Card } from "antd";
import { colors, space, radius } from "./tokens";

// One consistent "titled section" shell for the Student Info screens.
// Replaces the several different hand-rolled card/header styles that had
// accumulated across these files (hardcoded #fafafa panels, Card `title`
// strings, ad hoc Divider+Text sub-headers) with a single visual pattern.
// Mirrors src/pages/HealthManagement/components/SectionCard.jsx.
export default function SectionCard({
  title,
  extra,
  children,
  style,
  bodyStyle,
  noMargin = false,
  ...rest
}) {
  return (
    <Card
      bordered={false}
      style={{
        borderRadius: radius.lg,
        boxShadow: "0 1px 3px rgba(0, 0, 0, 0.06)",
        marginBottom: noMargin ? 0 : space.lg,
        ...style,
      }}
      styles={{
        header: title
          ? {
              background: "var(--color-hover)",
              borderLeft: `4px solid ${colors.primary}`,
              borderRadius: `${radius.lg}px ${radius.lg}px 0 0`,
              minHeight: 40,
              fontSize: 13,
              fontWeight: 600,
              color: colors.ink,
            }
          : undefined,
        body: { padding: space.lg, ...bodyStyle },
      }}
      title={title}
      extra={extra}
      {...rest}
    >
      {children}
    </Card>
  );
}
