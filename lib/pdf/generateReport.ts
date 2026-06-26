import { jsPDF } from "jspdf";
import { getScoreMeta } from "@/lib/ats";
import type { Analysis } from "@/types";

// Professional, multi-page PDF report for a resume analysis.
// Runs client-side (jsPDF). Pure layout logic — no React.

const MARGIN = 48;
const LINE = 16;
const BRAND = "AI Career Assistant";

interface Cursor {
  y: number;
  page: number;
}

function rgbForTier(tier: ReturnType<typeof getScoreMeta>["tier"]): [number, number, number] {
  if (tier === "low") return [220, 38, 38];
  if (tier === "medium") return [217, 119, 6];
  return [5, 150, 105];
}

export function generateAnalysisReport(analysis: Analysis): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - MARGIN * 2;
  const cursor: Cursor = { y: 0, page: 1 };

  const ensureSpace = (needed: number) => {
    if (cursor.y + needed > pageHeight - MARGIN) {
      addFooter(doc, cursor.page, pageWidth, pageHeight);
      doc.addPage();
      cursor.page += 1;
      cursor.y = MARGIN;
      addRunningHeader(doc, pageWidth);
    }
  };

  const heading = (text: string) => {
    ensureSpace(LINE * 2.5);
    cursor.y += LINE * 0.5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(17, 24, 39);
    doc.text(text, MARGIN, cursor.y);
    cursor.y += 8;
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(1);
    doc.line(MARGIN, cursor.y, MARGIN + contentWidth, cursor.y);
    cursor.y += LINE;
  };

  const paragraph = (text: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(55, 65, 81);
    const lines = doc.splitTextToSize(text, contentWidth);
    for (const line of lines) {
      ensureSpace(LINE);
      doc.text(line, MARGIN, cursor.y);
      cursor.y += LINE;
    }
  };

  const bullets = (items: string[]) => {
    if (items.length === 0) {
      paragraph("None identified.");
      return;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(55, 65, 81);
    for (const item of items) {
      const lines = doc.splitTextToSize(item, contentWidth - 16);
      lines.forEach((line: string, i: number) => {
        ensureSpace(LINE);
        if (i === 0) {
          doc.setFillColor(99, 102, 241);
          doc.circle(MARGIN + 3, cursor.y - 3, 1.8, "F");
        }
        doc.text(line, MARGIN + 16, cursor.y);
        cursor.y += LINE;
      });
    }
  };

  const chips = (items: string[]) => {
    if (items.length === 0) {
      paragraph("None identified.");
      return;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    let x = MARGIN;
    const chipH = 18;
    const padX = 8;
    for (const item of items) {
      const w = doc.getTextWidth(item) + padX * 2;
      if (x + w > MARGIN + contentWidth) {
        x = MARGIN;
        cursor.y += chipH + 6;
      }
      ensureSpace(chipH + 6);
      doc.setFillColor(243, 244, 246);
      doc.roundedRect(x, cursor.y - chipH + 4, w, chipH, 4, 4, "F");
      doc.setTextColor(55, 65, 81);
      doc.text(item, x + padX, cursor.y - 3);
      x += w + 6;
    }
    cursor.y += chipH;
  };

  // ---- Cover header ----
  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, pageWidth, 96, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(BRAND, MARGIN, 46);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(199, 210, 254);
  doc.text("Resume Analysis Report", MARGIN, 68);
  doc.setFontSize(9);
  doc.setTextColor(156, 163, 175);
  doc.text(
    `Generated ${new Date(analysis.created_at).toLocaleString()}`,
    pageWidth - MARGIN,
    68,
    { align: "right" }
  );
  cursor.y = 130;

  // ---- ATS score band ----
  const meta = getScoreMeta(analysis.ats_score);
  const [r, g, b] = rgbForTier(meta.tier);
  doc.setFillColor(249, 250, 251);
  doc.roundedRect(MARGIN, cursor.y, contentWidth, 72, 8, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(34);
  doc.setTextColor(r, g, b);
  doc.text(`${analysis.ats_score}`, MARGIN + 24, cursor.y + 48);
  doc.setFontSize(12);
  doc.setTextColor(107, 114, 128);
  doc.text("/ 100", MARGIN + 24 + doc.getTextWidth(`${analysis.ats_score}`) + 8, cursor.y + 48);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(r, g, b);
  doc.text(`ATS Score — ${meta.label}`, MARGIN + 150, cursor.y + 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(75, 85, 99);
  doc.text(doc.splitTextToSize(meta.recommendation, contentWidth - 170), MARGIN + 150, cursor.y + 46);
  cursor.y += 72 + LINE;

  // ---- Sections ----
  heading("Feedback");
  bullets(analysis.feedback);

  heading("Missing Skills");
  chips(analysis.missing_skills);

  heading("Suggested Keywords");
  chips(analysis.keywords);

  if (analysis.resume_summary) {
    heading("Resume Summary");
    paragraph(analysis.resume_summary);
  }
  if (analysis.professional_bio) {
    heading("Professional Bio");
    paragraph(analysis.professional_bio);
  }
  if (analysis.linkedin_about) {
    heading("LinkedIn About Section");
    paragraph(analysis.linkedin_about);
  }
  if (analysis.cover_letter) {
    heading("Cover Letter Draft");
    paragraph(analysis.cover_letter);
  }

  addFooter(doc, cursor.page, pageWidth, pageHeight);
  doc.save(`career-report-${analysis.id.slice(0, 8)}.pdf`);
}

function addRunningHeader(doc: jsPDF, pageWidth: number): void {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(156, 163, 175);
  doc.text(BRAND, MARGIN, 28);
  doc.setDrawColor(229, 231, 235);
  doc.line(MARGIN, 36, pageWidth - MARGIN, 36);
}

function addFooter(doc: jsPDF, page: number, pageWidth: number, pageHeight: number): void {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175);
  doc.text(`${BRAND} · Confidential`, MARGIN, pageHeight - 24);
  doc.text(`Page ${page}`, pageWidth - MARGIN, pageHeight - 24, { align: "right" });
}
