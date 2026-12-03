import { initialData } from "../data/initialData";

export interface WorkExperienceItem {
    id: string;
    position: string;
    company: string;
    duration: string;
    location: string;
    roleType: string;
    responsibilities: string[];
}

export interface ProjectItem {
    id: string;
    position: string;
    company: string;
    duration: string;
    location: string;
    roleType: string;
    responsibilities: string[];
    linkName: string;
    linkUrl: string;
}

export interface LeadershipItem {
    id: string;
    title: string;
    organization: string;
    /** Second line on the LEFT, opposite the dates. Work experience puts the
     *  position here; leadership had nothing, which left an obvious hole beside
     *  a two-line date column. Free text, so it can hold a role, a chapter, a
     *  team, or anything else worth saying. Renders only when non-empty. */
    subtitle?: string;
    /** More subtitle lines under the same role. Together with `subtitle` they show
     *  as bullets, full width. See utils/leadershipSubtitles.ts. */
    extraSubtitles?: string[];
    /** Right-hand column, mirroring work experience. Both optional so resumes
     *  saved before these fields existed still typecheck, and both render only
     *  when non-empty — a leadership entry with no dates shows nothing on the
     *  right rather than an empty gap. */
    location?: string;
    duration?: string;
}

export interface EducationItem {
    id: string;
    institution: string;
    location: string;
    degree: string;
    field: string;
    duration: string;
    additionalInfo: string;
}

export interface SkillCategory {
    id: string;
    category: string;
    skills: string;
}

/** Single entry for scalable profile links (e.g. LeetCode, personal site). */
export interface ProfileLink {
    id: string;
    label: string;
    url: string;
}

export interface PersonalInfo {
    name: string;
    title: string;
    phone: string;
    email: string;
    location: string;
    linkedin: string;
    portfolio: string;
    github: string;
    publications: string;
    /** Additional profile links (LeetCode, etc.) – scalable, do not change existing fields. */
    profileLinks?: ProfileLink[];
}

export interface PublicationItem{
    id: string;
    details: string;
}

/** Operator-defined free-form section (name + plain text). Rendered verbatim
 *  in previews and the PDF; NEVER sent to / returned by AI optimization.
 *  Ordering uses sectionOrder entries of the form `custom:<id>`. */
export interface CustomSectionItem {
    id: string;
    title: string;
    content: string;
    enabled: boolean;
}

export interface ResumeData {
    personalInfo: PersonalInfo;
    summary: string;
    workExperience: WorkExperienceItem[];
    projects: ProjectItem[];
    leadership: LeadershipItem[];
    skills: SkillCategory[];
    education: EducationItem[];
    publications: PublicationItem[];
    /** Medical-resume-only plain text section (e.g. "Oncology • Neuroscience ...").
     *  Optional so resumes saved before this field existed still typecheck.
     *  Never sent to / returned by AI optimization. */
    therapeuticAreas?: string;
    /** Operator-defined extra sections; optional for pre-existing resumes. */
    customSections?: CustomSectionItem[];

}

export type ResumeDataType = typeof initialData;