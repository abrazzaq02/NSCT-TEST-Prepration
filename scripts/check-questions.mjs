// Checks every question file and the Part B scenarios, and writes public/questions/manifest.json.
// Uses only built-in Node features. Any problem stops the build.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(`Node 22.18 or newer is needed. You have ${process.versions.node}.`);
  process.exit(1);
}
const { ALL_COURSES, EXAM } = await import("../src/config/exam.ts");

const folder =
  process.argv[2] ?? join(fileURLToPath(new URL("..", import.meta.url)), "public", "questions");
const LEVELS = ["Understand", "Apply", "Analyze", "Evaluate"];
const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const LANGUAGES = ["C", "C++", "Java", "Python", "SQL"];
const TEXT_FIELDS = ["id", "topic", "question", "explanationEn", "explanationUr"];

const errors = [];
const seenIds = new Map();
const seenQuestions = new Map();
const counts = Object.fromEntries(ALL_COURSES.map((course) => [course.slug, 0]));
let reviewed = 0;

const isText = (value) => typeof value === "string" && value.trim() !== "";
const squash = (value) => value.toLowerCase().replace(/\s+/g, " ").trim();

function checkQuestion(q, slug, report) {
  for (const field of TEXT_FIELDS) {
    if (!isText(q[field])) report(`"${field}" is missing or empty`);
  }
  if (isText(q.id) && !(q.id.startsWith(`${slug}-`) && /^\d{3,}$/.test(q.id.slice(slug.length + 1)))) {
    report(`"id" must look like ${slug}-001`);
  }

  if (!Array.isArray(q.options) || q.options.length !== 4 || !q.options.every(isText)) {
    report(`"options" must be four non-empty texts`);
  } else {
    // Case matters here: "Dog" and "dog" can be different program outputs.
    if (new Set(q.options.map((option) => option.trim())).size !== 4) {
      report(`"options" must all be different`);
    }
    if (q.options.some((option) => /\b(all|none|both|neither) of (the above|these)\b|\bboth [a-d] and [a-d]\b/i.test(option))) {
      report(`"options" cannot refer to other options, because they are shuffled`);
    }
  }
  if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) {
    report(`"correctIndex" must be a whole number from 0 to 3`);
  }

  if (!LEVELS.includes(q.level)) report(`"level" must be one of ${LEVELS.join(", ")}`);
  if (!DIFFICULTIES.includes(q.difficulty)) report(`"difficulty" must be one of ${DIFFICULTIES.join(", ")}`);
  if (typeof q.reviewed !== "boolean") report(`"reviewed" must be true or false`);

  if (q.code === null) {
    if (q.codeLanguage !== null) report(`"codeLanguage" must be null when "code" is null`);
  } else if (!isText(q.code)) {
    report(`"code" must be text or null`);
  } else if (!LANGUAGES.includes(q.codeLanguage)) {
    report(`"codeLanguage" must be one of ${LANGUAGES.join(", ")}`);
  }

  for (const field of ["explanationEn", "explanationUr"]) {
    if (isText(q[field]) && /\boption [A-D]\b/i.test(q[field])) {
      report(`"${field}" must name the option's content, not its letter`);
    }
  }
}

const files = readdirSync(folder)
  .filter((name) => name.endsWith(".json") && name !== "manifest.json")
  .sort();

for (const file of files) {
  const slug = basename(file, ".json");
  if (!(slug in counts)) {
    errors.push(`${file}: no course in src/config/exam.ts has the slug "${slug}"`);
    continue;
  }

  let questions;
  try {
    questions = JSON.parse(readFileSync(join(folder, file), "utf8"));
  } catch (error) {
    errors.push(`${file}: not valid JSON (${error.message})`);
    continue;
  }
  if (!Array.isArray(questions)) {
    errors.push(`${file}: must contain an array of questions`);
    continue;
  }

  questions.forEach((q, index) => {
    if (q === null || typeof q !== "object" || Array.isArray(q)) {
      errors.push(`${file} > item ${index + 1}: must be a question object`);
      return;
    }
    const label = `${file} > ${isText(q.id) ? q.id : `item ${index + 1} (no id)`}`;
    const report = (message) => errors.push(`${label}: ${message}`);
    checkQuestion(q, slug, report);

    if (isText(q.id)) {
      if (seenIds.has(q.id)) report(`id is already used in ${seenIds.get(q.id)}`);
      else seenIds.set(q.id, file);
    }
    if (isText(q.question)) {
      // "What does this print?" may repeat when the code is different.
      const key = `${squash(q.question)}\n${isText(q.code) ? q.code.trim() : ""}`;
      if (seenQuestions.has(key)) report(`same question as ${seenQuestions.get(key)}`);
      else seenQuestions.set(key, label);
    }
    if (q.reviewed === true) reviewed += 1;
  });
  counts[slug] = questions.length;
}

// Part B scenarios are checked too, except when another folder is given for a trial run.
let scenarioCount = 0;
if (!process.argv[2]) {
  const file = "scenarios.json";
  let scenarios = [];
  try {
    scenarios = JSON.parse(readFileSync(join(folder, "..", file), "utf8"));
    if (!Array.isArray(scenarios)) throw new Error("must contain an array");
  } catch (error) {
    errors.push(`${file}: ${error.message}`);
    scenarios = [];
  }
  const ids = new Set();
  scenarios.forEach((scenario, index) => {
    const report = (message) => errors.push(`${file} > ${scenario?.id ?? `item ${index + 1}`}: ${message}`);
    for (const field of ["id", "title", "situation", "task", "sampleAnswer", "whyEn", "whyUr"]) {
      if (!isText(scenario?.[field])) report(`"${field}" is missing or empty`);
    }
    for (const field of ["details", "constraints", "missing"]) {
      const list = scenario?.[field];
      if (!Array.isArray(list) || list.length === 0 || !list.every(isText)) {
        report(`"${field}" must be a list of texts`);
      }
    }
    if (isText(scenario?.sampleAnswer)) {
      const words = scenario.sampleAnswer.trim().split(/\s+/).length;
      const { minWords, maxWords } = EXAM.partB;
      if (words < minWords || words > maxWords) {
        report(`"sampleAnswer" has ${words} words, but must have ${minWords} to ${maxWords}`);
      }
    }
    if (ids.has(scenario?.id)) report("id is already used");
    ids.add(scenario?.id);
  });
  scenarioCount = scenarios.length;
}

if (errors.length > 0) {
  console.error(`\nQuestion check failed with ${errors.length} problem(s):\n`);
  for (const error of errors) console.error(`  - ${error}`);
  console.error("");
  process.exit(1);
}

const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
writeFileSync(
  join(folder, "manifest.json"),
  `${JSON.stringify({ total, reviewed, courses: counts }, null, 2)}\n`,
);
console.log(`Question check passed: ${total} questions in ${files.length} courses, ${reviewed} reviewed.`);
if (scenarioCount > 0) console.log(`Scenario check passed: ${scenarioCount} Part B scenarios.`);
