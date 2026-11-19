import Link from "next/link";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  title: ReactNode;
  subtitle: string;
  bullets: string[];
};

export default function AuthSide({ title, subtitle, bullets }: Props) {
  return (
    <aside className="auth-side">
      <Link className="brand" href="/" aria-label="GroCode — home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/isotype.webp" alt="" width={26} height={26} />
        <span className="wordmark">
          GroCode<span className="dot">_</span>
        </span>
      </Link>
      <div className="auth-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/isotype.webp" alt="" width={168} height={168} />
        <h2>{title}</h2>
        <p>{subtitle}</p>
        <ul>
          {bullets.map((b) => (
            <li key={b}>
              <Check size={18} strokeWidth={2.4} aria-hidden color="var(--ok)" />
              {b}
            </li>
          ))}
        </ul>
      </div>
      <div className="side-foot">
        <span>The community for junior and senior developers</span>
      </div>
    </aside>
  );
}
