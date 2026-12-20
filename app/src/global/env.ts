/**
 * App environment switch, set via `VITE_APP_ENV`:
 *   dev -> Firebase emulators
 *   prd -> the real VITE_FIREBASE_* project (default, safe for production builds)
 * `scripts/dev.sh` sets `VITE_APP_ENV=dev` automatically.
 */
export const IS_DEV = import.meta.env.VITE_APP_ENV === "dev";
