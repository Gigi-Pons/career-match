import { Module } from "@nestjs/common";
import { CandidatesModule } from "./candidates/candidates.module.js";
import { PrismaModule } from "./prisma/prisma.module.js";
import { RecruitersModule } from "./recruiters/recruiters.module.js";
import { SwipesModule } from "./swipes/swipes.module.js";

@Module({
  imports: [PrismaModule, RecruitersModule, CandidatesModule, SwipesModule],
})
export class AppModule {}
