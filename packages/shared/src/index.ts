import { z } from "zod";

export const CandidateProfileSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  title: z.string(),
  location: z.string(),
  skills: z.array(z.string()),
  bio: z.string(),
  videoUrl: z.string(),
});
export type CandidateProfile = z.infer<typeof CandidateProfileSchema>;
