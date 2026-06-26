// =====================================================================
// Shared types for the AI Career Assistant
// =====================================================================

export type DocumentSource = "upload" | "manual";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

// ---------------------------------------------------------------------
// Resume documents
// ---------------------------------------------------------------------
export interface ResumeDocument {
  id: string;
  user_id: string;
  source: DocumentSource;
  file_name: string | null;
  file_type: string | null;
  file_size: number | null;
  content: string;
  created_at: string;
}

/** Result of extracting text from an uploaded file (server -> client). */
export interface ExtractedDocument {
  text: string;
  fileName: string;
  fileType: string;
  fileSize: number;
}

// ---------------------------------------------------------------------
// AI analysis
// ---------------------------------------------------------------------

/** Raw structured output returned by the analysis model. */
export interface ResumeAnalysisResult {
  ats_score: number;
  feedback: string[];
  missing_skills: string[];
  keywords: string[];
  professional_bio: string;
  resume_summary: string;
  cover_letter: string;
  linkedin_about: string;
}

/** Persisted analysis row (DB shape). */
export interface Analysis extends ResumeAnalysisResult {
  id: string;
  user_id: string;
  document_id: string | null;
  resume_text: string;
  created_at: string;
}

// ---------------------------------------------------------------------
// Job description matching
// ---------------------------------------------------------------------
export interface SkillGap {
  skill: string;
  importance: "high" | "medium" | "low";
  suggestion: string;
}

/** Raw structured output returned by the matching model. */
export interface JobMatchResult {
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  skill_gaps: SkillGap[];
  recommendations: string[];
  summary: string;
}

/** Persisted job match row (DB shape). */
export interface JobMatch extends JobMatchResult {
  id: string;
  user_id: string;
  document_id: string | null;
  resume_text: string;
  job_description: string;
  created_at: string;
}

// ---------------------------------------------------------------------
// API request/response contracts
// ---------------------------------------------------------------------
export interface AnalyzeRequest {
  text: string;
  source?: DocumentSource;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
}

export interface MatchRequest extends AnalyzeRequest {
  jobDescription: string;
}

export interface ApiError {
  error: string;
}

// ---------------------------------------------------------------------
// Plans & usage (Feature 11)
// ---------------------------------------------------------------------
export type PlanId = "free" | "pro";

/** Metered features that count against plan limits. */
export type UsageFeature =
  | "analyses"
  | "job_matches"
  | "interview_sessions"
  | "skill_roadmaps";

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  price_cents: number;
  limit_analyses: number | null;
  limit_job_matches: number | null;
  limit_interview_sessions: number | null;
  limit_skill_roadmaps: number | null;
  features: string[];
}

export interface UsageStatus {
  feature: UsageFeature;
  plan: PlanId;
  used: number;
  /** null = unlimited. */
  limit: number | null;
  allowed: boolean;
  remaining: number | null;
}

// ---------------------------------------------------------------------
// Interview preparation (Feature 7)
// ---------------------------------------------------------------------
export type ExperienceLevel = "entry" | "mid" | "senior" | "lead";
export type QuestionDifficulty = "Easy" | "Medium" | "Hard";
export type QuestionCategory = "Technical" | "Behavioral" | "HR" | "Scenario";

export interface InterviewQuestion {
  category: QuestionCategory;
  question: string;
  ideal_answer: string;
  difficulty: QuestionDifficulty;
  follow_ups: string[];
}

export interface InterviewPrepResult {
  questions: InterviewQuestion[];
  tips: string[];
}

export interface InterviewSession extends InterviewPrepResult {
  id: string;
  user_id: string;
  job_title: string;
  company_name: string | null;
  experience_level: ExperienceLevel;
  created_at: string;
  updated_at: string;
}

export interface InterviewRequest {
  jobTitle: string;
  companyName?: string;
  experienceLevel: ExperienceLevel;
}

// ---------------------------------------------------------------------
// Job recommendations (Feature 8)
// ---------------------------------------------------------------------
export type DemandLevel = "High" | "Medium" | "Low";

export interface JobRecommendation {
  title: string;
  match_percentage: number;
  career_path: string;
  required_skills: string[];
  salary_range: string;
  demand_level: DemandLevel;
  next_steps: string[];
}

export interface JobRecommendationResult {
  recommendations: JobRecommendation[];
  summary: string;
}

export interface JobRecommendationSet extends JobRecommendationResult {
  id: string;
  user_id: string;
  document_id: string | null;
  resume_text: string;
  created_at: string;
  updated_at: string;
}

// ---------------------------------------------------------------------
// Skill roadmap (Feature 2)
// ---------------------------------------------------------------------
export interface RoadmapMilestone {
  label: string;
  completed: boolean;
}

export interface RoadmapStage {
  title: string;
  duration: string;
  focus_skills: string[];
  milestones: RoadmapMilestone[];
}

export interface RoadmapResource {
  name: string;
  type: string;
  url: string;
}

export interface SkillRoadmapResult {
  current_assessment: string;
  skill_gaps: string[];
  stages: RoadmapStage[];
  resources: RoadmapResource[];
  career_progression: string[];
  estimated_weeks: number;
  summary: string;
}

export interface SkillRoadmap extends SkillRoadmapResult {
  id: string;
  user_id: string;
  document_id: string | null;
  target_role: string;
  resume_text: string;
  created_at: string;
  updated_at: string;
}

export interface RoadmapRequest extends AnalyzeRequest {
  targetRole: string;
}
