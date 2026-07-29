import "dotenv/config";
import cors from "cors";
import express from "express";
import { CandidateProfileSchema } from "@careermatch/shared";

const app = express();
const port = Number(process.env.API_PORT ?? 3001);

app.use(cors());
app.use(express.json());

app.get("/candidate-profiles", (_req, res) => {
  const payload = CandidateProfileSchema.array().parse([
    {
      id: "1",
      firstName: "Alex",
      lastName: "Rivera",
      title: "Full Stack Developer",
      location: "Austin, TX",
      skills: ["TypeScript", "React", "Node.js", "PostgreSQL"],
      bio: "Full stack developer with 6 years of experience building scalable web applications.",
      videoUrl: "https://example.com/videos/alex-rivera.mp4",
    },
  ]);
  res.json(payload);
});

app.get("/", (_req, res) => {
  res.json({ message: "CareerMatch" });
});

app.listen(port, () => {
  console.log(`API running at http://localhost:${port}`);
});
