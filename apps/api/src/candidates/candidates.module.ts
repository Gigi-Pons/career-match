import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module.js";
import { CandidatesService } from "./candidates.service.js";

@Module({
  imports: [PrismaModule],
  providers: [CandidatesService],
  exports: [CandidatesService],
})
export class CandidatesModule {}
