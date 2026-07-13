import cors from "cors";
import express, { Express } from "express";
import fs from "fs";
import path from "path";
import { env } from "../config/env";
import { errorMiddleware } from "./middleware/error";
import { ApiDeps, buildApiRouter } from "./routes/api";

export function buildApp(deps: ApiDeps): Express {
  const app = express();
  app.set("trust proxy", 1);
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.use("/api", buildApiRouter(deps));

  // Production: the API serves the built SPA from web/dist.
  if (env.isProduction) {
    const webDist = path.resolve(__dirname, "../../../web/dist");
    if (fs.existsSync(webDist)) {
      app.use(express.static(webDist));
      app.get("*", (_req, res) => res.sendFile(path.join(webDist, "index.html")));
    }
  }

  app.use(errorMiddleware);
  return app;
}
