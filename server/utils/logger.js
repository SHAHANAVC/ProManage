/**
 * Structured Logging Utility for ProManage
 * Provides formatted timestamps, log levels, and automatic masking of sensitive credentials.
 */

const SENSITIVE_KEYS = ["password", "token", "refreshToken", "accessToken", "otp", "resetPasswordOTP", "secret"];

/**
 * Recursively masks sensitive fields in logged objects
 */
const maskSensitiveData = (data) => {
  if (!data || typeof data !== "object") return data;
  if (Array.isArray(data)) return data.map(maskSensitiveData);

  const masked = { ...data };
  for (const key of Object.keys(masked)) {
    if (SENSITIVE_KEYS.some((s) => key.toLowerCase().includes(s.toLowerCase()))) {
      masked[key] = "[PROTECTED]";
    } else if (typeof masked[key] === "object" && masked[key] !== null) {
      masked[key] = maskSensitiveData(masked[key]);
    }
  }
  return masked;
};

const formatMessage = (level, message, meta = null) => {
  const timestamp = new Date().toISOString();
  let log = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
  if (meta) {
    try {
      const safeMeta = maskSensitiveData(meta);
      log += ` | ${JSON.stringify(safeMeta)}`;
    } catch {
      // ignore json serialization errors
    }
  }
  return log;
};

export const logger = {
  info: (message, meta = null) => {
    console.log(formatMessage("INFO", message, meta));
  },
  warn: (message, meta = null) => {
    console.warn(formatMessage("WARN", message, meta));
  },
  error: (message, error = null) => {
    let meta = null;
    if (error instanceof Error) {
      meta = { message: error.message, stack: process.env.NODE_ENV !== "production" ? error.stack : undefined };
    } else if (error) {
      meta = error;
    }
    console.error(formatMessage("ERROR", message, meta));
  },
  debug: (message, meta = null) => {
    if (process.env.NODE_ENV !== "production") {
      console.log(formatMessage("DEBUG", message, meta));
    }
  },
};

export default logger;
