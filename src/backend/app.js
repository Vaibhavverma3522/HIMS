import { pathToFileURL } from "node:url";
import express from "express";
import { loadConfig } from "./config/index.js";
import { createDatabasePool } from "./database/connection.js";
import { requestIdMiddleware } from "./middleware/request-id.js";
import { createHealthRouter } from "./routes/health.js";

export function createApp({ databasePool, databaseHealthCheck, logDatabaseHealthFailure } = {}) {
  const app = express();
  const checkDatabase = databaseHealthCheck ?? (databasePool
    ? async () => {
        await databasePool.query({ text: "SELECT 1", query_timeout: 3_000 });
        return true;
      }
    : async () => false);

  app.use(requestIdMiddleware);
  app.use("/health", createHealthRouter({ databaseHealthCheck: checkDatabase, logDatabaseHealthFailure }));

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
  const databasePool = createDatabasePool();
  const app = createApp({ databasePool });

  const server = app.listen(port, () => {
    process.stdout.write(`HIMS API listening on port ${port}\n`);
  });

  const shutdown = () => {
    server.close(() => {
      databasePool.end().catch(() => {
        process.exitCode = 1;
      });
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer();
}
