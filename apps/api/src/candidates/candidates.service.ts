import { Injectable } from "@nestjs/common";
import { CandidateProfileSchema } from "@careermatch/shared";
import { PrismaService } from "../prisma/prisma.service.js";
import { candidateProfileSelect } from "./candidate-profile.select.js";

@Injectable()
export class CandidatesService {
  constructor(private readonly prisma: PrismaService) {}

  async listUnswiped(recruiterId: string) {
    const candidateProfiles = await this.prisma.candidateProfile.findMany({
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

    return CandidateProfileSchema.array().parse(candidateProfiles);
  }

  async listLiked(recruiterId: string) {
    return this.listBySwipeAction(recruiterId, "LIKE");
  }

  async listPassed(recruiterId: string) {
    return this.listBySwipeAction(recruiterId, "PASS");
  }

  private async listBySwipeAction(
    recruiterId: string,
    action: "LIKE" | "PASS",
  ) {
    const swipes = await this.prisma.swipe.findMany({
      where: {
        recruiterId,
        action,
      },
      orderBy: { createdAt: "desc" },
      select: {
        candidateProfile: {
          select: candidateProfileSelect,
        },
      },
    });

    return CandidateProfileSchema.array().parse(
      swipes.map((swipe) => swipe.candidateProfile),
    );
  }
}
