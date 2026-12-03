/**
 * Hardcoded site copy. All content here is verified against the owner's
 * résumé/CV, the MITACS project, and public Farpoint/Fabric material.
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

export const PERSON = {
  name: "Aghoghomena Akasukpe",
  role: "Agentic AI Engineer",
  // Outcome positioning: what I build, not a job title.
  outcome:
    "I build AI agents that hold up in production: MCP tool calling, retrieval, evaluation, and the guardrails around them.",
  signature:
    "Four years shipping software. Now agent infrastructure, forward-deployed LLM features, and MSc research on how LLMs fail under attack.",
  // Availability line rendered near the hero CTAs.
  availability:
    "Open to full-time AI engineering roles: agents, LLM evaluation, applied ML.",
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
    a: "Yes. As a forward-deployed AI engineer he replaced a third-party document-parsing vendor with an LLM extraction pipeline (schema-constrained outputs, deterministic decoding, async queue workers) guarded by a grounding validator that rejects fields it cannot trace to the source. He also built a realtime voice intake agent and a propose-then-approve order assistant. Client names stay private.",
  },
  {
    q: "What does his research cover?",
    a: "LLMs for financial compliance at Ontario Tech University: a multi-provider LLM adjudication panel in LangGraph over 20,000 regulation-disclosure pairs, where a learned stacking ensemble reached 81.3% weighted-F1 under nested cross-validation, plus red-teaming with indirect prompt injection and payloads hidden in PDFs. Earlier work on poisoning-resistant bagging was published at PST 2025 (IEEE).",
  },
  {
    q: "What are his credentials?",
    a: "MSc in Computer Science at Ontario Tech University on a Dean's Graduate Scholarship, Best Graduating Student of the School of Computing & Engineering Sciences at Babcock University (First Class, 4.88/5.0), a peer-reviewed paper at PST 2025 (IEEE Xplore), a $20,000 MITACS research award, and AWS Machine Learning Specialty certification.",
  },
  {
    q: "What do colleagues say about working with him?",
    a: "Two named LinkedIn recommendations from his Cavista team. A Senior Engineer noted his skills 'often rivaled those of more senior engineers'; a Product Director noted he 'actively participates in discussions, guiding the team toward optimal decisions' and reviews work thoroughly to fully understand intent.",
  },
];

// Typed labels so the Hero's `label === "Research"` lookup is checked against
// the data: renaming a PROOF label here becomes a compile error there.
export type ProofLabel = "Currently" | "Shipped" | "Foundation" | "Research";

export const PROOF = [
  { label: "Currently", value: "Agentic AI Engineer, Farpoint" },
  { label: "Shipped", value: "MCP client · tool-call approval · agent memory" },
  { label: "Research", value: "MSc · LLM auditing · PST 2025 (IEEE)" },
  { label: "Foundation", value: "Best Graduating Student · First Class 4.88/5.0" },
]

// "How I build": three engineering pillars, each grounded in real work.
export const PILLARS = [
  {
    id: "agents",
    name: "Agent infrastructure",
    tagline: "How agents call tools safely.",
    body: "I built the MCP client in an agentic desktop app on the official TypeScript SDK: stdio, Streamable HTTP and SSE transports, multi-server orchestration, OAuth 2.1 with PKCE, health monitoring with backoff reconnection, and paginated tool discovery. Agent tool calls go through two-phase prepare and approve gating with mode-aware policies. I also restructured the prompt-cache prefix and deferred tool-schema loading to cut token cost and latency.",
    stack: ["MCP", "Tool calling", "Human-in-the-loop", "Prompt caching", "TypeScript", "Python"],
  },
  {
    id: "eval",
    name: "Evaluation and security",
    tagline: "Measured, then attacked.",
    body: "My MSc research runs a multi-provider LLM adjudication panel in LangGraph with structured outputs over 20,000 regulation-disclosure pairs, backed by 9,171 expert annotations; a stacking ensemble reached 81.3% weighted-F1 under nested cross-validation. I red-team the same pipeline with indirect prompt injection and payloads embedded in PDFs. On my own time I benchmarked one agent across five frameworks with a mechanical scorer and Phoenix traces.",
    stack: ["LangGraph", "Structured outputs", "Prompt injection", "Calibration", "Phoenix", "BM25 / RRF"],
  },
  {
    id: "deployed",
    name: "Forward-deployed product",
    tagline: "LLM features clients actually use.",
    body: "With enterprise clients I turn requirements into shipped LLM features behind feature flags: an extraction pipeline with schema-constrained outputs and a grounding validator that replaced a parsing vendor, a realtime voice intake agent, and approval-gated assistants. Before AI I spent four years on production software: C#/.NET healthcare claims at Cavista, Laravel and Django at Azul.",
    stack: ["FastAPI", "Next.js", "Postgres", "Docker", "AWS", "GitHub Actions"],
  },
];

// How I work: collaboration-positive, paraphrased from the two named
// recommendations. Replaces the old adversarial "anti-pitch".
export const HOW_I_WORK = {
  title: "How I work",
  points: [
    "I dig into the hard problem and ship reliable solutions; colleagues have said my work “often rivaled more senior engineers.”",
    "I review thoroughly and ask the questions that surface intent before building, not after.",
    "I document and communicate so the whole team moves faster, and I own the outcome.",
  ],
};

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
    title: "Peer-reviewed publication, PST 2025",
    venue: "Privacy, Security and Trust (PST) 2025 · IEEE Xplore",
    why: "Peer review at an established venue is external evidence the work holds up under scrutiny by people paid to find holes in it. That is the bar I hold my engineering to.",
    href: "https://ieeexplore.ieee.org/document/11268872",
    hrefLabel: "Read the paper on IEEE Xplore",
  },
  {
    title: "$20,000 MITACS research award",
    venue: "MITACS · agentic coding infrastructure (MCP)",
    why: "A competitive, funded award means an external committee staked money on the research direction before it produced results. It funds the agentic-coding-infrastructure work directly.",
    href: linkedinUrl,
    hrefLabel: "About the award",
  },
] satisfies ResearchItem[];

// Verified academic foundation — single source of truth for these credential
// claims. Wording mirrors the résumé/FAQ exactly (no inferred degree titles).
export const ACADEMIC_FOUNDATION = [
  "MSc Computer Science — Ontario Tech University (Dean's Graduate Scholarship)",
  "Babcock University — Best Graduating Student, School of Computing & Engineering Sciences (First Class, 4.88/5.0, top 1%)",
  "AWS Machine Learning Specialty certification",
];

// Verbatim contiguous excerpts from the two named LinkedIn recommendations.
// Fully attributed, linked to the originals, no carousel.
export const TESTIMONIALS = [
  {
    quote:
      "He consistently demonstrated technical expertise and a strong problem-solving mindset. His ability to dive deep into complex challenges and deliver reliable solutions was truly impressive. In fact, his skills often rivaled those of more senior engineers.",
    name: "Rajeshree Kathariya",
    title: "Senior Engineer at Phreesia",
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
    relationship: "Worked with Aghoghomena at Cavista Technologies",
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
    period: "May 2026 to present",
    note: "Technical counterpart to an enterprise client: LLM extraction with schema-constrained outputs and a grounding validator that replaced a parsing vendor, a realtime voice intake agent, and approval-gated assistants shipped behind feature flags.",
  },
  {
    role: "Agentic AI Systems Engineer (Contract)",
    org: "Farpoint Technologies",
    period: "Jan 2026 to May 2026",
    note: "Built the MCP client in an agentic desktop app on the official TypeScript SDK (stdio, Streamable HTTP, SSE, OAuth 2.1 with PKCE), two-phase human-in-the-loop approval for tool calls, and agent memory search chosen after benchmarking BM25, dense and hybrid retrieval.",
  },
  {
    role: "Graduate Researcher, LLMs for Financial Compliance",
    org: "Ontario Tech University",
    period: "2025 to present",
    note: "Multi-provider LLM adjudication panel in LangGraph over 20,000 regulation-disclosure pairs; a stacking ensemble reached 81.3% weighted-F1 under nested cross-validation. Red-teaming with indirect prompt injection.",
  },
  {
    role: "Software Engineer (Healthcare)",
    org: "Cavista Technologies",
    period: "2023 to 2024",
    note: "C#/.NET healthcare-claims parsing (ANSI X12 837P), Entity Framework and SQL optimization, race-condition fixes for an 80% process improvement, xUnit test suites.",
  },
  {
    role: "Full-Stack Engineer",
    org: "Azul",
    period: "2021 to 2023",
    note: "Laravel/PHP REST APIs, JWT auth and RBAC, Django services with Celery workers, MySQL tuning and indexing.",
  },
];

export const ABOUT_NARRATIVE = [
  "I'm an agentic AI engineer. I build agents that hold up in production: the MCP layer they call tools through, the approval gates around risky actions, the retrieval and memory they lean on, and the evaluations that say whether any of it works. At Farpoint I built the MCP client in an agentic desktop app, then moved into forward-deployed work, shipping LLM features with an enterprise client.",
  "My MSc research at Ontario Tech asks how far you can trust LLMs to check financial filings, and what happens when the company being checked writes text aimed at the model. Before that I published poisoning-resistant bagging at PST 2025 (IEEE) and won a $20K MITACS award for agentic-coding research.",
  "AI sits on four years of production software: C#/.NET healthcare claims at Cavista, Laravel and Django at Azul. The foundation is solid CS: Best Graduating Student of my school at Babcock University (First Class, 4.88/5.0, top 1%). I work best inside a team that ships: reviewing thoroughly, asking the questions that surface intent, and owning the outcome.",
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
// home anchor — the one conventional exception.
export const NAV = [
  { href: "/work", label: "Work" },
  { href: "/writing", label: "Writing" },
  { href: "/about", label: "About" },
  { href: "/#contact", label: "Contact" },
] satisfies { href: string; label: string }[];
