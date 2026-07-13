import { useEffect, useState } from "react";
import type { Profile } from "@careermatch/shared";

const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export function App() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${apiUrl}/profiles`)
      .then((res) => {
        if (!res.ok) throw new Error(`API returned ${res.status}`);
        return res.json() as Promise<Profile[]>;
      })
      .then(setProfiles)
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
        <h2>Profiles</h2>
        {error && <p className="error">Could not reach API: {error}</p>}
        {!error && profiles.length === 0 && <p>Loading profiles...</p>}
        {profiles.map((profile) => (
          <article key={profile.id}>
            <p className="ok">
              {profile.firstName} {profile.lastName} — {profile.title}
            </p>
            <p>{profile.location}</p>
            <p>{profile.bio}</p>
            <p>Skills: {profile.skills.join(", ")}</p>
            <p>
              <a href={profile.videoUrl} target="_blank" rel="noreferrer">
                Watch intro video
              </a>
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}
