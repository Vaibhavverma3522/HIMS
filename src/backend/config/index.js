const DEFAULT_PORT = 3000;

export function loadConfig(env = process.env) {
  const rawPort = env.PORT;

  if (rawPort === undefined) {
    return Object.freeze({ port: DEFAULT_PORT });
  }

  if (!/^\d+$/.test(rawPort)) {
    throw new Error("Invalid PORT: expected an integer between 1 and 65535.");
  }

  const port = Number(rawPort);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid PORT: expected an integer between 1 and 65535.");
  }

  return Object.freeze({ port });
}
