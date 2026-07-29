import { useEffect, useState } from "react";
import type { CandidateProfile } from "@careermatch/shared";

const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export function App() {
  const [candidateProfiles, setCandidateProfiles] = useState<CandidateProfile[]>(
    [],
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${apiUrl}/candidate-profiles`)
      .then((res) => {
        if (!res.ok) throw new Error(`API returned ${res.status}`);
        return res.json() as Promise<CandidateProfile[]>;
      })
      .then(setCandidateProfiles)
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <main className="app">
      <header>
        <p className="eyebrow">CareerMatch</p>
        <h1>Find candidates for the skills you need.</h1>
        <p className="subtitle">
          Watch short introduction videos and find candidates that fit your team.
        </p>
      </header>

      <section className="status-card">
        <h2>Candidate Profiles</h2>
        {error && <p className="error">Could not reach API: {error}</p>}
        {!error && candidateProfiles.length === 0 && (
          <p>Loading candidate profiles...</p>
        )}
        {candidateProfiles.map((candidateProfile) => (
          <article key={candidateProfile.id}>
            <p className="ok">
              {candidateProfile.firstName} {candidateProfile.lastName} —{" "}
              {candidateProfile.title}
            </p>
            <p>{candidateProfile.location}</p>
            <p>{candidateProfile.bio}</p>
            <p>Skills: {candidateProfile.skills.join(", ")}</p>
            <p>
              <a
                href={candidateProfile.videoUrl}
                target="_blank"
                rel="noreferrer"
              >
                Watch intro video
              </a>
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}
