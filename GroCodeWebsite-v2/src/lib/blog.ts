export type BlogPost = {
  slug: string;
  kind: string;
  readingTime: string;
  title: string;
  excerpt: string;
  body: Array<{ heading?: string; paragraphs: string[] }>;
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "why-were-building-grocode",
    kind: "Notes",
    readingTime: "6 min",
    title: "Why we're building GroCode",
    excerpt:
      "The jump from tutorial to production: what no course teaches and a senior who's been there pushes you to face.",
    body: [
      {
        paragraphs: [
          "Every junior developer hits the same wall. The tutorials run out. The portfolio project is technically correct and practically irrelevant. The first job interview asks about production incidents you have never had, because nothing in your life has ever been in production.",
          "Courses teach syntax. Juniors need judgment: how to scope a change, how to ask for help without hiding behind the problem, how to ship something imperfect and learn from it in public.",
        ],
      },
      {
        heading: "Judgment is not self-taught",
        paragraphs: [
          "You can learn a framework in weeks. Judgment comes from watching someone experienced reason through ambiguity: why this PR is too big, why that abstraction is premature, why the honest answer to \"is this ready?\" is usually no.",
          "That is what GroCode pairs you with: senior developers who volunteer their time and their taste. Not a course, not a bootcamp. A working relationship with someone who has shipped.",
        ],
      },
      {
        heading: "Public by default",
        paragraphs: [
          "We build in the open. The feed is where we post, the projects are real, the mistakes are visible. That is uncomfortable and it is the point.",
          "Growth that stays private resets to zero in an interview. Growth that is visible compounds.",
        ],
      },
    ],
  },
  {
    slug: "how-mentorship-works",
    kind: "Guide",
    readingTime: "5 min",
    title: "How mentorship works",
    excerpt:
      "Describe your goal in 3 lines, pick a senior by stack and schedule, agree on 45 minutes. No interviews, no CV.",
    body: [
      {
        paragraphs: [
          "Mentorship on GroCode is informal, free, and async-first. There is no funnel and no ceremony.",
        ],
      },
      {
        heading: "The three-line ask",
        paragraphs: [
          "You describe your goal in three lines: what you are trying to build, what is blocking you, what kind of help you want. Seniors read those three lines and decide if they can help. If they can, you agree on a cadence. If they can't, nothing happens.",
        ],
      },
      {
        heading: "What a session looks like",
        paragraphs: [
          "Most mentorship happens between the lines: a review of your PR, a pointer to the right docs, a blunt opinion about your approach. When you do meet, 45 minutes is enough to unblock almost anything.",
          "Bring your code, your questions and your honesty about what you still do not understand. That is the whole format.",
        ],
      },
      {
        heading: "The rules we keep",
        paragraphs: [
          "No interviews, no CV, no gatekeeping by brand or background. No mentoring someone who refuses to show their work. No fees — if you ever see a price tag on mentorship here, report it.",
        ],
      },
    ],
  },
  {
    slug: "whats-in-v1",
    kind: "Roadmap",
    readingTime: "4 min",
    title: "What's in v1 and what isn't",
    excerpt:
      "Feed, mentorship and projects first. The rest arrives when the community asks for it.",
    body: [
      {
        paragraphs: [
          "v1 is a promise about focus, not about completeness. Here is the honest list.",
        ],
      },
      {
        heading: "In v1",
        paragraphs: [
          "The feed, because growth needs a place to be visible. Mentorship, because seniors are the whole point. Projects, because juniors need real stakes and repo access. Chat, because mentorship needs a place to talk. Async-first everywhere: no realtime notifications, no synchronous ceremony.",
        ],
      },
      {
        heading: "Not in v1",
        paragraphs: [
          "No mobile apps. No video calls inside the product. No paid plans. No reputation score dressed up as an algorithm — our feed ranking is likes times 2 plus comments times 3, and it will stay legible.",
          "No direct messages to strangers without an accepted request. No guarantees about response times. Mentorship is volunteered, and it is not owed to anyone.",
        ],
      },
      {
        heading: "How v1 changes",
        paragraphs: [
          "We add what the community asks for, in order of how often it is asked. If you want something, post it in the feed. That is the roadmap process.",
        ],
      },
    ],
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
