/**
 * Server-side IST Date Utilities for ProManage
 * 
 * Guarantees that query ranges, start-of-day/month boundaries, and date parsing
 * are strictly evaluated in Indian Standard Time (Asia/Kolkata, UTC+05:30),
 * regardless of whether Node.js or MongoDB runs on a UTC cloud server or local machine.
 */

export const IST_TIMEZONE = "Asia/Kolkata";
export const IST_OFFSET = "+05:30";

/**
 * Parses a YYYY-MM-DD or date string to the exact start of day in IST (00:00:00.000+05:30)
 */
export const parseISTStartOfDay = (dateInput) => {
  if (!dateInput) return null;
  const trimmed = String(dateInput).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T00:00:00.000+05:30`);
  }
  const d = new Date(trimmed);
  if (isNaN(d.getTime())) return null;
  const istDateStr = d.toLocaleDateString("en-CA", { timeZone: IST_TIMEZONE });
  return new Date(`${istDateStr}T00:00:00.000+05:30`);
};

/**
 * Parses a YYYY-MM-DD or date string to the exact end of day in IST (23:59:59.999+05:30)
 */
export const parseISTEndOfDay = (dateInput) => {
  if (!dateInput) return null;
  const trimmed = String(dateInput).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T23:59:59.999+05:30`);
  }
  const d = new Date(trimmed);
  if (isNaN(d.getTime())) return null;
  const istDateStr = d.toLocaleDateString("en-CA", { timeZone: IST_TIMEZONE });
  return new Date(`${istDateStr}T23:59:59.999+05:30`);
};

/**
 * Returns reference timestamp's start of month in IST (1st of month at 00:00:00.000+05:30)
 */
export const getStartOfISTMonth = (refDate = new Date()) => {
  const istDateStr = refDate.toLocaleDateString("en-CA", { timeZone: IST_TIMEZONE });
  const [y, m] = istDateStr.split("-");
  return new Date(`${y}-${m}-01T00:00:00.000+05:30`);
};

/**
 * Returns reference timestamp's start of day in IST (00:00:00.000+05:30)
 */
export const getStartOfISTDay = (refDate = new Date()) => {
  const istDateStr = refDate.toLocaleDateString("en-CA", { timeZone: IST_TIMEZONE });
  return new Date(`${istDateStr}T00:00:00.000+05:30`);
};

/**
 * Normalizes input date to preserve exact current time when today is selected,
 * or retains IST hours/minutes for backdated dates to ensure proper time-based sorting.
 */
export const normalizeISTDate = (rawDate) => {
  if (!rawDate) return new Date();
  if (rawDate instanceof Date && !isNaN(rawDate.getTime())) return rawDate;

  if (typeof rawDate === "string") {
    const trimmed = rawDate.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const now = new Date();
      const istToday = now.toLocaleDateString("en-CA", { timeZone: IST_TIMEZONE });
      if (trimmed === istToday) {
        return now;
      }
      try {
        const istTime = now.toLocaleTimeString("en-GB", { timeZone: IST_TIMEZONE, hour12: false });
        const isoWithIST = `${trimmed}T${istTime}+05:30`;
        const parsedWithIST = new Date(isoWithIST);
        if (!isNaN(parsedWithIST.getTime())) {
          return parsedWithIST;
        }
      } catch {
        // Fallback below
      }
      return new Date(`${trimmed}T12:00:00.000+05:30`);
    }
  }

  const parsed = new Date(rawDate);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};
