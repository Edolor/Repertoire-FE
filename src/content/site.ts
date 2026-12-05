/**
 * Hardcoded site copy. All content here is verified against the owner's
 * résumé/CV, the MITACS project, and public Farpoint material.
 * Farpoint work is described at the public capability level only (NDA).
 * Layout reads from here so copy can change without touching components.
 */
import {
  githubUrl,
  linkedinUrl,
  twitterUrl,
  emailUrl,
  resumeLink,
} from "@/urls";

// Joins short segments with a middle dot held by non-breaking spaces, so a
// wrapped line never starts or ends on the dot.
export const dots = (...parts: string[]) => parts.join("\u00a0·\u00a0");

export const PERSON = {
  name: "Aghoghomena Akasukpe",
  role: "Senior AI Engineer",
  // Outcome positioning: what I build, not a job title.
  outcome:
    "I build AI agents that hold up in production.",
  signature:
    "I've shipped production software for five years. Now I own what makes LLM systems trustworthy at scale: evaluation suites that decide what ships, LLM judges calibrated against human reviewers, and tracing that shows why an agent did what it did. Every result is backed by repeat runs and confidence intervals, so a higher score means a better system, not a lucky run.",
  email: emailUrl,
  github: githubUrl,
  linkedin: linkedinUrl,
  twitter: twitterUrl,
  resume: resumeLink,
};

// Answer-first FAQ: each answer leads with a direct, self-contained
// statement (the unit answer engines lift). Employer-facing, drafted from
// the verified résumé. Rendered visibly AND emitted as FAQPage JSON-LD so
// ChatGPT/Perplexity/Google AI can cite it verbatim.
export const FAQ = [
  {
    q: "What roles is Aghoghomena Akasukpe open to?",
    a: "Full-time AI engineering roles: building LLM agents, evaluating them, and shipping applied ML into production. His day-to-day work is agent infrastructure (MCP, tool calling, human-in-the-loop approval, retrieval) and forward-deployed LLM features for enterprise clients.",
  },
  {
    q: "What is his strongest AI engineering work?",
    a: "The Model Context Protocol client inside Farpoint's agentic desktop app, built on the official TypeScript SDK with stdio, Streamable HTTP and SSE transports, OAuth 2.1 with PKCE, health monitoring with backoff reconnection, and paginated tool discovery. Around it he built two-phase human-in-the-loop approval for agent tool calls and a lexical agent-memory search with recency-weighted reranking, chosen after benchmarking BM25, dense and hybrid retrieval.",
  },
  {
    q: "Has he shipped LLM features to clients?",
    a: "Yes. As a forward-deployed AI engineer he ships LLM features clients use every day: an assistant that drafts an order with the client and changes nothing until a person approves, a voice agent that interviews a hiring manager and fills in the order as they talk, and AI that reads every resume into structured fields. Client names stay private.",
  },
  {
    q: "What does his research cover?",
    a: "LLMs for financial compliance at Ontario Tech University: a multi-provider LLM adjudication panel in LangGraph over 20,000 regulation-disclosure pairs, where a learned stacking ensemble reached 81.7% weighted-F1 (stratified 5-fold cross-validation, out-of-fold), plus red-teaming with indirect prompt injection and payloads hidden in PDFs. Earlier work on poisoning-resistant bagging was published at PST 2025 (IEEE).",
  },
  {
    q: "What is his background?",
    a: "Five years of production software: Laravel and Django platforms at Azul, C#/.NET healthcare claims at Cavista, then the MCP client and forward-deployed LLM features at Farpoint. He holds AWS Machine Learning Specialty and CompTIA Security+ certifications, a $35,000 Mitacs BSI award for agentic AI work, and a peer-reviewed paper at PST 2025 (IEEE Xplore). His MSc in Computer Science at Ontario Tech University, on a Dean's Graduate Scholarship, is in progress.",
  },
  {
    q: "What do colleagues say about working with him?",
    a: "Two named LinkedIn recommendations from people he worked with at Cavista Technologies praise his problem-solving and thorough reviews. Rajeshree Kathariya, now Lead Engineer at Brightstone, called his ability to dive deep into complex challenges and deliver reliable solutions 'truly impressive'; Brian Harrington, Product Director at Axxess, who worked with him on a different team, noted he 'actively participates in discussions, guiding the team toward optimal decisions'.",
  },
];

