import "dotenv/config";
import cors from "cors";
import express from "express";
import { CandidateProfileSchema } from "@careermatch/shared";
import { prisma } from "./db.js";

const app = express();
const port = Number(process.env.API_PORT ?? 3001);

app.use(cors());
app.use(express.json());

app.get("/candidate-profiles", async (_req, res) => {
  try {
    const candidateProfiles = await prisma.candidateProfile.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        title: true,
        location: true,
        skills: true,
        bio: true,
        videoUrl: true,
      },
    });

    res.json(CandidateProfileSchema.array().parse(candidateProfiles));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to load candidate profiles" });
  }
});

app.get("/", (_req, res) => {
  res.json({ message: "CareerMatch" });
});

app.listen(port, () => {
  console.log(`API running at http://localhost:${port}`);
});
