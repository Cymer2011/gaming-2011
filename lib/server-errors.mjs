const SAFE_DATABASE_MESSAGES = {
  database_not_configured: "Account storage is not configured.",
  database_schema_missing: "Account storage has not been initialized.",
  database_unavailable: "Account storage is temporarily unavailable.",
};

const NETWORK_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
]);

export function getDatabaseFailure(error) {
  const code = typeof error?.code === "string" ? error.code : "";
  let failureCode;

  if (code === "DATABASE_NOT_CONFIGURED") {
    failureCode = "database_not_configured";
  } else if (["42P01", "3F000", "42703"].includes(code)) {
    failureCode = "database_schema_missing";
  } else if (/^[0-9A-Z]{5}$/.test(code) || NETWORK_ERROR_CODES.has(code)) {
    failureCode = "database_unavailable";
  } else if (error?.message === "DATABASE_URL is not configured.") {
    failureCode = "database_not_configured";
  } else {
    return null;
  }

  return {
    status: 503,
    code: failureCode,
    error: SAFE_DATABASE_MESSAGES[failureCode],
  };
}

function redact(message) {
  return message
    .replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, "[database URL redacted]")
    .replace(/\b(password|passwd|token|secret|api[_-]?key)\s*[:=]\s*([^\s,;]+)/gi, "$1=[redacted]")
    .slice(0, 500);
}

export function logServerError(context, error) {
  const message = error instanceof Error ? error.message : String(error ?? "Unknown error");
  console.error(`[${context}]`, {
    name: error instanceof Error ? error.name : "UnknownError",
    code: typeof error?.code === "string" ? error.code : undefined,
    message: redact(message),
  });
}