// Hero proof strip. Each cell is a short bulleted list; an item with an href
// links out on its own, so a cell never needs to be one big link.
// `mobile: false` drops an item below sm, where the hero has less room.
export type ProofItem = { text: string; href?: string; mobile?: boolean };
export type ProofCell = { label: string; items: ProofItem[] };

export const PROOF: ProofCell[] = [
  {
    label: "Currently",
    items: [
      { text: "Forward Deployed AI Engineer, Farpoint" },
      { text: "5 years shipping production software", mobile: false },
    ],
  },
  {
    label: "Shipped",
    items: [
      { text: "OAuth-secured MCP client" },
      { text: "human-approved tool calls" },
      { text: "hybrid-search agent memory" },
      { text: "realtime voice agent" },
    ],
  },
  {
    label: "Research",
    items: [
      { text: "IFRS multi-LLM benchmark (arXiv)", href: "https://arxiv.org/abs/2611.13595" },
      { text: "poisoning defense, PST 2025 (IEEE)", href: "https://ieeexplore.ieee.org/document/11268872" },
      { text: dots("LLM judges", "evals", "AI security"), href: "/research" },
    ],
  },
  {
    label: "Foundation",
    items: [
      { text: "3+ years of enterprise software" },
      { text: "healthcare claims on C#/.NET" },
      { text: "Laravel and Django platforms" },
      { text: dots("AWS ML Specialty", "Security+") },
    ],
  },
];

// "Capabilities": three engineering pillars, each grounded in real work.
export const PILLARS = [
  {
    id: "agents",
    name: "Agent infrastructure",
    tagline: "How agents call tools safely.",
    summary: "An OAuth-secured MCP client, and an approval gate on every tool call.",
    body: "I built the MCP client in an agentic desktop app on the official TypeScript SDK: stdio, Streamable HTTP and SSE transports, multi-server orchestration, OAuth 2.1 with PKCE, health monitoring with backoff reconnection, and paginated tool discovery. Agent tool calls go through two-phase prepare and approve gating with mode-aware policies. I also restructured the prompt-cache prefix and deferred tool-schema loading to cut token cost and latency.",
    stack: ["MCP", "Tool calling", "Human-in-the-loop", "Prompt caching", "TypeScript", "Python"],
  },
  {
    id: "eval",
    name: "Evaluation and trust",
    tagline: "Measured, then attacked.",
    summary: "Evals that decide what ships, LLM judges checked against people, and red-teaming.",
    body: "I build the evaluation that decides what ships: benchmark suites run across several models, LLM judges calibrated against expert human reviewers, and traces that show why an agent did what it did. Results come with repeat runs, bootstrap confidence intervals and agreement statistics, so a gain holds up across runs before it ships. Then I attack the same pipeline with indirect prompt injection and payloads hidden inside documents, to find where the judges break.",
    stack: ["Evals", "LLM-as-judge", "Calibration", "Tracing", "Prompt injection", "LangGraph"],
  },
  {
    id: "deployed",
    name: "Forward-deployed product",
    tagline: "LLM features clients actually use.",
    summary: "Assistants, a voice agent and document AI that clients use every day.",
    body: "With enterprise clients I turn requirements into LLM features they use every day: assistants that propose changes and wait for a person to approve them, a voice agent that fills in a form by conversation, and AI that reads documents into structured records. Before that, 3+ years of enterprise software: C#/.NET healthcare claims at Cavista, Laravel and Django at Azul.",
    stack: ["FastAPI", "Next.js", "Postgres", "Docker", "AWS", "GitHub Actions"],
  },
];

// The render contract for a research/publication card. Lives with the data
// (which `satisfies` it below) and is imported by <ResearchList>, so the
// component and its content share exactly one definition.
export type ResearchItem = {
  title: string;
  venue: string;
  why: string;
  href: string;
  hrefLabel: string;
};

