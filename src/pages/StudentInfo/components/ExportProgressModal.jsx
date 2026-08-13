import React from "react";
import { Modal, Typography, Progress } from "antd";
import { colors } from "./tokens";

const { Title, Text } = Typography;

// Themed replacement for the two byte-for-byte identical hardcoded-black
// "processing" modals in StudentPrefecture.jsx and StudentSummary.jsx — same
// full-screen focused-moment intent, built from the app's real theme tokens
// (colors.ink/paper/primary/border) instead of literal #000/#8c8c8c/#262626,
// so it adapts if the user switches theme via the Theme Customizer.
export default function ExportProgressModal({ open, percent, subtitle }) {
  return (
    <Modal
      open={open}
      footer={null}
      closable={false}
      centered
      styles={{
        body: { background: colors.ink, padding: "40px 24px", textAlign: "center", borderRadius: 8 },
      }}
      modalRender={(node) => (
        <div style={{ background: colors.ink, borderRadius: 8, overflow: "hidden" }}>{node}</div>
      )}
    >
      <div style={{ color: colors.paper }}>
        <Title level={4} style={{ color: colors.paper, marginBottom: 24, letterSpacing: 1.5 }}>
          処理しています...
        </Title>
        {subtitle && (
          <Text style={{ color: colors.paper, opacity: 0.7, display: "block", marginBottom: 16 }}>
            {subtitle}
          </Text>
        )}
        <Progress percent={percent} status="active" showInfo={false} strokeColor={colors.primary} trailColor={colors.border} />
      </div>
    </Modal>
  );
}
