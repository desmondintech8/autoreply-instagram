// See planning/decisions.md#D-049

type ErrorLike = { code?: unknown; message?: unknown; cause?: unknown };

const CONNECTION_CODE =
  /^(ECONN|ETIMEDOUT|EPIPE|ENOTFOUND|EAI_AGAIN|08|57P0|53300)/;
const CONNECTION_MESSAGE =
  /timeout|terminated|connection (ended|closed)|max clients|not queryable/i;

function rootCause(error: unknown): ErrorLike {
  let current = (error ?? {}) as ErrorLike;
  for (let depth = 0; depth < 5 && current.cause; depth++) {
    current = current.cause as ErrorLike;
  }
  return current;
}

export function logDbFailure(where: string, error: unknown): string | null {
  const cause = rootCause(error);
  const code = typeof cause.code === "string" ? cause.code : null;
  const kind = isConnectionFailure(error) ? "connection" : "query";
  console.error(`[db] ${where} failed: ${kind} ${code ?? "no code"}`);
  return code;
}

export function isConnectionFailure(error: unknown): boolean {
  const cause = rootCause(error);
  if (typeof cause.code === "string" && CONNECTION_CODE.test(cause.code)) {
    return true;
  }
  return (
    typeof cause.message === "string" && CONNECTION_MESSAGE.test(cause.message)
  );
}

export function describeFailure(where: string, error: unknown): string {
  const code = logDbFailure(where, error);
  if (code === "28P01") {
    return "the database didn't accept the app's password. update DATABASE_URL in vercel, then redeploy.";
  }
  if (isConnectionFailure(error)) {
    return "lost the connection to the database, so this may not have saved. wait a few seconds and try again.";
  }
  return `something broke on our side${code ? ` (error ${code})` : ""}. try again, and check the vercel logs if it keeps happening.`;
}