export const RESEARCH = [
  {
    title: "IFRS multi-LLM benchmark",
    venue: dots("arXiv preprint", "Ontario Tech University"),
    why: "A multi-provider LLM adjudication panel in LangGraph over 20,000 regulation-disclosure pairs. A learned stacking ensemble reached 81.7% weighted-F1 (stratified 5-fold cross-validation, out-of-fold).",
    href: "https://arxiv.org/abs/2611.13595",
    hrefLabel: "Read the paper on arXiv",
  },
  {
    title: "Peer-reviewed publication, PST 2025",
    venue: dots("Privacy, Security and Trust (PST) 2025", "IEEE Xplore"),
    why: "Peer review at an established venue is external evidence the work holds up under scrutiny by reviewers whose job is to find holes in it. That is the bar I hold my engineering to.",
    href: "https://ieeexplore.ieee.org/document/11268872",
    hrefLabel: "Read the paper on IEEE Xplore",
  },
  {
    title: "$35K Mitacs BSI award",
    venue: dots("Mitacs Business Strategy Internship", "agentic AI", "Jan 2026"),
    why: "A Mitacs Business Strategy Internship funds a graduate student's project with an industry partner. The project was reviewed before it was funded; mine is agentic AI.",
    href: linkedinUrl,
    hrefLabel: "About the award",
  },
] satisfies ResearchItem[];

// Verified academic foundation: single source of truth for these credential
// claims. Wording mirrors the résumé/FAQ exactly (no inferred degree titles).
export const ACADEMIC_FOUNDATION = [
  "MSc Computer Science, Ontario Tech University (Dean's Graduate Scholarship)",
  "Babcock University: Best Graduating Student, School of Computing & Engineering Sciences. First Class (Summa Cum Laude), 4.88/5.0, top 1%",
  "AWS Machine Learning Specialty certification",
];

// Verbatim contiguous excerpts from the two named LinkedIn recommendations.
// Fully attributed, linked to the originals, no carousel.
export const TESTIMONIALS = [
  {
    quote:
      "He consistently demonstrated technical expertise and a strong problem-solving mindset. His ability to dive deep into complex challenges and deliver reliable solutions was truly impressive.",
    name: "Rajeshree Kathariya",
    title: "Lead Engineer at Brightstone",
    relationship: "Worked with Aghoghomena at Cavista Technologies",
    href: linkedinUrl,
    // Middle-aged woman, professional attire. Stylized, respectful.
    look: {
      // Race-agnostic: a neutral non-skin tone, identical for everyone.
      skin: "#AEB4BD",
      hairColor: "#2B2620",
      hairStyle: "bob" as const,
      cloth: "#34406B",
      attire: "blazer" as const,
    },
  },
  {
    quote:
      "He actively participates in discussions, guiding the team toward optimal decisions. His dedication to reviewing items thoroughly and asking insightful questions reflects his commitment to fully understanding feature intent.",
    name: "Brian Harrington",
    title: "Product Director at Axxess",
    relationship: "Worked with Aghoghomena at Cavista Technologies, on a different team",
    href: linkedinUrl,
    // Older male, professional attire. Stylized, respectful.
    look: {
      // Race-agnostic: same neutral tone as everyone else; age reads from
      // the grey hair + glasses, not skin.
      skin: "#AEB4BD",
      hairColor: "#8A8A8A",
      hairStyle: "shortGrey" as const,
      cloth: "#3A4250",
      attire: "suit" as const,
      glasses: true,
    },
  },
];

