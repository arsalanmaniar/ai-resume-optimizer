import { jsPDF } from "jspdf";
import type { InterviewSession } from "@/types";

// Branded multi-page PDF for an interview preparation session (client-side).

const MARGIN = 48;
const LINE = 16;
const BRAND = "AI Career Assistant";

export function generateInterviewReport(session: InterviewSession): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - MARGIN * 2;
  let y = 0;
  let page = 1;

  const footer = () => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    doc.text(`${BRAND} · Interview Prep`, MARGIN, pageHeight - 24);
    doc.text(`Page ${page}`, pageWidth - MARGIN, pageHeight - 24, { align: "right" });
  };

  const ensure = (needed: number) => {
    if (y + needed > pageHeight - MARGIN) {
      footer();
      doc.addPage();
      page += 1;
      y = MARGIN;
    }
  };

  const text = (
    value: string,
    opts: { size?: number; bold?: boolean; color?: [number, number, number]; indent?: number } = {}
  ) => {
    const { size = 10.5, bold = false, color = [55, 65, 81], indent = 0 } = opts;
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(value, contentWidth - indent);
    for (const line of lines) {
      ensure(LINE);
      doc.text(line, MARGIN + indent, y);
      y += LINE;
    }
  };

  // Header band
  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, pageWidth, 96, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(BRAND, MARGIN, 46);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(199, 210, 254);
  doc.text(
    `Interview Prep — ${session.job_title}${session.company_name ? ` @ ${session.company_name}` : ""}`,
    MARGIN,
    68
  );
  y = 130;

  text(`Experience level: ${session.experience_level}`, { size: 9.5, color: [107, 114, 128] });
  y += 6;

  if (session.tips.length > 0) {
    text("Interview Tips", { size: 13, bold: true, color: [17, 24, 39] });
    y += 4;
    session.tips.forEach((tip) => text(`• ${tip}`, { indent: 8 }));
    y += LINE * 0.5;
  }

  session.questions.forEach((q, i) => {
    ensure(LINE * 3);
    text(`${i + 1}. [${q.category} · ${q.difficulty}] ${q.question}`, {
      bold: true,
      color: [17, 24, 39],
    });
    text(q.ideal_answer, { color: [75, 85, 99], indent: 8 });
    if (q.follow_ups.length > 0) {
      text(`Follow-ups: ${q.follow_ups.join(" / ")}`, {
        size: 9.5,
        color: [107, 114, 128],
        indent: 8,
      });
    }
    y += LINE * 0.4;
  });

  footer();
  doc.save(`interview-prep-${session.id.slice(0, 8)}.pdf`);
}
