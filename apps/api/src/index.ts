import "dotenv/config";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import {
  CandidateProfileSchema,
  CreateSwipeSchema,
  UpdatePassedSwipeSchema,
} from "@careermatch/shared";
import {
  createAuthRouter,
  discoverAuth0,
  loadRecruiter,
  readAuthEnv,
  requireAuth,
  sessionMiddleware,
} from "./auth/index.js";
import { prisma } from "./db.js";

const app = express();
const port = Number(process.env.API_PORT ?? 3001);

const candidateProfileSelect = {
  id: true,
  firstName: true,
  lastName: true,
  title: true,
  location: true,
  skills: true,
  bio: true,
  videoUrl: true,
} as const;

const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  console.error(err);
  if (res.headersSent) {
    next(err);
    return;
  }
  res.status(500).json({ message: "Internal server error" });
};

async function main() {
  const authEnv = readAuthEnv();
  const oidcConfig = await discoverAuth0(authEnv);

  app.use(
    cors({
      origin: authEnv.webOrigin,
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(sessionMiddleware(authEnv));
  app.use(loadRecruiter);
  app.use(createAuthRouter(oidcConfig, authEnv));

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
        select: candidateProfileSelect,
      });

      res.json(CandidateProfileSchema.array().parse(candidateProfiles));
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Failed to load candidate profiles" });
    }
  });

  app.get("/liked-candidates", requireAuth, async (req, res) => {
    try {
      const recruiterId = req.recruiter!.id;

      const likes = await prisma.swipe.findMany({
        where: {
          recruiterId,
          action: "LIKE",
        },
        orderBy: { createdAt: "desc" },
        select: {
          candidateProfile: {
            select: candidateProfileSelect,
          },
        },
      });

      const profiles = likes.map((like) => like.candidateProfile);
      res.json(CandidateProfileSchema.array().parse(profiles));
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Failed to load liked candidates" });
    }
  });

  app.get("/passed-candidates", requireAuth, async (req, res) => {
    try {
      const recruiterId = req.recruiter!.id;

      const passes = await prisma.swipe.findMany({
        where: {
          recruiterId,
          action: "PASS",
        },
        orderBy: { createdAt: "desc" },
        select: {
          candidateProfile: {
            select: candidateProfileSelect,
          },
        },
      });

      const profiles = passes.map((pass) => pass.candidateProfile);
      res.json(CandidateProfileSchema.array().parse(profiles));
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Failed to load passed candidates" });
    }
  });

  app.patch("/swipes", requireAuth, async (req, res) => {
    try {
      const body = UpdatePassedSwipeSchema.parse(req.body);
      const recruiterId = req.recruiter!.id;

      const updated = await prisma.swipe.updateMany({
        where: {
          recruiterId,
          candidateProfileId: body.candidateProfileId,
          action: "PASS",
        },
        data: {
          action: "LIKE",
        },
      });

      if (updated.count === 0) {
        res.status(400).json({ message: "Failed to update swipe" });
        return;
      }

      const swipe = await prisma.swipe.findUnique({
        where: {
          recruiterId_candidateProfileId: {
            recruiterId,
            candidateProfileId: body.candidateProfileId,
          },
        },
      });

      res.json(swipe);
    } catch (error) {
      console.error(error);
      res.status(400).json({ message: "Failed to update swipe" });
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

  app.use(errorHandler);

  app.listen(port, () => {
    console.log(`API running at http://localhost:${port}`);
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
