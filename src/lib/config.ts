/**
 * Temporary switches (reviewed 2026-12-11).
 *
 * Public registration is paused while the account flow is being reviewed:
 * every listing created so far came from automated probes rather than real
 * users. Admin sign-in stays available so the site can still be managed.
 * Flip back to true once registration is verified end to end.
 */
export const REGISTRATION_OPEN = false;
