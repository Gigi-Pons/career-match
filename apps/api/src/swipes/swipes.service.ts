import { Injectable } from "@nestjs/common";
import type { SwipeAction } from "@careermatch/shared";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class SwipesService {
  constructor(private readonly prisma: PrismaService) {}

  create(recruiterId: string, candidateProfileId: string, action: SwipeAction) {
    return this.prisma.swipe.create({
      data: {
        recruiterId,
        candidateProfileId,
        action,
      },
    });
  }

  async updatePassToLike(recruiterId: string, candidateProfileId: string) {
    const updated = await this.prisma.swipe.updateMany({
      where: {
        recruiterId,
        candidateProfileId,
        action: "PASS",
      },
      data: {
        action: "LIKE",
      },
    });

    if (updated.count === 0) {
      throw new Error("Failed to update swipe");
    }

    return this.prisma.swipe.findUnique({
      where: {
        recruiterId_candidateProfileId: {
          recruiterId,
          candidateProfileId,
        },
      },
    });
  }
}
