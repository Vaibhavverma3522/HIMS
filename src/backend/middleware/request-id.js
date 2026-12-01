import { randomUUID } from "node:crypto";

export function requestIdMiddleware(request, response, next) {
  request.id = randomUUID();
  response.set("X-Request-ID", request.id);
  next();
}
