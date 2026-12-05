import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#f4f0e8",
          color: "#1c1915",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 4, textTransform: "uppercase", color: "#9a3412" }}>
          Customer Support Agent
        </div>
        <div style={{ fontSize: 68, lineHeight: 1.05, maxWidth: 900 }}>
          Route the queue. Keep the human.
        </div>
        <div style={{ fontSize: 28, color: "#5c564c" }}>
          Tickets, macros, and escalation when the SLA clock runs out.
        </div>
      </div>
    ),
    size,
  );
}
