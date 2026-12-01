import { Router } from "express";

export function createHealthRouter({
  databaseHealthCheck = async () => false,
  logDatabaseHealthFailure = (requestId) => {
    process.stderr.write(`Database readiness check failed (requestId=${requestId})\n`);
  }
} = {}) {
  const router = Router();

  router.get("/live", (_request, response) => {
    response.status(200).json({ status: "live" });
  });

  router.get("/ready", async (request, response) => {
    try {
      const databaseAvailable = await databaseHealthCheck();

      if (databaseAvailable === true) {
        return response.status(200).json({
          status: "ready",
          dependencies: { database: "available" }
        });
      }
    } catch {
      // Keep internal database errors out of public health responses.
      logDatabaseHealthFailure(request.id);
    }

    return response.status(503).json({
      status: "not_ready",
      dependencies: { database: "unavailable" }
    });
  });

  return router;
}
