import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module.js";
import { SwipesService } from "./swipes.service.js";

@Module({
  imports: [PrismaModule],
  providers: [SwipesService],
  exports: [SwipesService],
})
export class SwipesModule {}
