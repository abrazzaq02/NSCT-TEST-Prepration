import type { Scenario } from "@/lib/types";

// The automatic practice check for Part B. Change criteria, points, patterns or texts here.
// It finds words and structure only. It cannot judge whether an idea is right, and it is not HEC's marking.

export type Text = { en: string; ur: string };

/** `atLeast` counts different matches, so repeating one word does not help. */
export type Rule =
  | { pattern: RegExp; atLeast: number }
  | { measure: "paragraphs" | "facts" | "constraints"; atLeast: number }
  | { measure: "wordsPerSentence" | "copiedShare"; atMost: number };

export type PracticeCheck = {
  id: string;
  rule: Rule;
  strength: Text;
  mistake: Text;
  suggestion: Text;
  /** Text that repairs the mistake in the improved example, made from the scenario's own facts. */
  addition?: (scenario: Scenario) => string;
};

export type PracticeCriterion = { id: string; name: string; good: Text; weak: Text; checks: PracticeCheck[] };

export const POINTS_PER_PRACTICE_CHECK = 5;
/** Shorter texts are not checked at all. */
export const MIN_WORDS_TO_CHECK = 30;
/** Below this share of different words, a text is mostly repetition. */
export const MIN_WORD_VARIETY = 0.25;
export const REPETITION_LIMIT = 20;
/** Below this share of the scenario's facts, a prompt is probably about something else. */
export const MIN_FACT_SHARE = 0.3;
export const FEW_FACTS_LIMIT = 40;

const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n");

