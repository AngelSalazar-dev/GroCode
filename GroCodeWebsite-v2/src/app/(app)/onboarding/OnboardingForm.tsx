"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Home, Loader2, Users } from "lucide-react";
import { completeOnboarding } from "@/app/actions/onboarding";

const STACK = [
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "PostgreSQL",
  "Supabase",
  "C#",
  "CSS",
];

export default function OnboardingForm({
  initialName,
  initialBio,
  initialLocation,
  initialSkills,
}: {
  initialName: string;
  initialBio: string;
  initialLocation: string;
  initialSkills: string[];
}) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [stage, setStage] = useState<"junior" | "senior">("junior");
  const [skills, setSkills] = useState<string[]>(initialSkills.slice(0, 4));
  const [fullName, setFullName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);
  const [location, setLocation] = useState(initialLocation);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const extra = skills.filter((s) => !STACK.includes(s));
  const options = [...STACK, ...extra];

  function toggleSkill(name: string) {
    setSkills((current) => {
      if (current.includes(name)) return current.filter((s) => s !== name);
      if (current.length >= 4) return current;
      return [...current, name];
    });
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await completeOnboarding({
        fullName,
        bio,
        location,
        skills,
      });
      if (!result.ok) {
        setError(result.error ?? "Could not save your profile. Try again.");
        return;
      }
      router.push(stage === "senior" ? "/apply-senior" : "/feed");
      router.refresh();
    });
  }

  return (
    <div style={{ width: "100%", maxWidth: 560 }}>
      <div style={{ display: "flex", gap: 6, marginBottom: 28 }} aria-hidden="true">
        <div style={{ flex: 1, height: 3, borderRadius: 2, background: "var(--fg)" }} />
        <div
          style={{
            flex: 1,
            height: 3,
            borderRadius: 2,
            background: step === 2 ? "var(--fg)" : "var(--border2)",
          }}
        />
      </div>

      {step === 1 ? (
        <>
          <h1 style={{ fontSize: 24, letterSpacing: "-.02em", marginBottom: 4 }}>
            What are you looking for in GroCode?
          </h1>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginBottom: 24 }}>
            Your feed, your mentors and your projects are sorted by your stack and interests.
          </p>

          <div className="section-title">Your stage as a developer</div>
          <div className="grid-2" style={{ marginBottom: 22 }}>
            <button
              type="button"
              className="card card-hover"
              aria-pressed={stage === "junior"}
              onClick={() => setStage("junior")}
              style={{
                textAlign: "left",
                cursor: "pointer",
                position: "relative",
                borderColor: stage === "junior" ? "var(--border3)" : undefined,
              }}
            >
              {stage === "junior" ? (
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: 14,
                    right: 14,
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    background: "var(--fg)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Check size={11} strokeWidth={3.4} color="#020202" />
                </span>
              ) : null}
              <Home size={22} strokeWidth={1.8} aria-hidden style={{ color: "var(--muted)", marginBottom: 10 }} />
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 3 }}>Junior / learning</div>
              <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>
                I want mentorship and projects to get real experience.
              </div>
            </button>

            <button
              type="button"
              className="card card-hover"
              aria-pressed={stage === "senior"}
              onClick={() => setStage("senior")}
              style={{
                textAlign: "left",
                cursor: "pointer",
                position: "relative",
                borderColor: stage === "senior" ? "var(--border3)" : undefined,
              }}
            >
              {stage === "senior" ? (
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: 14,
                    right: 14,
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    background: "var(--fg)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Check size={11} strokeWidth={3.4} color="#020202" />
                </span>
              ) : null}
              <Users size={22} strokeWidth={1.8} aria-hidden style={{ color: "var(--muted)", marginBottom: 10 }} />
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 3 }}>Senior</div>
              <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>
                I want to mentor 2-4 h a month and lead projects.
              </div>
            </button>
          </div>

          <div className="section-title">
            Primary stack{" "}
            <span style={{ textTransform: "none", letterSpacing: 0, color: "var(--dim)" }}>
              ({skills.length}/4)
            </span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 22 }}>
            {options.map((name) => (
              <button
                key={name}
                type="button"
                className={`tag tag-btn${skills.includes(name) ? " active" : ""}`}
                aria-pressed={skills.includes(name)}
                onClick={() => toggleSkill(name)}
              >
                {name}
              </button>
            ))}
          </div>

          {stage === "senior" ? (
            <p className="hint" style={{ marginBottom: 18 }}>
              Senior profiles are reviewed first. We will take you to the application next.
            </p>
          ) : null}

          <button
            type="button"
            className="btn btn-white btn-lg btn-block"
            onClick={() => setStep(2)}
            disabled={skills.length === 0}
          >
            Continue
            <ArrowRight size={17} aria-hidden />
          </button>
        </>
      ) : (
        <>
          <h1 style={{ fontSize: 24, letterSpacing: "-.02em", marginBottom: 4 }}>How should people find you?</h1>
          <p style={{ color: "var(--muted)", fontSize: 13.5, marginBottom: 24 }}>
            This is what seniors and teammates see on your public profile.
          </p>

          <div className="field">
            <label className="label" htmlFor="ob-name">Full name</label>
            <input
              id="ob-name"
              className="input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              maxLength={80}
              required
              autoComplete="name"
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="ob-bio">Short bio</label>
            <textarea
              id="ob-bio"
              className="textarea"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={300}
              placeholder="What you build, what you are learning, what you want next."
            />
            <div className="hint">{bio.length}/300</div>
          </div>
          <div className="field">
            <label className="label" htmlFor="ob-location">Location (optional)</label>
            <input
              id="ob-location"
              className="input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={80}
              placeholder="Madrid, remote…"
              autoComplete="address-level2"
            />
          </div>

          {error ? <p className="hint err" role="alert">{error}</p> : null}

          <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-dark" onClick={() => setStep(1)} disabled={pending}>
              Back
            </button>
            <button
              type="button"
              className="btn btn-white btn-lg"
              style={{ flex: 1 }}
              onClick={submit}
              disabled={pending || fullName.trim().length < 2}
            >
              {pending ? <Loader2 size={17} className="animate-spin" aria-hidden /> : null}
              {stage === "senior" ? "Finish and apply" : "Finish"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
