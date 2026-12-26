# NSCT Prep

A free practice website for Pakistani computing students preparing for HEC's National Skill Competency
Test (NSCT) 2027. No login, database or API keys. Each student's progress is saved only in their own browser.

Independent practice platform. Not affiliated with or endorsed by HEC. The questions are practice content,
not real HEC questions.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run dev` | Checks the questions, then starts the site for development |
| `npm run check` | Checks the questions and scenarios, and updates the counts |
| `npm run lint` | Checks the code style |
| `npm run build` | Checks the questions, then builds the site for the web |

## Add questions

1. Open the course file in `public/questions/`, such as `data-structures.json`. If the course has no file yet,
   create one that contains `[]`. The file name must be the course `slug` from `src/config/exam.ts`.
2. Add your questions at the end of the list, and continue the numbering of the ids.
3. Run `npm run check`. If something is wrong, it names the file and the question.
4. Commit the question file and `public/questions/manifest.json`, then push.

The site reads its question counts from `manifest.json`. The check writes that file, so do not edit it by hand.

### Question format

```json
{
  "id": "data-structures-001",
  "topic": "Stacks",
  "question": "Which structure best supports the Undo feature in a text editor?",
  "code": null,
  "codeLanguage": null,
  "options": ["Stack", "Queue", "Hash table", "Binary tree"],
  "correctIndex": 0,
  "level": "Apply",
  "difficulty": "Easy",
  "explanationEn": "Undo reverses the most recent action first, which matches the Last In, First Out order of a stack. A queue would reverse the oldest action first.",
  "explanationUr": "Undo sab se recent action ko pehle reverse karta hai, jo stack ke Last In, First Out order se match karta hai. Queue sab se purane action ko pehle reverse karti.",
  "reviewed": false
}
```

| Field | Rule |
|---|---|
| `id` | The course slug, a dash and at least 3 digits. Never reuse or change an id, because saved progress depends on it |
| `code` | The program text, with `\n` for a new line, or `null` |
| `codeLanguage` | `C`, `C++`, `Java`, `Python` or `SQL`, or `null` when there is no code |
| `options` | Four different texts. They are shuffled on screen |
| `correctIndex` | Position of the right option: 0, 1, 2 or 3 |
| `level` | `Understand`, `Apply`, `Analyze` or `Evaluate` |
| `difficulty` | `Easy`, `Medium` or `Hard` |
| `reviewed` | `false` until a person has checked the question. Only a human changes it to `true` |

Good questions have one clearly correct answer, believable wrong options of similar length, and explanations that
name an option by its content, never by its letter. Run every program and query before you add it.

The full mock opens for a programme when each of its 13 courses has at least 5 questions.

## Theory

The Theory section holds ten books of study notes as text, in `src/content/theory/`. Each file is one book with its
chapters, quiz questions, revision sheet and book test. Every chapter is its own page, built ahead of time.

- To correct something, edit the text in the file, run `npm run check`, commit and push.
- In the text, `**word**` makes a term bold and a pair of backticks marks code.
- Do not change a `slug`, because the page address and the saved reading progress depend on it.
- The quiz questions are separate from the question bank, so they do not change the dashboard.

## Reports from students

Under every explanation, "Report a mistake" opens a filled-in issue in this repository. It contains the question,
not the student's name or answers, and nothing is sent until the student submits it on GitHub.

1. Open the **Issues** tab and find the question by its id.
2. Correct the question file, run `npm run check`, commit and push.
3. Close the issue.

If you move the site to another repository, change the address in `src/config/site.ts`. The repository must be
public and have Issues turned on.

## Daily study plan

The Home page shows a plan for the day, made from the days left, weak courses, old mistakes and unseen questions.
It is made on the first visit of each day in Pakistan and then stays the same. The rules are in `src/lib/plan.ts`:

- A full mock on every seventh day before the test, and 3 days before it.
- Part B on every fourth day. Only light revision on the last day.

## Part B practice check

After a student submits a prompt, `src/lib/evaluate.ts` checks it in the browser for clarity, context, specificity,
instruction quality and expected output. The criteria, points, patterns and feedback texts are in
`src/config/practice.ts`. It finds words and structure only, so it is a practice aid and never an HEC score.
The student can also mark the prompt with the Part B rubric. The two totals are never mixed.

## Part B scenarios

They are in `public/scenarios.json`. Each has an `id`, `title`, `situation`, `details`, `constraints`, `task`,
`missing` (information the student should have asked for), `sampleAnswer` (300 to 600 words), `whyEn` and `whyUr`.
`npm run check` checks these too.

## Change exam facts

Test date, question count, time, weights, courses, programmes, and the Part B rubric and bands are all in
`src/config/exam.ts`.

## Put it online

1. Sign in to [vercel.com](https://vercel.com) with GitHub, add a new project and import this repository.
2. Leave every setting at its default and deploy. No environment variables are needed.

Every later push to the main branch is published automatically. If a build fails, the previous version stays online.

## Where things are

| Folder | Contents |
|---|---|
| `src/app` | One folder for each page |
| `src/components` | The parts of each page |
| `src/lib` | Choosing questions, scoring, progress and saving. Only `storage.ts` touches localStorage |
| `src/config` | Exam facts and the repository address |
| `public` | Questions and scenarios |
| `scripts` | The question checker |
