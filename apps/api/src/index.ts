import "dotenv/config";
import cors from "cors";
import express from "express";
import {
  CandidateProfileSchema,
  CreateSwipeSchema,
} from "@careermatch/shared";
import { prisma } from "./db.js";

const DEMO_RECRUITER_ID = "demo-recruiter";

const app = express();
const port = Number(process.env.API_PORT ?? 3001);

app.use(cors());
app.use(express.json());

app.get("/candidate-profiles", async (_req, res) => {
  try {
    const candidateProfiles = await prisma.candidateProfile.findMany({
      where: {
        swipes: {
          none: {
            recruiterId: DEMO_RECRUITER_ID,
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

app.post("/swipes", async (req, res) => {
  try {
    const body = CreateSwipeSchema.parse(req.body);

    const swipe = await prisma.swipe.create({
      data: {
        recruiterId: DEMO_RECRUITER_ID,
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