// Surfaced work history (was buried in a popup). Concise, employer-facing.
export const EXPERIENCE = [
  {
    role: "Forward Deployed AI Engineer (Contract)",
    org: "Farpoint Technologies",
    period: "May 2026 to Dec 2026",
    note: "Technical counterpart to an enterprise client: an assistant that drafts orders with the client, a voice agent that takes a job order by conversation, and AI that reads every resume into structured fields, each shipped behind a feature flag.",
  },
  {
    role: "Agentic AI Systems Engineer (Contract)",
    org: "Farpoint Technologies",
    period: "Jan 2026 to Sep 2026",
    note: "Built the MCP client in an agentic desktop app on the official TypeScript SDK (stdio, Streamable HTTP, SSE, OAuth 2.1 with PKCE), two-phase human-in-the-loop approval for tool calls, and agent memory search chosen after benchmarking BM25, dense and hybrid retrieval.",
  },
  {
    role: "Graduate Researcher, LLMs for Financial Compliance",
    org: "Ontario Tech University",
    period: "Jan 2025 to present",
    note: "Multi-provider LLM adjudication panel in LangGraph over 20,000 regulation-disclosure pairs; a stacking ensemble reached 81.7% weighted-F1 (stratified 5-fold cross-validation, out-of-fold). Red-teaming with indirect prompt injection.",
  },
  {
    role: "Software Engineer (Healthcare)",
    org: "Cavista",
    period: "Sep 2023 to Nov 2024",
    note: "C#/.NET healthcare-claims parsing (ANSI X12 837P), Entity Framework and SQL optimization, race-condition fixes for an 80% process improvement, xUnit test suites.",
  },
  {
    role: "Full-Stack Engineer",
    org: "Azul Nigeria",
    period: "Aug 2021 to Aug 2023",
    note: "Laravel/PHP REST APIs, JWT auth and RBAC, Django services with Celery workers, MySQL tuning and indexing.",
  },
];

export const ABOUT_NARRATIVE = [
  "I'm a senior AI engineer with five years of production software behind me, across healthcare, recruiting and developer tools. I build the parts that decide whether an LLM agent can be trusted in production: the MCP layer it calls tools through, the permission gates around risky actions, the retrieval and memory it leans on, and the evaluations that say whether any of it works. At Farpoint I built the MCP client for an agentic desktop app, then moved into forward-deployed work, shipping LLM features that clients use every day.",
  "I treat evaluation as engineering. Benchmarks decide what ships, LLM judges are calibrated against expert reviewers before anyone relies on them, traces show why an agent did what it did, and every result comes with repeat runs and confidence intervals. Then I attack my own systems with indirect prompt injection and payloads hidden in documents, to find where they break before someone else does.",
  "Before AI, 3+ years of enterprise software: C#/.NET healthcare claims at Cavista, Laravel and Django at Azul. The research side carries the same rigour: a paper at PST 2025 (IEEE), a $35K Mitacs BSI award for agentic AI work, and an MSc in Computer Science at Ontario Tech. Security runs through all of it, from OAuth 2.1 with PKCE and per-user access in production to AWS Machine Learning Specialty and CompTIA Security+ certifications. I also teach it: I've been a teaching assistant for four security courses at Ontario Tech, from Introduction to Penetration Testing to Trust Systems.",
];

export const EXPERTISE = [
  { k: "Agents & MCP", v: "MCP clients and servers, tool calling, structured outputs, human-in-the-loop approval" },
  { k: "Retrieval & memory", v: "BM25, dense and hybrid retrieval, reciprocal rank fusion, pgvector, agent memory" },
  { k: "Evaluation", v: "Mechanical scorers, LLM ensembles, calibration (ECE), tracing with Phoenix" },
  { k: "AI security", v: "Indirect prompt injection, grounding validation, adversarial ML, red-teaming" },
  { k: "Frameworks & models", v: "LangGraph, CrewAI, Strands, Google ADK, OpenAI, Gemini, local llama.cpp" },
  { k: "Engineering", v: "Python, TypeScript, FastAPI, Next.js, Postgres, Docker, AWS, GitHub Actions" },
];

// Top nav: real destinations only (no in-page section jumps). Contact stays a
// home anchor: the one conventional exception.
export const NAV = [
  { href: "/work", label: "Work" },
  { href: "/writing", label: "Writing" },
  { href: "/about", label: "About" },
  { href: "/#contact", label: "Contact" },
] satisfies { href: string; label: string }[];

// The 3D reading room the floating orb on the left edge dives into. In dev
// it is the copy running locally; in production, its own subdomain.
export const ROOM_URL =
  process.env.NODE_ENV === "development"
    ? "http://mena-fusion-portfolio.localhost:5180"
    : "https://room.aghoghomena.com";
