import "dotenv/config";
import cors from "cors";
import express from "express";
import {
  CandidateProfileSchema,
  CreateSwipeSchema,
} from "@careermatch/shared";
import { requireAuth } from "./auth/index.js";
import { prisma } from "./db.js";

const app = express();
const port = Number(process.env.API_PORT ?? 3001);

app.use(cors());
app.use(express.json());

// Auth0 session middleware will attach req.recruiter before requireAuth.
// Until then, these routes return 401 (demo-recruiter identity removed).

app.get("/candidate-profiles", requireAuth, async (req, res) => {
  try {
    const recruiterId = req.recruiter!.id;

    const candidateProfiles = await prisma.candidateProfile.findMany({
      where: {
        swipes: {
          none: {
            recruiterId,
          },
        },
      },
      orderBy: { createdAt: "asc" },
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

app.post("/swipes", requireAuth, async (req, res) => {
  try {
    const body = CreateSwipeSchema.parse(req.body);
    const recruiterId = req.recruiter!.id;

    const swipe = await prisma.swipe.create({
      data: {
        recruiterId,
        candidateProfileId: body.candidateProfileId,
        action: body.action,
      },
    });

    res.status(201).json(swipe);
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Failed to save swipe" });
  }
});

app.get("/", (_req, res) => {
  res.json({ message: "CareerMatch" });
});

app.listen(port, () => {
  console.log(`API running at http://localhost:${port}`);
});
