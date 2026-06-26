import OpenAI from "openai";
import type {
  DemandLevel,
  ExperienceLevel,
  InterviewPrepResult,
  InterviewQuestion,
  JobMatchResult,
  JobRecommendation,
  JobRecommendationResult,
  QuestionCategory,
  QuestionDifficulty,
  ResumeAnalysisResult,
  RoadmapMilestone,
  RoadmapResource,
  RoadmapStage,
  SkillGap,
  SkillRoadmapResult,
} from "@/types";

// ---------------------------------------------------------------------
// OpenRouter client + AI helpers
// ---------------------------------------------------------------------

const MODEL = process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";
const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

function getClient(): OpenAI {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey.includes("placeholder")) {
    throw new Error(
      "OPENROUTER_API_KEY is missing or a placeholder. Set a real key in .env.local."
    );
  }
  return new OpenAI({
    baseURL: OPENROUTER_BASE_URL,
    apiKey,
    defaultHeaders: {
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      "X-Title": "AI Career Assistant",
    },
  });
}

/** Calls the model expecting a JSON object back, and parses it defensively. */
async function callJson(system: string, user: string): Promise<unknown> {
  const client = getClient();
  const completion = await client.chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: { type: "json_object" },
    temperature: 0.4,
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error("Empty response from the AI model.");
  }

  try {
    return JSON.parse(content);
  } catch {
    // Some models wrap JSON in prose or code fences; extract the first object.
    const match = content.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error("The AI model did not return valid JSON.");
  }
}

// ---------------------------------------------------------------------
// Coercion helpers — never trust the model's exact shape.
// ---------------------------------------------------------------------
function clampScore(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => (typeof v === "string" ? v : v == null ? "" : String(v)))
    .map((s) => s.trim())
    .filter(Boolean);
}

function toStr(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toSkillGaps(value: unknown): SkillGap[] {
  if (!Array.isArray(value)) return [];
  const allowed: SkillGap["importance"][] = ["high", "medium", "low"];
  return value
    .map((item): SkillGap | null => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const skill = toStr(obj.skill);
      if (!skill) return null;
      const importanceRaw = toStr(obj.importance).toLowerCase();
      const importance = (allowed as string[]).includes(importanceRaw)
        ? (importanceRaw as SkillGap["importance"])
        : "medium";
      return { skill, importance, suggestion: toStr(obj.suggestion) };
    })
    .filter((g): g is SkillGap => g !== null);
}

// ---------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------

const ANALYSIS_SYSTEM =
  "You are an expert resume analyst, ATS specialist, and professional career coach. " +
  "You always respond with a single valid JSON object and nothing else.";

/**
 * Full resume analysis: ATS score, feedback, missing skills, keywords,
 * professional bio, resume summary, cover letter draft, LinkedIn About.
 */
export async function analyzeResume(
  resumeText: string
): Promise<ResumeAnalysisResult> {
  const prompt = `Analyze the resume below and return a JSON object with EXACTLY these keys:

- "ats_score": integer 0-100 estimating ATS (Applicant Tracking System) compatibility.
- "feedback": array of 4-8 specific, actionable strings (strengths and weaknesses).
- "missing_skills": array of skills the candidate should add or develop to be more competitive.
- "keywords": array of ATS/industry keywords that are missing or should be emphasized.
- "professional_bio": a concise 2-3 sentence professional bio written in the first person.
- "resume_summary": a strong 3-4 sentence resume summary/objective tailored to the candidate.
- "cover_letter": a complete, professional cover letter draft (250-350 words) the candidate can adapt.
- "linkedin_about": an engaging first-person LinkedIn "About" section (120-200 words).

Resume:
"""
${resumeText}
"""`;

  const data = (await callJson(ANALYSIS_SYSTEM, prompt)) as Record<string, unknown>;

  return {
    ats_score: clampScore(data.ats_score ?? data.score),
    feedback: toStringArray(data.feedback),
    missing_skills: toStringArray(data.missing_skills),
    keywords: toStringArray(data.keywords),
    professional_bio: toStr(data.professional_bio),
    resume_summary: toStr(data.resume_summary),
    cover_letter: toStr(data.cover_letter),
    linkedin_about: toStr(data.linkedin_about),
  };
}

const MATCH_SYSTEM =
  "You are an expert technical recruiter and ATS specialist. " +
  "You compare resumes against job descriptions objectively and always respond " +
  "with a single valid JSON object and nothing else.";

/**
 * Match a resume against a job description: match score, matched/missing
 * skills, prioritized skill-gap analysis, and recommendations.
 */
