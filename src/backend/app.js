import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import express from "express";

export function createApp() {
  const app = express();

  app.use((request, response) => {
    const requestId = request.id ?? randomUUID();

    response.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "The requested resource was not found.",
        requestId
      }
    });
  });

  return app;
}

function startServer() {
  const app = createApp();
  const port = Number(process.env.PORT ?? 3000);

  app.listen(port, () => {
    process.stdout.write(`HIMS API listening on port ${port}\n`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer();
}
