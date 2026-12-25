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

export const SwipeActionSchema = z.enum(["LIKE", "PASS"]);
export type SwipeAction = z.infer<typeof SwipeActionSchema>;

export const CreateSwipeSchema = z.object({
  candidateProfileId: z.string().min(1),
  action: SwipeActionSchema,
});
export type CreateSwipe = z.infer<typeof CreateSwipeSchema>;

export const UpdatePassedSwipeSchema = z.object({
  candidateProfileId: z.string().min(1),
});
export type UpdatePassedSwipe = z.infer<typeof UpdatePassedSwipeSchema>;
