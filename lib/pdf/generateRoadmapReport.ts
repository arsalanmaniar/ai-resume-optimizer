import { jsPDF } from "jspdf";
import type { SkillRoadmap } from "@/types";

const MARGIN = 48;
const LINE = 16;
const BRAND = "AI Career Assistant";

export function generateRoadmapReport(roadmap: SkillRoadmap): void {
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
    doc.text(`${BRAND} · Skill Roadmap`, MARGIN, pageHeight - 24);
    doc.text(`Page ${page}`, pageWidth - MARGIN, pageHeight - 24, { align: "right" });
  };
  const ensure = (n: number) => {
    if (y + n > pageHeight - MARGIN) {
      footer();
      doc.addPage();
      page += 1;
      y = MARGIN;
    }
  };
  const text = (
    value: string,
    o: { size?: number; bold?: boolean; color?: [number, number, number]; indent?: number } = {}
  ) => {
    const { size = 10.5, bold = false, color = [55, 65, 81], indent = 0 } = o;
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    for (const line of doc.splitTextToSize(value, contentWidth - indent)) {
      ensure(LINE);
      doc.text(line, MARGIN + indent, y);
      y += LINE;
    }
  };

  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, pageWidth, 96, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(BRAND, MARGIN, 46);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(199, 210, 254);
  doc.text(`Skill Roadmap — ${roadmap.target_role}`, MARGIN, 68);
  y = 130;

  if (roadmap.estimated_weeks) {
    text(`Estimated completion: ~${roadmap.estimated_weeks} weeks`, {
      size: 9.5,
      color: [107, 114, 128],
    });
    y += 4;
  }
  if (roadmap.current_assessment) {
    text("Current Assessment", { size: 13, bold: true, color: [17, 24, 39] });
    text(roadmap.current_assessment);
    y += LINE * 0.4;
  }
  if (roadmap.skill_gaps.length > 0) {
    text("Skill Gaps", { size: 13, bold: true, color: [17, 24, 39] });
    text(roadmap.skill_gaps.join(", "));
    y += LINE * 0.4;
  }

  text("Learning Plan", { size: 13, bold: true, color: [17, 24, 39] });
  roadmap.stages.forEach((stage, i) => {
    ensure(LINE * 2);
    text(`${i + 1}. ${stage.title}  (${stage.duration})`, {
      bold: true,
      color: [17, 24, 39],
    });
    if (stage.focus_skills.length > 0) {
      text(`Focus: ${stage.focus_skills.join(", ")}`, { size: 9.5, color: [107, 114, 128], indent: 8 });
    }
    stage.milestones.forEach((m) =>
      text(`${m.completed ? "[x]" : "[ ]"} ${m.label}`, { indent: 8 })
    );
    y += LINE * 0.3;
  });

  if (roadmap.resources.length > 0) {
    text("Recommended Resources", { size: 13, bold: true, color: [17, 24, 39] });
    roadmap.resources.forEach((r) =>
      text(`• ${r.name}${r.type ? ` (${r.type})` : ""}${r.url ? ` — ${r.url}` : ""}`, { indent: 8 })
    );
  }

  footer();
  doc.save(`skill-roadmap-${roadmap.id.slice(0, 8)}.pdf`);
}