export const PRACTICE_CRITERIA: PracticeCriterion[] = [
  {
    id: "clarity",
    name: "Clarity",
    good: {
      en: "Your prompt is easy to read, and the problem is easy to find.",
      ur: "Aap ka prompt parhne mein asaan hai aur masla aasani se samajh aata hai.",
    },
    weak: {
      en: "A reader has to work to find the problem. Say it directly, and separate the parts of your prompt.",
      ur: "Parhne wale ko masla dhoondna parta hai. Masla seedha likhein aur prompt ke hisse alag alag rakhein.",
    },
    checks: [
      {
        id: "clarity-parts",
        rule: { measure: "paragraphs", atLeast: 3 },
        strength: { en: "You separated your prompt into parts.", ur: "Aap ne prompt ko alag hisson mein likha." },
        mistake: { en: "The prompt is one block of text.", ur: "Prompt aik hi lamba paragraph hai." },
        suggestion: {
          en: "Use separate paragraphs for the context, the problem, the instructions and the output.",
          ur: "Context, problem, instructions aur output ke liye alag paragraphs banayein.",
        },
      },
      {
        id: "clarity-sentences",
        rule: { measure: "wordsPerSentence", atMost: 28 },
        strength: { en: "Your sentences are short enough to follow.", ur: "Aap ke sentences chote aur saaf hain." },
        mistake: { en: "Many sentences are too long.", ur: "Bohat se sentences zyada lambe hain." },
        suggestion: {
          en: "Keep most sentences under 25 words, with one idea in each.",
          ur: "Zyada tar sentences 25 words se kam rakhein, aur har sentence mein aik hi baat likhein.",
        },
      },
      {
        id: "clarity-problem",
        rule: { pattern: /\b(problem|goal|aim|objective|purpose|main question)\b/gi, atLeast: 1 },
        strength: { en: "You named the problem or the goal.", ur: "Aap ne problem ya goal saaf bataya." },
        mistake: { en: "The exact problem or goal is never stated.", ur: "Asal problem ya goal kahin saaf nahi likha." },
        suggestion: {
          en: "Start one short paragraph with \"Problem:\" or \"Goal:\".",
          ur: "Aik chota paragraph \"Problem:\" ya \"Goal:\" se shuru karein.",
        },
        addition: (scenario) => `Problem: ${scenario.title}. Help me solve this one problem, and tell me if any request below does not serve it.`,
      },
      {
        id: "clarity-own-words",
        rule: { measure: "copiedShare", atMost: 0.35 },
        strength: { en: "You used your own words.", ur: "Aap ne apne alfaaz istemal kiye." },
        mistake: { en: "Much of the text is copied from the scenario.", ur: "Text ka bara hissa scenario se copy kiya gaya hai." },
        suggestion: {
          en: "Shorten the facts in your own words, and leave out those that do not change the solution.",
          ur: "Facts ko apne alfaaz mein mukhtasar likhein, aur jo solution par asar na daalein unhein chhor dein.",
        },
      },
    ],
  },
  {
    id: "context",
    name: "Context",
    good: {
      en: "You gave the AI the situation it needs to give a useful answer.",
      ur: "Aap ne AI ko woh situation batayi jo useful jawab ke liye zaroori hai.",
    },
    weak: {
      en: "The AI knows only what you write. Without the facts and limits, it will give general advice.",
      ur: "AI sirf wohi jaanta hai jo aap likhte hain. Facts aur limits ke baghair woh aam sa mashwara dega.",
    },
    checks: [
      {
        id: "context-user",
        rule: {
          pattern: /\b(you are|act as|you will help|users?|staff|team|office|officers?|customers?|teachers?|doctors?|nurses?|farmers?|patients?|students?|parents?)\b/gi,
          atLeast: 2,
        },
        strength: { en: "You said who the help is for.", ur: "Aap ne bataya ke madad kis ke liye hai." },
        mistake: { en: "It is not clear who will use the solution.", ur: "Yeh saaf nahi ke solution kaun use karega." },
        suggestion: {
          en: "Give the AI a role, and name the people who will use its answer.",
          ur: "AI ko aik role dein aur batayein ke jawab kaun log use karenge.",
        },
        addition: () => "You are an experienced computing adviser. The users are the staff and the people described in this situation, so keep the solution easy for them to run.",
      },
      {
        id: "context-facts",
        rule: { measure: "facts", atLeast: 0.38 },
        strength: { en: "You included important facts from the scenario.", ur: "Aap ne scenario ke zaroori facts shamil kiye." },
        mistake: { en: "Important facts from the scenario are missing.", ur: "Scenario ke zaroori facts shamil nahi hain." },
        suggestion: {
          en: "Add the facts that change the solution, such as amounts, data problems and past failures.",
          ur: "Woh facts likhein jo solution badal dete hain, jaise amounts, data ke masle aur purani nakamiyan.",
        },
        addition: (scenario) => `Context:\n${list(scenario.details)}`,
      },
      {
        id: "context-constraints",
        rule: { measure: "constraints", atLeast: 2 },
        strength: { en: "You included the main constraints.", ur: "Aap ne aham constraints shamil kiye." },
        mistake: { en: "The scenario's constraints are not included.", ur: "Scenario ke constraints shamil nahi kiye gaye." },
        suggestion: {
          en: "List the limits on time, money, people and equipment.",
          ur: "Time, paise, logon aur equipment ki limits likhein.",
        },
        addition: (scenario) => `Constraints:\n${list(scenario.constraints)}`,
      },
      {
        id: "context-missing",
        rule: { pattern: /\b(missing|unknown|unclear|not (?:yet )?know|do(?:n't| not) (?:yet )?(?:know|have)|assum\w+|ask me|clarif\w+)\b/gi, atLeast: 1 },
        strength: { en: "You dealt with missing information or assumptions.", ur: "Aap ne missing information ya assumptions ka zikr kiya." },
        mistake: { en: "Missing information is not mentioned.", ur: "Missing information ka zikr nahi hai." },
        suggestion: {
          en: "Say what you do not know, and ask the AI to label its assumptions.",
          ur: "Likhein ke aap ko kya maloom nahi, aur AI se kahein ke apni assumptions par label lagaye.",
        },
        addition: (scenario) =>
          `Missing information:\n${list(scenario.missing)}\nTell me how to find each of these. Until then, state your assumptions clearly and do not invent data.`,
      },
    ],
  },
  {
    id: "specificity",
    name: "Specificity",
    good: {
      en: "You asked for exact things, such as options to compare, measures and tests.",
      ur: "Aap ne exact cheezein maangi, jaise options ka comparison, measures aur tests.",
    },
    weak: {
      en: "General requests get general answers. Ask for options, numbers and a way to test the result.",
      ur: "Aam request ka jawab bhi aam hota hai. Options, numbers aur result test karne ka tareeqa maangein.",
    },
    checks: [
      {
        id: "specificity-options",
        rule: { pattern: /\b(compar\w+|alternatives?|options|approaches|methods|versus|baseline)\b/gi, atLeast: 2 },
        strength: { en: "You asked for different approaches to be compared.", ur: "Aap ne mukhtalif approaches ka comparison maanga." },
        mistake: { en: "Only one solution is asked for, with nothing to compare.", ur: "Sirf aik solution maanga gaya hai, comparison ke liye kuch nahi." },
        suggestion: {
          en: "Ask for two or three approaches and a simple baseline, with reasons for the choice.",
          ur: "Do ya teen approaches aur aik simple baseline maangein, aur choice ki wajah bhi.",
        },
        addition: () => "Compare at least two approaches with a simple baseline, such as the present method. Recommend one, and give your reasons.",
      },
      {
        id: "specificity-measures",
        rule: { pattern: /\b(measur\w+|metrics?|evaluat\w+|accura\w+|success|error rate|false alarms?|recall|precision|average|percent\w*)\b|%/gi, atLeast: 2 },
        strength: { en: "You named ways to measure success.", ur: "Aap ne success measure karne ke tareeqe bataye." },
        mistake: { en: "It is not clear how success will be measured.", ur: "Yeh saaf nahi ke success kaise measure hogi." },
        suggestion: {
          en: "Name two measures that suit the problem, such as waiting time or the share of cases missed.",
          ur: "Do measures likhein jo is problem ke liye theek hon, jaise waiting time ya miss hone wale cases ka hissa.",
        },
        addition: () => "Evaluation: name two or three measures of success that suit this problem, and explain which kind of error is worse and why.",
      },
      {
        id: "specificity-tests",
        rule: { pattern: /\b(test(?:s|ed|ing)?|pilots?|trials?|validat\w+|simulat\w+|past (?:data|records|cases|years))\b/gi, atLeast: 1 },
        strength: { en: "You asked how the solution will be tested.", ur: "Aap ne poocha ke solution kaise test hoga." },
        mistake: { en: "Testing is not mentioned.", ur: "Testing ka zikr nahi hai." },
        suggestion: {
          en: "Ask for a small trial or a test on past data before full use.",
          ur: "Poore use se pehle chota trial ya purane data par test maangein.",
        },
        addition: () => "Explain how to test the solution on past data or in a small pilot before everybody uses it.",
      },
      {
        id: "specificity-numbers",
        rule: { pattern: /\b\d[\d,.]*\b/g, atLeast: 3 },
        strength: { en: "You used exact numbers.", ur: "Aap ne exact numbers istemal kiye." },
        mistake: { en: "There are too few exact numbers.", ur: "Exact numbers bohat kam hain." },
        suggestion: {
          en: "Replace words such as \"many\" or \"soon\" with the numbers from the scenario.",
          ur: "\"Bohat\" ya \"jaldi\" jaise alfaaz ki jagah scenario ke numbers likhein.",
        },
        addition: () => "Use the exact numbers given above in your answer, and mark each number as given, assumed or calculated.",
      },
    ],
  },
  {
    id: "instructions",
    name: "Instruction quality",
    good: {
      en: "You told the AI what to do, in what order, and what to avoid.",
      ur: "Aap ne AI ko bataya ke kya karna hai, kis order mein, aur kis cheez se bachna hai.",
    },
    weak: {
      en: "The AI is not told clearly what to do. Write direct commands, in order, with limits.",
      ur: "AI ko saaf nahi bataya gaya ke kya karna hai. Seedhi commands likhein, order aur limits ke sath.",
    },
    checks: [
      {
        id: "instructions-commands",
        rule: {
          pattern: /\b(compare|explain|list|give|suggest|design|recommend|describe|show|identify|state|propose|create|write|plan|include|estimate|calculate|report|use|mark|finish|say)\b/gi,
          atLeast: 4,
        },
        strength: { en: "You used direct commands.", ur: "Aap ne seedhi commands istemal kin." },
        mistake: { en: "There are too few direct commands.", ur: "Seedhi commands bohat kam hain." },
        suggestion: {
          en: "Begin each request with a verb such as compare, explain, list or recommend.",
          ur: "Har request compare, explain, list ya recommend jaise verb se shuru karein.",
        },
        addition: () => "Explain the design, list the tools it needs, estimate the cost and recommend what to do first.",
      },
      {
        id: "instructions-order",
        rule: { pattern: /^\s*\d+[.)]|\b(first|second|then|next|after that|finally|before designing|step \d)\b/gim, atLeast: 2 },
        strength: { en: "Your requests are in a clear order.", ur: "Aap ki requests saaf order mein hain." },
        mistake: { en: "The requests are not in a clear order.", ur: "Requests kisi saaf order mein nahi hain." },
        suggestion: {
          en: "Number your requests, so the AI does not miss any.",
          ur: "Apni requests ko number dein, taake AI koi request na chhore.",
        },
        addition: () =>
          "Work in this order:\n1. Repeat the problem in two sentences.\n2. List the gaps in the information.\n3. Compare the approaches.\n4. Give the final design and plan.",
      },
      {
        id: "instructions-limits",
        rule: { pattern: /\b(do not|don't|avoid|must|only|never|should not|cannot|at most|no more than)\b/gi, atLeast: 2 },
        strength: { en: "You set limits for the AI.", ur: "Aap ne AI ke liye limits rakhin." },
        mistake: { en: "The AI is not told what to avoid.", ur: "AI ko nahi bataya gaya ke kis cheez se bachna hai." },
        suggestion: {
          en: "Add rules such as \"Do not invent data\" or \"Use only the equipment we have\".",
          ur: "Aise rules likhein: \"Do not invent data\" ya \"Use only the equipment we have\".",
        },
        addition: () => "Do not invent local data. Use only the people, money and equipment listed above. A person must make the final decision.",
      },
      {
        id: "instructions-risks",
        rule: { pattern: /\b(risks?|privacy|private|safe\w*|fair\w*|bias\w*|consent|fail\w*|limitations?|limits?|secur\w+|wrong)\b/gi, atLeast: 2 },
        strength: { en: "You asked about risks, safety or privacy.", ur: "Aap ne risks, safety ya privacy ke baare mein poocha." },
        mistake: { en: "Risks, failures and privacy are not covered.", ur: "Risks, failures aur privacy ka zikr nahi hai." },
        suggestion: {
          en: "Ask what can go wrong, who could be harmed, and how personal data is protected.",
          ur: "Poochein ke kya ghalat ho sakta hai, kis ko nuqsan ho sakta hai, aur personal data kaise mehfooz hoga.",
        },
        addition: () => "Explain the main risks and limitations, what happens when a part of the system fails, and how privacy and fairness are protected.",
      },
    ],
  },
  {
    id: "output",
    name: "Expected output",
    good: {
      en: "You described the answer you want, so you can use it and check it.",
      ur: "Aap ne bataya ke jawab kaisa chahiye, is liye aap usay use aur check kar sakte hain.",
    },
    weak: {
      en: "The AI must guess the form of the answer. Say what to give you, for whom, and how you will check it.",
      ur: "AI ko jawab ki form ka andaza lagana parega. Batayein ke kya dena hai, kis ke liye, aur aap check kaise karenge.",
    },
    checks: [
      {
        id: "output-section",
        rule: { pattern: /\b(outputs?|format|deliverables?|your (?:answer|response|reply)|answer (?:as|in|with)|present (?:it|the)|give me)\b/gi, atLeast: 1 },
        strength: { en: "You described the answer you expect.", ur: "Aap ne expected answer describe kiya." },
        mistake: { en: "The expected answer is not described.", ur: "Expected answer describe nahi kiya gaya." },
        suggestion: {
          en: "End with a paragraph that starts with \"Output:\".",
          ur: "Aakhir mein aik paragraph likhein jo \"Output:\" se shuru ho.",
        },
        addition: () => "Output: give me one complete answer that starts with a summary of five lines.",
      },
      {
        id: "output-forms",
        rule: { pattern: /\b(tables?|lists?|checklists?|bullets?|diagrams?|flowcharts?|data flow|numbered steps|plan|timeline|summary|pseudocode|examples?)\b/gi, atLeast: 2 },
        strength: { en: "You named the forms you want, such as a table or a plan.", ur: "Aap ne forms bataye, jaise table ya plan." },
        mistake: { en: "Useful forms, such as a table or a checklist, are not requested.", ur: "Table ya checklist jaise useful forms nahi maange gaye." },
        suggestion: {
          en: "Ask for a table for comparisons and numbered steps for the plan.",
          ur: "Comparison ke liye table aur plan ke liye numbered steps maangein.",
        },
        addition: () => "Use a table to compare the approaches, numbered steps for the plan and a short list of risks.",
      },
      {
        id: "output-reader",
        rule: { pattern: /\b(simple|plain|non-technical|short|brief|easy|(?:no|without)(?: \w+)? (?:data scientist|jargon|technical)|language|words|page)\b/gi, atLeast: 1 },
        strength: { en: "You set the level or length of the answer.", ur: "Aap ne answer ka level ya length bataya." },
        mistake: { en: "The level and length of the answer are not set.", ur: "Answer ka level aur length nahi batayi gayi." },
        suggestion: {
          en: "Say how long the answer should be, and ask for simple language if the readers are not experts.",
          ur: "Batayein ke answer kitna lamba ho, aur agar parhne wale expert nahi to simple language maangein.",
        },
        addition: () => "Write in simple language for readers who are not experts, and keep the answer under two pages.",
      },
      {
        id: "output-verify",
        rule: { pattern: /\b(checks?|verif\w+|worked example|confirm\w*|recalculat\w+|by hand|sources?|double-check|prove)\b/gi, atLeast: 1 },
        strength: { en: "You asked for a way to check the answer.", ur: "Aap ne answer check karne ka tareeqa maanga." },
        mistake: { en: "There is no way to check whether the AI is right.", ur: "AI sahi hai ya nahi, yeh check karne ka tareeqa nahi hai." },
        suggestion: {
          en: "Ask for a worked example or a few checks that a person can do by hand.",
          ur: "Aik worked example ya kuch aise checks maangein jo insan khud kar sake.",
        },
        addition: () => "Finish with one worked example and three checks that a person can do by hand to confirm your advice.",
      },
    ],
  },
];

export const PRACTICE_MARKS = PRACTICE_CRITERIA.flatMap((criterion) => criterion.checks).length * POINTS_PER_PRACTICE_CHECK;
