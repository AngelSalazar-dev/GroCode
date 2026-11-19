import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="mkt-container">
        <div className="foot-grid">
          <div className="foot-brand-col">
            <div className="foot-brand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/isotype.webp" alt="" width={22} height={22} loading="lazy" decoding="async" />
              <span>GroCode_</span>
            </div>
            <p>The community where junior developers grow alongside seniors.</p>
          </div>
          <div className="foot-col">
            <h4>Product</h4>
            <Link href="/feed">Feed</Link>
            <Link href="/mentors">Mentorship</Link>
            <Link href="/projects">Projects</Link>
            <Link href="/chat">Chat</Link>
          </div>
          <div className="foot-col">
            <h4>Resources</h4>
            <Link href="/docs">Docs</Link>
            <Link href="/api-docs">API</Link>
            <Link href="/roadmap">Roadmap</Link>
            <Link href="/changelog">Changelog</Link>
          </div>
          <div className="foot-col">
            <h4>Community</h4>
            <Link href="/blog">Blog</Link>
            <Link href="/apply-senior">Become a mentor</Link>
          </div>
          <div className="foot-col">
            <h4>Legal</h4>
            <Link href="/legal">Privacy</Link>
            <Link href="/cookies">Cookies</Link>
            <a href="mailto:support@grocode.dev">Support</a>
          </div>
        </div>
        <div className="foot-bottom">
          <span>© 2026 GroCode</span>
          <span>The developer community</span>
        </div>
      </div>
    </footer>
  );
}
