import React from "react";
import { Steps } from "antd";
import { space } from "./tokens";

// Read-only orientation strip for the multi-view Student Info screens
// (e.g. StudentLabels' search -> results -> sheet-preview flow). Deliberately
// takes no onChange / click handler — it only ever reflects the view-state
// each page already owns, never writes to it, so it can't desync the flow.
// Mirrors src/pages/HealthManagement/components/FlowSteps.jsx.
export default function FlowSteps({ steps, current, style }) {
  return (
    <Steps
      size="small"
      current={current}
      items={steps}
      style={{ marginBottom: space.lg, ...style }}
    />
  );
}
