import { useEffect, useState } from "react";
import type { HealthResponse } from "@careermatch/shared";

const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${apiUrl}/health`)
      .then((res) => {
        if (!res.ok) throw new Error(`API returned ${res.status}`);
        return res.json() as Promise<HealthResponse>;
      })
      .then(setHealth)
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
        <h2>API status</h2>
        {health && (
          <p className="ok">
            Connected to {health.service} ({health.status})
          </p>
        )}
        {error && <p className="error">Could not reach API: {error}</p>}
        {!health && !error && <p>Checking connection...</p>}
      </section>
    </main>
  );
}