export async function matchJobDescription(
  resumeText: string,
  jobDescription: string
): Promise<JobMatchResult> {
  const prompt = `Compare the RESUME against the JOB DESCRIPTION and return a JSON object with EXACTLY these keys:

- "match_score": integer 0-100 indicating how well the resume matches the job.
- "matched_skills": array of skills/requirements present in BOTH the resume and the job description.
- "missing_skills": array of skills/requirements the job wants that are absent from the resume.
- "skill_gaps": array of objects, each { "skill": string, "importance": "high"|"medium"|"low", "suggestion": string } describing how to close each important gap.
- "recommendations": array of 3-6 concrete, prioritized actions to improve the match.
- "summary": a 2-3 sentence overall assessment of fit.

RESUME:
"""
${resumeText}
"""

JOB DESCRIPTION:
"""
${jobDescription}
"""`;

  const data = (await callJson(MATCH_SYSTEM, prompt)) as Record<string, unknown>;

  return {
    match_score: clampScore(data.match_score ?? data.score),
    matched_skills: toStringArray(data.matched_skills),
    missing_skills: toStringArray(data.missing_skills),
    skill_gaps: toSkillGaps(data.skill_gaps),
    recommendations: toStringArray(data.recommendations),
    summary: toStr(data.summary),
  };
}

// ---------------------------------------------------------------------
// Interview preparation (Feature 7)
// ---------------------------------------------------------------------

const INTERVIEW_DIFFICULTIES: QuestionDifficulty[] = ["Easy", "Medium", "Hard"];
const INTERVIEW_CATEGORIES: QuestionCategory[] = ["Technical", "Behavioral", "HR", "Scenario"];

function toDifficulty(value: unknown): QuestionDifficulty {
  const v = toStr(value).toLowerCase();
  return (
    INTERVIEW_DIFFICULTIES.find((d) => d.toLowerCase() === v) ?? "Medium"
  );
}

function toCategory(value: unknown): QuestionCategory {
  const v = toStr(value).toLowerCase();
  return (
    INTERVIEW_CATEGORIES.find((c) => c.toLowerCase() === v) ?? "Technical"
  );
}

function toInterviewQuestions(value: unknown): InterviewQuestion[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item): InterviewQuestion | null => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const question = toStr(obj.question);
      if (!question) return null;
      return {
        category: toCategory(obj.category),
        question,
        ideal_answer: toStr(obj.ideal_answer ?? obj.answer),
        difficulty: toDifficulty(obj.difficulty),
        follow_ups: toStringArray(obj.follow_ups ?? obj.followups),
      };
    })
    .filter((q): q is InterviewQuestion => q !== null);
}

const INTERVIEW_SYSTEM =
  "You are an expert technical interviewer and career coach. You always respond " +
  "with a single valid JSON object and nothing else.";

export async function generateInterviewPrep(
  jobTitle: string,
  experienceLevel: ExperienceLevel,
  companyName?: string
): Promise<InterviewPrepResult> {
  const prompt = `Generate a realistic interview preparation pack for this role.

Role: ${jobTitle}
Experience level: ${experienceLevel}
${companyName ? `Company: ${companyName}` : ""}

Return a JSON object with EXACTLY these keys:
- "questions": an array of 20-25 objects, each:
    { "category": "Technical" | "Behavioral" | "HR" | "Scenario",
      "question": string,
      "ideal_answer": a strong model answer (3-6 sentences),
      "difficulty": "Easy" | "Medium" | "Hard",
      "follow_ups": array of 1-3 likely follow-up questions }
  Include a balanced mix across all four categories appropriate to the level.
- "tips": array of 5-8 concise, actionable interview tips for this role.`;

  const data = (await callJson(INTERVIEW_SYSTEM, prompt)) as Record<string, unknown>;
  return {
    questions: toInterviewQuestions(data.questions),
    tips: toStringArray(data.tips),
  };
}

// ---------------------------------------------------------------------
// Job recommendations (Feature 8)
// ---------------------------------------------------------------------

const DEMAND_LEVELS: DemandLevel[] = ["High", "Medium", "Low"];

function toDemandLevel(value: unknown): DemandLevel {
  const v = toStr(value).toLowerCase();
  return DEMAND_LEVELS.find((d) => d.toLowerCase() === v) ?? "Medium";
}

function toJobRecommendations(value: unknown): JobRecommendation[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item): JobRecommendation | null => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const title = toStr(obj.title);
      if (!title) return null;
      return {
        title,
        match_percentage: clampScore(obj.match_percentage ?? obj.match),
        career_path: toStr(obj.career_path),
        required_skills: toStringArray(obj.required_skills ?? obj.skills),
        salary_range: toStr(obj.salary_range ?? obj.salary),
        demand_level: toDemandLevel(obj.demand_level ?? obj.demand),
        next_steps: toStringArray(obj.next_steps),
      };
    })
    .filter((r): r is JobRecommendation => r !== null);
}

