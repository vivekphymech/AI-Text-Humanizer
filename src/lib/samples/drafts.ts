import type { SampleDraft } from "@/types/editor";

export const SAMPLE_DRAFTS: SampleDraft[] = [
  {
    id: "tech-blog",
    label: "Engineering blog",
    description: "Stiff product post with heavy transitions",
    text: `In today's fast-paced world, building reliable APIs plays a crucial role in modern web development. Furthermore, it is worth noting that teams must leverage cutting-edge caching strategies in order to achieve seamless performance across global regions. Moreover, choosing a comprehensive monitoring setup is not optional when you are trying to navigate the complexities of distributed systems.

Additionally, caching does not merely reduce latency; it also protects your primary database when traffic spikes unexpectedly during product launches, which is why engineers should design invalidation rules before adding Redis or edge caches. Additionally, testing fallback paths thoroughly is a testament to thoughtful engineering. In conclusion, thoughtful architecture will help your team unlock the full potential of your stack.`,
  },
  {
    id: "career-essay",
    label: "Product note",
    description: "Corporate buzzword-heavy launch summary",
    text: `In the ever-evolving landscape of remote collaboration, async documentation plays a pivotal role in team productivity. It is important to note that writing clear RFCs helps foster synergy between design, engineering, and support teams. Consequently, organizations that utilize structured review templates are able to deliver a wide range of improvements without endless status meetings.

It is crucial to understand that clarity is a game-changer for onboarding new hires. Furthermore, good docs do not live in isolation. They are connected through a rich tapestry of changelogs, decision records, and crisp code comments. Overall, to summarize, teams that invest in writing build a robust culture that scales naturally.`,
  },
  {
    id: "dev-tutorial",
    label: "Code tutorial",
    description: "Includes inline code and URLs to test span locking",
    text: `In today's rapidly evolving environment, developers often delve into state management libraries before they need one. When it comes to small React apps, \`useReducer\` and context are not complicated, and they provide a seamless foundation for predictable updates. Furthermore, you can review the official guide at https://react.dev/learn/managing-state in order to explore real examples.

It is worth noting that keeping server responses validated with \`zod.safeParse()\` plays a vital role in catching malformed payloads early; it prevents subtle UI bugs before they reach production and makes debugging far simpler for everyone involved. In conclusion, simple patterns are often a robust alternative to groundbreaking abstractions.`,
  },
];
