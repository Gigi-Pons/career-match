import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class RecruitersService {
  constructor(private readonly prisma: PrismaService) {}

  findByAuth0Id(auth0Id: string) {
    return this.prisma.recruiter.findUnique({
      where: { auth0Id },
    });
  }

  upsertFromAuth0(input: {
    auth0Id: string;
    email: string | null;
    name: string | null;
  }) {
    const { auth0Id, email, name } = input;

    return this.prisma.recruiter.upsert({
      where: { auth0Id },
      create: { auth0Id, email, name },
      update: {
        ...(email ? { email } : {}),
        ...(name ? { name } : {}),
      },
    });
  }
}