const RECO_SYSTEM =
  "You are an expert career advisor and labor-market analyst. You always respond " +
  "with a single valid JSON object and nothing else.";

export async function generateJobRecommendations(
  resumeText: string
): Promise<JobRecommendationResult> {
  const prompt = `Based on the resume below, recommend suitable career options.

Return a JSON object with EXACTLY these keys:
- "recommendations": an array of 5-8 objects, each:
    { "title": job title,
      "match_percentage": integer 0-100 (fit vs the resume),
      "career_path": a short progression path (e.g. "Junior -> Mid -> Senior -> Lead"),
      "required_skills": array of key skills for the role,
      "salary_range": realistic annual range as a string (e.g. "$90k - $130k"),
      "demand_level": "High" | "Medium" | "Low",
      "next_steps": array of 2-4 concrete actions to become a strong candidate }
  Order by match_percentage descending.
- "summary": a 2-3 sentence overview of the candidate's strongest direction.

Resume:
"""
${resumeText}
"""`;

  const data = (await callJson(RECO_SYSTEM, prompt)) as Record<string, unknown>;
  return {
    recommendations: toJobRecommendations(data.recommendations),
    summary: toStr(data.summary),
  };
}

// ---------------------------------------------------------------------
// Skill roadmap (Feature 2)
// ---------------------------------------------------------------------

function toMilestones(value: unknown): RoadmapMilestone[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v): RoadmapMilestone | null => {
      if (typeof v === "string") {
        const label = v.trim();
        return label ? { label, completed: false } : null;
      }
      if (v && typeof v === "object") {
        const label = toStr((v as Record<string, unknown>).label);
        return label ? { label, completed: false } : null;
      }
      return null;
    })
    .filter((m): m is RoadmapMilestone => m !== null);
}

function toStages(value: unknown): RoadmapStage[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item, i): RoadmapStage | null => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const title = toStr(obj.title) || `Stage ${i + 1}`;
      return {
        title,
        duration: toStr(obj.duration) || `Stage ${i + 1}`,
        focus_skills: toStringArray(obj.focus_skills ?? obj.skills),
        milestones: toMilestones(obj.milestones),
      };
    })
    .filter((s): s is RoadmapStage => s !== null);
}

function toResources(value: unknown): RoadmapResource[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item): RoadmapResource | null => {
      if (typeof item === "string") {
        const name = item.trim();
        return name ? { name, type: "Resource", url: "" } : null;
      }
      if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        const name = toStr(obj.name ?? obj.title);
        if (!name) return null;
        return { name, type: toStr(obj.type) || "Resource", url: toStr(obj.url) };
      }
      return null;
    })
    .filter((r): r is RoadmapResource => r !== null);
}

const ROADMAP_SYSTEM =
  "You are an expert career mentor and learning-path designer. You always respond " +
  "with a single valid JSON object and nothing else.";

export async function generateSkillRoadmap(
  resumeText: string,
  targetRole: string
): Promise<SkillRoadmapResult> {
  const prompt = `Create a personalized learning roadmap for the candidate to become a "${targetRole}".

Return a JSON object with EXACTLY these keys:
- "current_assessment": 2-3 sentences assessing the candidate's current readiness for the target role.
- "skill_gaps": array of the key missing skills to acquire.
- "stages": array of 3-6 ordered learning stages, each:
    { "title": stage name,
      "duration": time span (e.g. "Weeks 1-3"),
      "focus_skills": array of skills covered in this stage,
      "milestones": array of 2-4 concrete milestone strings }
  Order the stages as a sensible learning sequence.
- "resources": array of 4-8 recommended resources, each:
    { "name": resource name, "type": "Course"|"Book"|"Docs"|"Practice"|"Community", "url": a URL or empty string }
- "career_progression": array describing the role progression (e.g. ["Junior ${targetRole}","${targetRole}","Senior ${targetRole}","Lead"]).
- "estimated_weeks": integer total estimated weeks to complete the roadmap.
- "summary": a 2-3 sentence motivating overview.

Resume:
"""
${resumeText}
"""`;

  const data = (await callJson(ROADMAP_SYSTEM, prompt)) as Record<string, unknown>;
  const weeksRaw = Number(data.estimated_weeks);
  return {
    current_assessment: toStr(data.current_assessment),
    skill_gaps: toStringArray(data.skill_gaps),
    stages: toStages(data.stages),
    resources: toResources(data.resources),
    career_progression: toStringArray(data.career_progression),
    estimated_weeks: Number.isFinite(weeksRaw) ? Math.max(0, Math.round(weeksRaw)) : 0,
    summary: toStr(data.summary),
  };
}
