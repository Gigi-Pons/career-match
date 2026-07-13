import "dotenv/config";
import cors from "cors";
import express from "express";
import { HealthResponseSchema } from "@careermatch/shared";

const app = express();
const port = Number(process.env.API_PORT ?? 3001);

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  const payload = HealthResponseSchema.parse({
    status: "ok",
    service: "CareerMatch",
  });
  res.json(payload);
});

app.get("/", (_req, res) => {
  res.json({ message: "CareerMatch" });
});

app.listen(port, () => {
  console.log(`API running at http://localhost:${port}`);
});
