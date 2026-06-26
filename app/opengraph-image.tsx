import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "AI Career Assistant — Resume Analysis, ATS Score & Interview Prep";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #0f172a 0%, #312e81 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 30, color: "#a5b4fc", marginBottom: 16 }}>AI Career Assistant</div>
        <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1, maxWidth: 900 }}>
          Land your next role faster with AI
        </div>
        <div style={{ fontSize: 30, color: "#cbd5e1", marginTop: 24, maxWidth: 900 }}>
          ATS score · resume analysis · job matching · interview prep · skill roadmap
        </div>
      </div>
    ),
    { ...size }
  );
}
