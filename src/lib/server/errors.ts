/** Domain errors thrown by the services and mapped to HTTP statuses in api.ts. Kept free of auth so scripts (src/db/seed.ts) can use the services. */

export class UnauthorizedError extends Error {
  constructor() {
    super("Unauthorized");
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Bu işlem için yetkiniz yok.") {
    super(message);
  }
}

/** A request that conflicts with the record's current state (shown to the user as is). */
export class ConflictError extends Error {}
