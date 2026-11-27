import { useEffect, useState } from "react";
import type { CandidateProfile, SwipeAction } from "@careermatch/shared";

const apiUrl = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

type AppView = "review" | "liked";

function apiPath(path: string) {
  return `${apiUrl}${path}`;
}

export function App() {
  const [hasStartedReviewing, setHasStartedReviewing] = useState(false);
  const [candidateProfiles, setCandidateProfiles] = useState<CandidateProfile[]>(
    [],
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("login") === "failed" ? "Login failed. Try again." : null;
  });
  const [needsLogin, setNeedsLogin] = useState(false);
  const [view, setView] = useState<AppView>("review");
  const [menuOpen, setMenuOpen] = useState(false);
  const [likedProfiles, setLikedProfiles] = useState<CandidateProfile[]>([]);
  const [likedRequest, setLikedRequest] = useState(0);
  const [isLoadingLikes, setIsLoadingLikes] = useState(false);
  const [likesError, setLikesError] = useState<string | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    if (likedRequest === 0) return;

    let cancelled = false;

    fetch(apiPath("/liked-candidates"), { credentials: "include" })
      .then((res) => {
        if (res.status === 401) {
          if (!cancelled) {
            setNeedsLogin(true);
            setHasStartedReviewing(false);
            setMenuOpen(false);
          }
          return null;
        }
        if (!res.ok) throw new Error(`API returned ${res.status}`);
        return res.json() as Promise<CandidateProfile[]>;
      })
      .then((profiles) => {
        if (cancelled || !profiles) return;
        setLikedProfiles(profiles);
        setLikesError(null);
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setLikesError(`Could not load liked candidates: ${err.message}`);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLikes(false);
      });

    return () => {
      cancelled = true;
    };
  }, [likedRequest]);

  function openLikedCandidates() {
    setView("liked");
    setMenuOpen(false);
    setIsLoadingLikes(true);
    setLikesError(null);
    setLikedRequest((request) => request + 1);
  }

  function openReview() {
    setView("review");
    setMenuOpen(false);
  }

  useEffect(() => {
    let cancelled = false;

    fetch(apiPath("/candidate-profiles"), { credentials: "include" })
      .then((res) => {
        if (res.status === 401) {
          if (!cancelled) setNeedsLogin(true);
          return null;
        }
        if (!res.ok) throw new Error(`API returned ${res.status}`);
        return res.json() as Promise<CandidateProfile[]>;
      })
      .then((profiles) => {
        if (cancelled || !profiles) return;
        setCandidateProfiles(profiles);
        setCurrentIndex(0);
        setNeedsLogin(false);
        setError(null);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(`Could not reach API: ${err.message}`);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const currentProfile = candidateProfiles[currentIndex];
  const hasMoreCandidates = currentIndex < candidateProfiles.length;

  async function handleSwipe(action: SwipeAction) {
    if (!currentProfile || isSaving) return;

    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch(apiPath("/swipes"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateProfileId: currentProfile.id,
          action,
        }),
      });

      if (res.status === 401) {
        setNeedsLogin(true);
        setHasStartedReviewing(false);
        throw new Error("Your session expired. Log in again.");
      }

      if (!res.ok) {
        throw new Error(`Could not save swipe: API returned ${res.status}`);
      }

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

        {error && <p className="error">{error}</p>}

        {needsLogin ? (
          <a className="start-button" href={apiPath("/auth/login")}>
            Log in
          </a>
        ) : (
          <button
            type="button"
            className="start-button"
            disabled={isLoading || Boolean(error)}
            onClick={() => setHasStartedReviewing(true)}
          >
            {isLoading ? "Loading..." : "Start Reviewing"}
          </button>
        )}
      </main>
    );
  }

  return (
    <main className="review">
      <header className="review-topbar">
        <button
          type="button"
          className="menu-button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="app-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="menu-icon" aria-hidden="true" />
        </button>
        <p className="review-brand">CareerMatch</p>
        <a className="logout-link" href={apiPath("/auth/logout")}>
          Log out
        </a>
      </header>

      {menuOpen && (
        <>
          <button
            type="button"
            className="menu-backdrop"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <nav className="menu-panel" id="app-menu">
            <button
              type="button"
              className="menu-item"
              aria-current={view === "review" ? "page" : undefined}
              onClick={openReview}
            >
              Review Candidates
            </button>
            <button
              type="button"
              className="menu-item"
              aria-current={view === "liked" ? "page" : undefined}
              onClick={openLikedCandidates}
            >
              Liked Candidates
            </button>
          </nav>
        </>
      )}

      {view === "liked" ? (
        <section className="review-stage">
          {likesError && <p className="error">{likesError}</p>}

          {isLoadingLikes && <p className="empty-state">Loading liked candidates...</p>}

          {!isLoadingLikes && !likesError && likedProfiles.length === 0 && (
            <p className="empty-state">You have not liked any candidates yet.</p>
          )}

          {!isLoadingLikes && !likesError && likedProfiles.length > 0 && (
            <ul className="liked-list">
              {likedProfiles.map((profile) => (
                <li key={profile.id}>
                  <article className="review-card">
                    <video
                      className="review-video"
                      src={profile.videoUrl}
                      controls
                      playsInline
                      preload="metadata"
                    >
                      Your browser does not support embedded video.
                    </video>
                    <div className="review-details">
                      <p className="profile-name">
                        {profile.firstName} {profile.lastName}
                      </p>
                      <p className="profile-title">{profile.title}</p>
                      <p className="profile-location">{profile.location}</p>
                      <p className="profile-bio">{profile.bio}</p>
                      <p className="profile-skills">
                        Skills: {profile.skills.join(", ")}
                      </p>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
      <section className="review-stage">
        {error && <p className="error">{error}</p>}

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
      )}
    </main>
  );
}
