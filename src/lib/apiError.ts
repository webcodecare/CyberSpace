/**
 * Helpers that turn an RTK Query error into a message for the admin UI.
 * Two shapes exist on purpose: some screens show only `data.message`,
 * others also surface the first field-level validation error.
 */

type ApiErrorData = {
  message?: string;
  error?: { message: string; path: string }[];
};

/** `data.message` from the error, or `undefined` when there is none. */
export const apiMessage = (err: unknown): string | undefined =>
  (err as { data?: { message?: string } })?.data?.message;

/** First validation error as `path: message`, else `data.message`, else `fallback`. */
export const errMsg = (e: unknown, fallback: string): string => {
  const d = (e as { data?: ApiErrorData })?.data;
  const first = d?.error?.[0];
  return first?.path ? `${first.path}: ${first.message}` : (d?.message ?? fallback);
};
