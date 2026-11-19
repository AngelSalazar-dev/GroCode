import Link from "next/link";
import {
  Calendar,
  MessageSquare,
  Newspaper,
  Users,
  GitBranch,
  Award,
  Check,
} from "lucide-react";
import HeroTilt from "@/components/HeroTilt";

const features = [
  {
    icon: Newspaper,
    title: "Feed",
    text: "Post your progress, get feedback, and see what the community is building.",
  },
  {
    icon: Users,
    title: "Mentorship",
    text: "Connect with seniors 1-on-1, with real goals and follow-through.",
  },
  {
    icon: GitBranch,
    title: "Projects",
    text: "Join real projects by role and build a portfolio that speaks for you.",
  },
  {
    icon: MessageSquare,
    title: "Chat",
    text: "A direct line to any member. Channels by topic, project and mentorship.",
  },
  {
    icon: Award,
    title: "Reputation",
    text: "Earn recognition by helping: your senior profile gets built here.",
  },
  {
    icon: Calendar,
    title: "Events",
    text: "Live code reviews and AMAs with seniors, when the build calls for it.",
  },
];

const steps = [
  {
    title: "Create your account",
    text: "In 2 minutes. Your name and your email; no card required.",
  },
  {
    title: "Ask for mentorship",
    text: "Describe your goal in 3 lines. Pick your senior by stack and schedule.",
  },
  {
    title: "Build and share",
    text: "Post your progress, join projects, get real feedback.",
  },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="glow" />
        <div className="mkt-container hero-grid">
          <div>
            <h1>
              Grow as a developer,
              <br />
              <span className="second">with people who already walked the path.</span>
            </h1>
            <p className="sub">
              Real projects, 1-on-1 mentorship, and a community that pushes you to ship your first
              product.
            </p>
            <div className="ctas">
              <Link className="btn btn-white btn-hero" href="/auth/register">
                Join GroCode →
              </Link>
              <Link className="btn btn-outline btn-hero" href="/auth/login">
                I already have an account
              </Link>
            </div>
            <div className="micro">
              {["Free", "No credit card", "No spam"].map((t) => (
                <span key={t}>
                  <Check size={14} strokeWidth={2.6} aria-hidden />
                  {t}
                </span>
              ))}
            </div>
            <div className="social-proof">
              <div className="avatars" aria-hidden>
                <div className="av b1">JC</div>
                <div className="av b2">MR</div>
                <div className="av b3">AP</div>
                <div className="av b4">LT</div>
                <div className="av b5">+</div>
              </div>
              <p>
                <strong>Founding members</strong>
                <br />
                are shaping what GroCode becomes
              </p>
            </div>
          </div>

          <HeroTilt>
            <div className="chip chip-1" aria-hidden>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#f5f5f5" aria-hidden>
                <path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7L12 2z" />
              </svg>
              <div>
                Mentorship confirmed
                <small>Session · 45 min · today 6:00 PM</small>
              </div>
            </div>
            <div className="chip chip-2" aria-hidden>
              <div className="pfp" style={{ width: 28, height: 28, fontSize: 10 }}>
                +
              </div>
              <div>
                <strong>+24 followers</strong>
                <small>this week</small>
              </div>
            </div>

            <div className="window" aria-label="Preview of the GroCode feed">
              <div className="window-titlebar">
                <span className="tdot" />
                <span className="tdot" />
                <span className="tdot" />
                <span className="mono addr">grocode.dev/feed</span>
              </div>
              <div className="preview-feed">
                <div className="preview-post">
                  <div className="preview-post-head">
                    <div className="pfp">JC</div>
                    <div>
                      <div className="name">Javi Contreras</div>
                      <div className="meta">Junior · 2h ago</div>
                    </div>
                    <span className="tag mono">#portfolio</span>
                  </div>
                  <p className="post-body">
                    My portfolio is finally in production. Next.js + Supabase, with the design I
                    made in v0. Feedback?
                  </p>
                  <div className="post-actions">
                    <span>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8Z" />
                      </svg>
                      128
                    </span>
                    <span>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                      34
                    </span>
                    <span>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <polyline points="17 1 21 5 17 9" />
                        <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                        <polyline points="7 23 3 19 7 15" />
                        <path d="M21 13v2a4 4 0 0 1-4 4H3" />
                      </svg>
                      12
                    </span>
                  </div>
                </div>
                <div className="preview-post">
                  <div className="preview-post-head">
                    <div className="pfp senior">AR</div>
                    <div>
                      <div className="name">Ana Ruiz · Senior</div>
                      <div className="meta">4h ago</div>
                    </div>
                    <span className="tag mono">#mentorship</span>
                  </div>
                  <p className="post-body">
                    Reviewing PRs every Friday. Bring your repos. Live review teaches more than any
                    course.
                  </p>
                  <div className="post-actions">
                    <span>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8Z" />
                      </svg>
                      214
                    </span>
                    <span>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                      56
                    </span>
                    <span>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <polyline points="17 1 21 5 17 9" />
                        <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                        <polyline points="7 23 3 19 7 15" />
                        <path d="M21 13v2a4 4 0 0 1-4 4H3" />
                      </svg>
                      48
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </HeroTilt>
        </div>
      </section>

      <section className="block">
        <div className="mkt-container">
          <div className="block-head">
            <h2>A community, not another course.</h2>
            <p>Feed, mentorship, projects and reputation. What you need to go from junior to senior.</p>
          </div>
          <ul className="flist">
            {features.map((f) => (
              <li key={f.title} className="fl-item">
                <span className="fl-ic">
                  <f.icon size={19} aria-hidden />
                </span>
                <div>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="block tight">
        <div className="mkt-container">
          <div className="block-head">
            <h2>Get started in 3 steps</h2>
          </div>
          <div className="steps">
            {steps.map((s) => (
              <div key={s.title} className="step">
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="block tight">
        <div className="mkt-container">
          <div className="cta-band">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/isotype.webp" alt="" aria-hidden />
            <h2>Ready to make the leap?</h2>
            <p>Join free today. Be among the first to build here.</p>
            <Link className="btn btn-white btn-hero" href="/auth/register">
              Create my free account →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
