// Every exam fact lives here. Change it once and the whole site follows.
// scripts/check-questions.mjs also reads this file, so keep it free of imports.

export type Level = "Understand" | "Apply" | "Analyze" | "Evaluate";

export type Course = { slug: string; name: string };

export type Programme = {
  id: string;
  name: string;
  /** Slugs of the three Domain Core courses. */
  domain: [string, string, string];
};

export const EXAM = {
  /** Tentative first test day, as a calendar date in Pakistan. */
  testDate: "2027-01-23",
  testDateTentative: true,
  timeZone: "Asia/Karachi",
  partA: {
    questions: 60,
    minutes: 120,
    optionsPerQuestion: 4,
    negativeMarking: false,
    coreShare: 0.75,
    domainShare: 0.25,
    levelShare: {
      Understand: 0.25,
      Apply: 0.3,
      Analyze: 0.25,
      Evaluate: 0.2,
    } satisfies Record<Level, number>,
  },
  partB: {
    minutes: 30,
    marks: 100,
    minWords: 300,
    maxWords: 600,
  },
};

export const CORE_COURSES: Course[] = [
  { slug: "programming-fundamentals", name: "Programming Fundamentals" },
  { slug: "object-oriented-programming", name: "Object Oriented Programming" },
  { slug: "database-systems", name: "Database Systems" },
  { slug: "data-structures", name: "Data Structures" },
  { slug: "information-security", name: "Information Security" },
  { slug: "artificial-intelligence", name: "Artificial Intelligence" },
  { slug: "computer-networks", name: "Computer Networks" },
  { slug: "software-engineering", name: "Software Engineering" },
  { slug: "operating-systems", name: "Operating Systems" },
  { slug: "analysis-of-algorithms", name: "Analysis of Algorithms" },
];

export const DOMAIN_COURSES: Course[] = [
  { slug: "theory-of-automata-and-formal-languages", name: "Theory of Automata and Formal Languages" },
  { slug: "computer-architecture", name: "Computer Architecture" },
  { slug: "parallel-and-distributed-computing", name: "Parallel and Distributed Computing" },
  { slug: "software-construction-and-development", name: "Software Construction and Development" },
  { slug: "software-quality-engineering", name: "Software Quality Engineering" },
  { slug: "software-requirement-engineering", name: "Software Requirement Engineering" },
  { slug: "machine-learning", name: "Machine Learning" },
  { slug: "artificial-neural-networks-and-deep-learning", name: "Artificial Neural Networks and Deep Learning" },
  { slug: "natural-language-processing", name: "Natural Language Processing" },
  { slug: "data-mining", name: "Data Mining" },
  { slug: "data-visualization", name: "Data Visualization" },
  { slug: "big-data-analytics", name: "Big Data Analytics" },
  { slug: "network-security", name: "Network Security" },
  { slug: "secure-software-design-and-development", name: "Secure Software Design and Development" },
  { slug: "digital-forensics", name: "Digital Forensics" },
  { slug: "web-technologies", name: "Web Technologies" },
  { slug: "db-administration-and-management", name: "DB Administration and Management" },
  { slug: "system-and-network-administration", name: "System and Network Administration" },
  { slug: "digital-logic-design", name: "Digital Logic Design" },
  { slug: "signals-and-systems", name: "Signals and Systems" },
  { slug: "system-analysis", name: "System Analysis" },
  { slug: "enterprise-resource-planning-systems", name: "Enterprise Resource Planning Systems" },
  { slug: "management-of-information-systems", name: "Management of Information Systems" },
  { slug: "evolutionary-biology", name: "Evolutionary Biology" },
  { slug: "intro-to-bioinformatics-and-computational-biology", name: "Intro to Bioinformatics and Computational Biology" },
  { slug: "fundamentals-of-genetics", name: "Fundamentals of Genetics" },
  { slug: "mobile-multimedia", name: "Mobile Multimedia" },
  { slug: "game-design-and-development", name: "Game Design and Development" },
  { slug: "video-production-techniques", name: "Video Production Techniques" },
];

export const PROGRAMMES: Programme[] = [
  {
    id: "bs-computer-science",
    name: "BS Computer Science",
    domain: ["theory-of-automata-and-formal-languages", "computer-architecture", "parallel-and-distributed-computing"],
  },
  {
    id: "bs-software-engineering",
    name: "BS Software Engineering",
    domain: ["software-construction-and-development", "software-quality-engineering", "software-requirement-engineering"],
  },
  {
    id: "bs-artificial-intelligence",
    name: "BS Artificial Intelligence",
    domain: ["machine-learning", "artificial-neural-networks-and-deep-learning", "natural-language-processing"],
  },
  {
    id: "bs-data-science",
    name: "BS Data Science",
    domain: ["data-mining", "data-visualization", "big-data-analytics"],
  },
  {
    id: "bs-cyber-security",
    name: "BS Cyber Security",
    domain: ["network-security", "secure-software-design-and-development", "digital-forensics"],
  },
  {
    id: "bs-information-technology",
    name: "BS Information Technology",
    domain: ["web-technologies", "db-administration-and-management", "system-and-network-administration"],
  },
  {
    id: "bs-computer-engineering",
    name: "BS Computer Engineering",
    domain: ["digital-logic-design", "computer-architecture", "signals-and-systems"],
  },
  {
    id: "bs-information-systems",
    name: "BS Information Systems",
    domain: ["system-analysis", "enterprise-resource-planning-systems", "management-of-information-systems"],
  },
  {
    id: "bs-bioinformatics",
    name: "BS Bioinformatics",
    domain: ["evolutionary-biology", "intro-to-bioinformatics-and-computational-biology", "fundamentals-of-genetics"],
  },
  {
    id: "bs-multimedia-and-gaming",
    name: "BS Multimedia and Gaming",
    domain: ["mobile-multimedia", "game-design-and-development", "video-production-techniques"],
  },
];

export const ALL_COURSES: Course[] = [...CORE_COURSES, ...DOMAIN_COURSES];

export function getProgramme(id: string): Programme | undefined {
  return PROGRAMMES.find((programme) => programme.id === id);
}

export function getDomainCourses(programmeId: string): Course[] {
  const domain: string[] = getProgramme(programmeId)?.domain ?? [];
  return DOMAIN_COURSES.filter((course) => domain.includes(course.slug));
}

/** The 13 courses a student of this programme is tested on. */
export function getStudentCourses(programmeId: string): Course[] {
  return [...CORE_COURSES, ...getDomainCourses(programmeId)];
}

export function courseName(slug: string): string {
  return ALL_COURSES.find((course) => course.slug === slug)?.name ?? slug;
}

export function isCore(slug: string): boolean {
  return CORE_COURSES.some((course) => course.slug === slug);
}
