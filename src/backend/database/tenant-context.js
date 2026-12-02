const tenantContexts = new WeakSet();

/** Build tenant scope from authenticated account/session state supplied by server code. */
export function createTenantContext(session) {
  if (!session || session.scopeType !== "hospital" || session.hospitalId === undefined || session.hospitalId === null) {
    throw new TypeError("An authenticated hospital session is required for tenant data access.");
  }

  const hospitalId = String(session.hospitalId);
  const userAccountId = String(session.userAccountId ?? "");
  if (!/^\d+$/.test(hospitalId) || BigInt(hospitalId) < 1n || !/^\d+$/.test(userAccountId) || BigInt(userAccountId) < 1n) {
    throw new TypeError("Authenticated session has an invalid account or hospital scope.");
  }

  const context = Object.freeze({
    scopeType: "hospital",
    hospitalId,
    userAccountId
  });
  tenantContexts.add(context);
  return context;
}

export function requireTenantContext(context) {
  if (!tenantContexts.has(context)) {
    throw new TypeError("Tenant data access requires an authenticated hospital context created by the server.");
  }
  return context.hospitalId;
}
