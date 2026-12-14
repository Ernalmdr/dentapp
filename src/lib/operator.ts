/**
 * The operator account that sends owner invitations for new clinics (src/db/create-clinic.ts).
 * It has no password and no clinic, so it cannot sign in; `.invalid` is a reserved domain,
 * so no one can own or receive mail at this address.
 */
export const OPERATOR_EMAIL = "sistem@dentasphere.invalid";
export const OPERATOR_NAME = "DentaSphere";
