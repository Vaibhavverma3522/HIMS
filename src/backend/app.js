import { pathToFileURL } from "node:url";
import express from "express";
import { loadConfig } from "./config/index.js";
import { requestIdMiddleware } from "./middleware/request-id.js";
import { createHealthRouter } from "./routes/health.js";

export function createApp({ databaseHealthCheck, logDatabaseHealthFailure } = {}) {
  const app = express();

  app.use(requestIdMiddleware);
  app.use("/health", createHealthRouter({ databaseHealthCheck, logDatabaseHealthFailure }));

  app.use((request, response) => {
    response.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "The requested resource was not found.",
        requestId: request.id
      }
    });
  });

  return app;
}

function startServer() {
  const { port } = loadConfig();
  const app = createApp();

  app.listen(port, () => {
    process.stdout.write(`HIMS API listening on port ${port}\n`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer();
}
