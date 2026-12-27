import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module.js";
import { RecruitersService } from "./recruiters.service.js";

@Module({
  imports: [PrismaModule],
  providers: [RecruitersService],
  exports: [RecruitersService],
})
export class RecruitersModule {}
