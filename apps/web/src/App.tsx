import { useEffect, useState } from "react";
import type { CandidateProfile, SwipeAction } from "@careermatch/shared";

const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export function App() {
  const [hasStartedReviewing, setHasStartedReviewing] = useState(false);
  const [candidateProfiles, setCandidateProfiles] = useState<CandidateProfile[]>(
    [],
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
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

  async function handleSwipe(action: SwipeAction) {
    if (!currentProfile || isSaving) return;

    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch(`${apiUrl}/swipes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateProfileId: currentProfile.id,
          action,
        }),
      });

      if (!res.ok) throw new Error(`API returned ${res.status}`);

      setCurrentIndex((index) => index + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save swipe");
    } finally {
      setIsSaving(false);
    }
  }

  if (!hasStartedReviewing) {
    return (
      <main className="landing">
        <header className="landing-header">
          <p className="eyebrow">CareerMatch</p>
          <h1>Find candidates for the skills you need.</h1>
          <p className="subtitle">
            Watch short introduction videos and find candidates that fit your
            team.
          </p>
        </header>

        {error && <p className="error">Could not reach API: {error}</p>}

        <button
          type="button"
          className="start-button"
          disabled={isLoading || Boolean(error)}
          onClick={() => setHasStartedReviewing(true)}
        >
          {isLoading ? "Loading..." : "Start Reviewing"}
        </button>
      </main>
    );
  }

  return (
    <main className="review">
      <header className="review-topbar">
        <button
          type="button"
          className="menu-button"
          aria-label="Open menu"
        >
          <span className="menu-icon" aria-hidden="true" />
        </button>
        <p className="review-brand">CareerMatch</p>
      </header>

      <section className="review-stage">
        {error && <p className="error">Could not reach API: {error}</p>}

        {currentProfile && (
          <>
            <article className="review-card">
              <video
                key={currentProfile.id}
                className="review-video"
                src={currentProfile.videoUrl}
                controls
                autoPlay
                muted
                playsInline
                preload="metadata"
              >
                Your browser does not support embedded video.
              </video>

              <div className="review-details">
                <p className="profile-name">
                  {currentProfile.firstName} {currentProfile.lastName}
                </p>
                <p className="profile-title">{currentProfile.title}</p>
                <p className="profile-location">{currentProfile.location}</p>
                <p className="profile-bio">{currentProfile.bio}</p>
                <p className="profile-skills">
                  Skills: {currentProfile.skills.join(", ")}
                </p>
              </div>
            </article>

            <div className="actions">
              <button
                type="button"
                className="action-button pass"
                disabled={isSaving}
                onClick={() => handleSwipe("PASS")}
              >
                Pass
              </button>
              <button
                type="button"
                className="action-button like"
                disabled={isSaving}
                onClick={() => handleSwipe("LIKE")}
              >
                Like
              </button>
            </div>
          </>
        )}

        {!isLoading && !hasMoreCandidates && (
          <p className="empty-state">No more candidates to review.</p>
        )}
      </section>
    </main>
  );
}
