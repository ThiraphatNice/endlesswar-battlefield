import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { apiRouter } from "./routes/index.js";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.frontendOrigin }));
app.use(express.json({ limit: "100kb" }));
app.use("/api", apiRouter);

app.use((_request, response) => {
  response.status(404).json({ error: "Route not found" });
});

const handleError: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  if (error instanceof SyntaxError && "status" in error && error.status === 400) {
    response.status(400).json({ error: "Invalid JSON body" });
    return;
  }

  if (error instanceof Error && "status" in error && error.status === 413) {
    response.status(413).json({ error: "Request body too large" });
    return;
  }

  console.error(error);
  response.status(500).json({ error: "Internal server error" });
};

app.use(handleError);
