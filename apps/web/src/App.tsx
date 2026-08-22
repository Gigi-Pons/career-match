import { useEffect, useState } from "react";
import type { CandidateProfile } from "@careermatch/shared";

const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export function App() {
  const [candidateProfiles, setCandidateProfiles] = useState<CandidateProfile[]>(
    [],
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${apiUrl}/candidate-profiles`)
      .then((res) => {
        if (!res.ok) throw new Error(`API returned ${res.status}`);
        return res.json() as Promise<CandidateProfile[]>;
      })
      .then((profiles) => {
        setCandidateProfiles(profiles);
        setCurrentIndex(0);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  const currentProfile = candidateProfiles[currentIndex];
  const hasMoreCandidates = currentIndex < candidateProfiles.length;

  function advanceToNextCandidate() {
    setCurrentIndex((index) => index + 1);
  }

  return (
    <main className="app">
      <header>
        <p className="eyebrow">CareerMatch</p>
        <h1>Find candidates for the skills you need.</h1>
        <p className="subtitle">
          Watch short introduction videos and find candidates that fit your team.
        </p>
      </header>

      <section className="feed">
        {error && <p className="error">Could not reach API: {error}</p>}
        {isLoading && !error && <p>Loading candidate profiles...</p>}

        {!isLoading && !error && currentProfile && (
          <>
            <article className="profile-card">
              <p className="profile-name">
                {currentProfile.firstName} {currentProfile.lastName}
              </p>
              <p className="profile-title">{currentProfile.title}</p>
              <p className="profile-location">{currentProfile.location}</p>
              <p className="profile-bio">{currentProfile.bio}</p>
              <p className="profile-skills">
                Skills: {currentProfile.skills.join(", ")}
              </p>
              <video
                key={currentProfile.id}
                className="profile-video"
                src={currentProfile.videoUrl}
                controls
                playsInline
                preload="metadata"
              >
                Your browser does not support embedded video.
              </video>
            </article>

            <div className="actions">
              <button
                type="button"
                className="action-button pass"
                onClick={advanceToNextCandidate}
              >
                Pass
              </button>
              <button
                type="button"
                className="action-button like"
                onClick={advanceToNextCandidate}
              >
                Like
              </button>
            </div>
          </>
        )}

        {!isLoading && !error && !hasMoreCandidates && (
          <p className="empty-state">No more candidates to review.</p>
        )}
      </section>
    </main>
  );
}
