import type { RoadmapTopicSeed, TrackId } from '../types/study';

export interface GenuineResourceLink {
  label: string;
  url: string;
  source: string;
}

export interface TopicRichDetail {
  whatIsIt: string;
  whyItMatters: string;
  requiredPrereqs: string[]; // topic IDs strictly needed first
  recommendedPrereqs: string[]; // helpful optional topic IDs
  recommendedNext: string[]; // logical follow-up topic IDs
  exercises: string[];
  challenge: string;
  resources: GenuineResourceLink[];
}

/** Canonical, verified official documentation & learning links per track. */
const TRACK_DEFAULT_RESOURCES: Record<TrackId, GenuineResourceLink[]> = {
  foundations: [
    { label: 'Official Python Tutorial', url: 'https://docs.python.org/3/tutorial/', source: 'python.org' },
    { label: 'Pro Git Book (free)', url: 'https://git-scm.com/book/en/v2', source: 'git-scm.com' },
  ],
  dsa: [
    { label: 'CP-Algorithms Handbook', url: 'https://cp-algorithms.com/', source: 'cp-algorithms.com' },
    { label: 'LeetCode Problem Set', url: 'https://leetcode.com/problemset/', source: 'leetcode.com' },
  ],
  databases: [
    { label: 'PostgreSQL Official Tutorial', url: 'https://www.postgresql.org/docs/current/tutorial.html', source: 'postgresql.org' },
    { label: 'SQLite Query Language Docs', url: 'https://www.sqlite.org/lang.html', source: 'sqlite.org' },
  ],
  'core-cs': [
    { label: 'MDN Web Docs — HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP', source: 'developer.mozilla.org' },
    { label: 'OWASP Top 10 Security', url: 'https://owasp.org/www-project-top-ten/', source: 'owasp.org' },
  ],
  'system-design': [
    { label: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer', source: 'github.com' },
    { label: 'FastAPI Official Docs', url: 'https://fastapi.tiangolo.com/', source: 'fastapi.tiangolo.com' },
  ],
  'cloud-devops': [
    { label: 'Docker Get Started Guide', url: 'https://docs.docker.com/get-started/', source: 'docs.docker.com' },
    { label: 'GitHub Actions Docs', url: 'https://docs.github.com/en/actions', source: 'docs.github.com' },
  ],
  'ai-engineering': [
    { label: 'Hugging Face LLM Course', url: 'https://huggingface.co/learn/llm-course/', source: 'huggingface.co' },
    { label: 'PyTorch Official Tutorials', url: 'https://pytorch.org/tutorials/', source: 'pytorch.org' },
  ],
};

const TRACK_WHY_IT_MATTERS: Record<TrackId, string> = {
  foundations:
    'Strong fundamentals make every interview, codebase, and framework feel dramatically easier to learn.',
  dsa:
    'Most software engineering and internship screens test how clearly you structure logic, spot patterns, and trade time vs memory.',
  databases:
    'Almost every real product runs on relational data. Writing accurate, fast SQL is a day-one superpower for backend and data roles.',
  'core-cs':
    'Understanding how operating systems, networks, and HTTP work separates developers who guess from engineers who debug calmly.',
  'system-design':
    'Backend interviews and real-world engineering ask you to connect APIs, caches, databases, and queues into reliable systems.',
  'cloud-devops':
    'Knowing how code runs on Linux, inside containers, and on the cloud lets you ship and maintain projects end to end.',
  'ai-engineering':
    'Modern engineering teams blend classic backend craft with LLMs, retrieval, evaluation, and safe tool-calling workflows.',
};

/** Topic-specific overrides with exact prerequisite edges, genuine links & beginner exercises. */
const TOPIC_OVERRIDES: Partial<Record<string, Partial<TopicRichDetail>>> = {
  'found-git': {
    whyItMatters: 'Every engineering team collaborates through Git branches, commits, and pull requests.',
    exercises: [
      'Initialize a repo, create a feature branch, make 2 small commits, and merge it cleanly.',
      'Intentionally cause a 1-line merge conflict on a README and resolve it carefully.',
    ],
    resources: [
      { label: 'GitHub Docs — Get Started', url: 'https://docs.github.com/en/get-started', source: 'docs.github.com' },
      { label: 'Pro Git Book (free)', url: 'https://git-scm.com/book/en/v2', source: 'git-scm.com' },
    ],
  },
  'dsa-arrays-strings': {
    requiredPrereqs: ['found-python-java'],
    recommendedPrereqs: ['found-complexity'],
    recommendedNext: ['dsa-hashing', 'dsa-two-pointers'],
    exercises: [
      'Compute a prefix-sum array to answer 5 range-sum queries in O(1) each.',
      'Reverse words in a sentence without extra helper libraries.',
    ],
    challenge: 'Solve 5 easy array/string problems explaining your edge cases out loud before coding.',
  },
  'dsa-hashing': {
    requiredPrereqs: ['dsa-arrays-strings'],
    recommendedNext: ['dsa-two-pointers', 'dsa-search-sort'],
  },
  'dsa-two-pointers': {
    requiredPrereqs: ['dsa-arrays-strings'],
    recommendedPrereqs: ['dsa-hashing'],
    recommendedNext: ['dsa-search-sort', 'dsa-stacks-queues'],
  },
  'dsa-trees': {
    requiredPrereqs: ['dsa-recursion', 'dsa-stacks-queues'],
    recommendedNext: ['dsa-heaps', 'dsa-graphs'],
    exercises: [
      'Implement recursive pre-order, in-order, and post-order traversal on a tiny 7-node tree.',
      'Print each level of a binary tree using a queue (BFS).',
    ],
  },
  'dsa-graphs': {
    requiredPrereqs: ['dsa-trees'],
    recommendedPrereqs: ['dsa-stacks-queues'],
    recommendedNext: ['dsa-greedy', 'dsa-dp'],
    exercises: [
      'Count connected islands in a small 2D grid using DFS/BFS.',
      'Compute shortest path length in an unweighted graph with BFS.',
    ],
  },
  'dsa-dp': {
    requiredPrereqs: ['dsa-recursion'],
    recommendedPrereqs: ['dsa-complexity', 'dsa-arrays-strings'],
    exercises: [
      'Write climbing stairs first with plain recursion, then memoization, then a 1D loop.',
      'Trace the 2D table for Longest Common Subsequence on two 4-letter words by hand.',
    ],
    challenge: 'Turn 3 recursive solutions into clean bottom-up DP tables and state their complexity.',
  },
  'db-select': {
    recommendedNext: ['db-joins', 'db-groupby'],
    exercises: [
      'Filter a table using WHERE, handle NULLs with COALESCE, and sort top 5 rows.',
      'Write a CASE expression categorizing numeric scores into Low / Medium / High.',
    ],
  },
  'db-joins': {
    requiredPrereqs: ['db-keys', 'db-select'],
    recommendedNext: ['db-groupby', 'db-ctes'],
    exercises: [
      'List all users and their tasks using LEFT JOIN, including users with zero tasks.',
      'Find rows in table A that have no match in table B (anti-join).',
    ],
  },
  'db-windows': {
    requiredPrereqs: ['db-ctes'],
    recommendedNext: ['db-indexing', 'db-postgres-project'],
    exercises: [
      'Rank top 3 items per category using ROW_NUMBER() OVER (PARTITION BY ...).',
      'Compute a 7-day running total of study minutes with SUM() OVER (...).',
    ],
    resources: [
      { label: 'PostgreSQL Window Functions', url: 'https://www.postgresql.org/docs/current/tutorial-window.html', source: 'postgresql.org' },
    ],
  },
  'db-indexing': {
    requiredPrereqs: ['db-select', 'db-joins', 'db-groupby'],
    recommendedPrereqs: ['db-ctes'],
    recommendedNext: ['db-postgres-project'],
    exercises: [
      'Run EXPLAIN ANALYZE on a filtered query before and after adding a B-tree index.',
      'Compare column order inside a composite index for two different WHERE clauses.',
    ],
    resources: [
      { label: 'PostgreSQL Using EXPLAIN', url: 'https://www.postgresql.org/docs/current/using-explain.html', source: 'postgresql.org' },
      { label: 'PostgreSQL Indexes Docs', url: 'https://www.postgresql.org/docs/current/indexes.html', source: 'postgresql.org' },
    ],
  },
  'cs-http': {
    recommendedNext: ['cs-rest', 'cs-auth-security'],
    exercises: [
      'Inspect a real network request in browser DevTools and note method, status, and headers.',
      'Send a GET and POST request using curl and read the response headers.',
    ],
    resources: [
      { label: 'MDN HTTP Overview', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview', source: 'developer.mozilla.org' },
      { label: 'MDN HTTP Status Codes', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status', source: 'developer.mozilla.org' },
    ],
  },
  'cs-rest': {
    requiredPrereqs: ['cs-http'],
    recommendedNext: ['sd-api-design', 'sd-client-server'],
    exercises: [
      'Design URL routes, methods, and status codes for a tiny task-manager API.',
      'Document request/response JSON shapes for creating and updating a habit.',
    ],
  },
  'sd-client-server': {
    requiredPrereqs: ['cs-http'],
    recommendedPrereqs: ['cs-rest'],
    recommendedNext: ['sd-api-design', 'sd-caching'],
  },
  'sd-api-design': {
    requiredPrereqs: ['cs-http', 'cs-rest'],
    recommendedNext: ['sd-caching', 'sd-backend-arch'],
  },
  'sd-scalability': {
    requiredPrereqs: ['cs-http', 'cs-rest', 'sd-caching', 'sd-load-balancing'],
    recommendedNext: ['sd-queues', 'sd-microservices'],
  },
  'cd-cli': {
    recommendedNext: ['cd-docker'],
    exercises: [
      'Find the largest files in a folder and search text inside logs with grep.',
      'Check which port is listening locally and test it with curl.',
    ],
    resources: [
      { label: 'GNU Bash Manual', url: 'https://www.gnu.org/software/bash/manual/', source: 'gnu.org' },
    ],
  },
  'cd-docker': {
    requiredPrereqs: ['cd-cli'],
    recommendedNext: ['cd-cicd', 'cd-k8s'],
    exercises: [
      'Write a Dockerfile for a small FastAPI or Python script and run it locally.',
      'Connect an app container and a Postgres container using Docker Compose.',
    ],
    resources: [
      { label: 'Docker Get Started Guide', url: 'https://docs.docker.com/get-started/', source: 'docs.docker.com' },
    ],
  },
  'cd-providers': {
    requiredPrereqs: ['cd-cloud-basics'],
    recommendedNext: ['cd-deployment', 'cd-security'],
    resources: [
      { label: 'AWS Getting Started', url: 'https://aws.amazon.com/getting-started/', source: 'aws.amazon.com' },
      { label: 'Google Cloud Docs', url: 'https://cloud.google.com/docs', source: 'cloud.google.com' },
    ],
  },
  'cd-k8s': {
    requiredPrereqs: ['cd-docker'],
    recommendedPrereqs: ['cd-cicd'],
    resources: [
      { label: 'Kubernetes Basics Tutorial', url: 'https://kubernetes.io/docs/tutorials/kubernetes-basics/', source: 'kubernetes.io' },
    ],
  },
  'ai-numpy-pandas': {
    requiredPrereqs: ['ai-python'],
    recommendedNext: ['ai-stats-math', 'ai-neural-nets'],
    resources: [
      { label: 'NumPy Official Docs', url: 'https://numpy.org/doc/stable/', source: 'numpy.org' },
      { label: 'Pandas Getting Started', url: 'https://pandas.pydata.org/docs/getting_started/index.html', source: 'pandas.pydata.org' },
    ],
  },
  'ai-embeddings': {
    requiredPrereqs: ['ai-stats-math', 'ai-llm-apis'],
    recommendedNext: ['ai-vector-dbs', 'ai-rag'],
    exercises: [
      'Embed 10 short study notes and rank the top 3 matches to a question via cosine similarity.',
      'Compare keyword search vs semantic search on 3 paraphrased questions.',
    ],
  },
  'ai-vector-dbs': {
    requiredPrereqs: ['ai-embeddings'],
    recommendedPrereqs: ['db-indexing'],
    recommendedNext: ['ai-rag'],
    resources: [
      { label: 'pgvector on GitHub', url: 'https://github.com/pgvector/pgvector', source: 'github.com' },
    ],
  },
  'ai-rag': {
    requiredPrereqs: ['ai-embeddings', 'ai-vector-dbs'],
    recommendedPrereqs: ['ai-prompt-context'],
    recommendedNext: ['ai-chunking', 'ai-rag-eval'],
    exercises: [
      'Build a minimal script: chunk 3 markdown notes → retrieve top 3 → answer with source citations.',
      'Add a fallback message when no retrieved chunk is relevant enough.',
    ],
    challenge: 'Create a tiny cited Q&A helper over your own study notes.',
  },
  'ai-agents': {
    requiredPrereqs: ['ai-llm-apis'],
    recommendedPrereqs: ['ai-prompt-context', 'ai-safety'],
    recommendedNext: ['ai-agent-frameworks', 'ai-mcp'],
    exercises: [
      'Define 2 typed JSON tool schemas (e.g. search_notes, get_today_tasks) and validate arguments.',
      'Add a strict max-steps counter so an agent loop always terminates cleanly.',
    ],
  },
  'ai-mcp': {
    requiredPrereqs: ['ai-agents'],
    resources: [
      { label: 'Model Context Protocol Docs', url: 'https://modelcontextprotocol.io/', source: 'modelcontextprotocol.io' },
    ],
  },
  'ai-safety': {
    requiredPrereqs: ['ai-llm-apis'],
    recommendedNext: ['ai-agents', 'ai-deploy'],
    resources: [
      { label: 'OWASP LLM Top 10', url: 'https://owasp.org/www-project-top-10-for-large-language-model-applications/', source: 'owasp.org' },
    ],
  },
};

export function getTopicRichDetail(
  topic: RoadmapTopicSeed,
  allTopicsInTrack: RoadmapTopicSeed[],
): TopicRichDetail {
  const override = TOPIC_OVERRIDES[topic.id];
  const idx = allTopicsInTrack.findIndex((t) => t.id === topic.id);
  const autoNext = idx >= 0 && idx < allTopicsInTrack.length - 1 ? [allTopicsInTrack[idx + 1].id] : [];

  return {
    whatIsIt: override?.whatIsIt ?? topic.description,
    whyItMatters: override?.whyItMatters ?? TRACK_WHY_IT_MATTERS[topic.trackId],
    requiredPrereqs: override?.requiredPrereqs ?? topic.prerequisites ?? [],
    recommendedPrereqs: override?.recommendedPrereqs ?? [],
    recommendedNext: override?.recommendedNext ?? autoNext,
    exercises: override?.exercises ?? [
      `Write a 5-bullet summary of "${topic.title}" in your own words without looking at notes.`,
      `Practice one small hands-on example covering the first two concepts in this checklist.`,
    ],
    challenge:
      override?.challenge ??
      topic.projectIdea ??
      `Build a tiny demo or write a clear walkthrough applying "${topic.title}" from scratch.`,
    resources: override?.resources ?? TRACK_DEFAULT_RESOURCES[topic.trackId],
  };
}
