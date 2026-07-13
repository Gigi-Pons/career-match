import { z } from "zod";

export const PlayerPositionSchema = z.enum(["QB", "RB", "WR", "TE"]);
export type PlayerPosition = z.infer<typeof PlayerPositionSchema>;

export const PickDirectionSchema = z.enum(["OVER", "UNDER"]);
export type PickDirection = z.infer<typeof PickDirectionSchema>;

export const PickResultSchema = z.enum([
  "PENDING",
  "CORRECT",
  "WRONG",
  "PUSH",
  "VOID",
]);
export type PickResult = z.infer<typeof PickResultSchema>;

export const HealthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
