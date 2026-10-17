/**
 * Standardized Date and Time Utilities for ProManage
 * 
 * Guarantees that all dates and times are formatted strictly in
 * Indian Standard Time (IST - Asia/Kolkata, UTC+5:30), completely
 * independent of the client machine's local operating system timezone or clock.
 */

const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Format a date/timestamp to IST time string (e.g., "10:30 AM", "02:15 PM")
 * @param {Date|string|number} dateInput 
 * @param {Object} options 
 * @returns {string} Formatted IST time or fallback empty string
 */
export const formatISTTime = (dateInput, options = {}) => {
  if (!dateInput) return '';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('en-IN', {
      timeZone: IST_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      ...options
    });
  } catch (err) {
    console.error('Error formatting IST time:', err);
    return '';
  }
};

/**
 * Format a date/timestamp to IST date string (e.g., "20/09/2026")
 * @param {Date|string|number} dateInput 
 * @param {Object} options 
 * @returns {string} Formatted IST date or 'N/A'
 */
export const formatISTDate = (dateInput, options = {}) => {
  if (!dateInput) return 'N/A';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-IN', {
      timeZone: IST_TIMEZONE,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      ...options
    });
  } catch (err) {
    console.error('Error formatting IST date:', err);
    return 'N/A';
  }
};

/**
 * Format a date/timestamp to combined IST Date & Time (e.g., "20/09/2026, 10:30 AM")
 * Automatically detects date-only entries (UTC midnight) to avoid confusing "05:30 AM" artifacts,
 * and extracts the real creation timestamp from MongoDB ObjectId if provided.
 * @param {Date|string|number} dateInput 
 * @param {string|Object} [fallbackId] Optional MongoDB ObjectId to extract true creation time
 * @returns {string} Formatted IST date and time or clean date
 */
export const formatISTDateTime = (dateInput, fallbackId = null) => {
  if (!dateInput && !fallbackId) return 'N/A';
  
  let d = dateInput ? new Date(dateInput) : null;
  
  // Check if d is invalid or represents midnight UTC (e.g., date-only string like "2026-09-18" or "2026-09-18T00:00:00.000Z")
  const isMidnightUTC = Boolean(d && !isNaN(d.getTime()) && 
    d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0);

  // If midnight UTC, the time portion was not explicitly recorded (it is just UTC 00:00:00 turning into IST 05:30 AM).
  // If a MongoDB ObjectId is available, extract the real creation timestamp from it:
  if ((!d || isNaN(d.getTime()) || isMidnightUTC) && fallbackId) {
    try {
      const idStr = String(fallbackId);
      if (idStr.length >= 8) {
        const timestampSec = parseInt(idStr.substring(0, 8), 16);
        if (!isNaN(timestampSec) && timestampSec > 0) {
          const extracted = new Date(timestampSec * 1000);
          if (!isNaN(extracted.getTime())) {
            d = extracted;
          }
        }
      }
    } catch {
      // fallback to original d
    }
  }

  if (!d || isNaN(d.getTime())) return 'N/A';

  const dateStr = formatISTDate(d);
  
  // If still midnight UTC and no real timestamp was extracted, do NOT show fake "05:30 am".
  // Just show the clean date!
  if (d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0) {
    return dateStr;
  }

  const timeStr = formatISTTime(d);
  return timeStr ? `${dateStr}, ${timeStr}` : dateStr;
};

/**
 * Returns today's date in YYYY-MM-DD format strictly evaluated in IST (Asia/Kolkata).
 * Useful for default values of <input type="date" /> to prevent previous-day skewing
 * when client computer is in UTC or a different timezone.
 * @returns {string} YYYY-MM-DD
 */
export const getTodayISTDateString = () => {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: IST_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(new Date()); // en-CA outputs YYYY-MM-DD
  } catch {
    return new Date().toISOString().split('T')[0];
  }
};

/**
 * Converts any date input to YYYY-MM-DD format strictly evaluated in IST (Asia/Kolkata).
 * Useful for prepopulating <input type="date" /> in edit forms without previous-day shift.
 * @param {Date|string|number} dateInput
 * @returns {string} YYYY-MM-DD or empty string
 */
export const toISTDateInputString = (dateInput) => {
  if (!dateInput) return '';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return '';
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: IST_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(d);
  } catch {
    return '';
  }
};

/**
 * Resolves the best display time for a payment or installment record in IST.
 * Inspects paymentDate, createdAt, or addedDate to ensure reliable time output,
 * avoiding UTC midnight "05:30 AM" artifact.
 * @param {Object} payment 
 * @returns {string} Formatted IST time (e.g., "10:30 AM") or empty string
 */
export const getPaymentDisplayTime = (payment) => {
  if (!payment) return '';
  if (payment.paymentDate) {
    const d = new Date(payment.paymentDate);
    if (!isNaN(d.getTime()) && (d.getUTCHours() !== 0 || d.getUTCMinutes() !== 0 || d.getUTCSeconds() !== 0)) {
      return formatISTTime(payment.paymentDate);
    }
  }
  if (payment.createdAt || payment.addedDate) {
    const d = new Date(payment.createdAt || payment.addedDate);
    if (!isNaN(d.getTime()) && (d.getUTCHours() !== 0 || d.getUTCMinutes() !== 0 || d.getUTCSeconds() !== 0)) {
      return formatISTTime(payment.createdAt || payment.addedDate);
    }
  }
  if (payment._id) {
    try {
      const idStr = String(payment._id);
      if (idStr.length >= 8) {
        const timestampSec = parseInt(idStr.substring(0, 8), 16);
        if (!isNaN(timestampSec) && timestampSec > 0) {
          return formatISTTime(new Date(timestampSec * 1000));
        }
      }
    } catch {}
  }
  return '';
};

/**
 * Returns the start and end dates of the current month in YYYY-MM-DD strictly evaluated in IST.
 * Completely immune to client laptop system timezone.
 * @param {Date|string} [refDate]
 * @returns {{ startDate: string, endDate: string }}
 */
export const getISTMonthRange = (refDate = new Date()) => {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: IST_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const istDate = formatter.format(new Date(refDate));
    const [year, month] = istDate.split('-');
    const y = parseInt(year, 10);
    const m = parseInt(month, 10);
    const lastDayNum = new Date(y, m, 0).getDate();
    return {
      startDate: `${year}-${month}-01`,
      endDate: `${year}-${month}-${String(lastDayNum).padStart(2, '0')}`,
    };
  } catch {
    const d = new Date(refDate);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const lastDayNum = new Date(y, d.getMonth() + 1, 0).getDate();
    return {
      startDate: `${y}-${m}-01`,
      endDate: `${y}-${m}-${String(lastDayNum).padStart(2, '0')}`,
    };
  }
};

/**
 * Returns the start (Monday) and end (Sunday) dates of the current week in YYYY-MM-DD strictly evaluated in IST.
 * Completely immune to client laptop system timezone and prevents in-place Date object mutation.
 * @param {Date|string} [refDate]
 * @returns {{ startDate: string, endDate: string }}
 */
export const getISTWeekRange = (refDate = new Date()) => {
  try {
    const d = new Date(refDate);
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: IST_TIMEZONE,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      weekday: 'short'
    }).formatToParts(d);
    const partMap = {};
    parts.forEach((p) => { partMap[p.type] = p.value; });
    const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const dayOfWeek = weekdayMap[partMap.weekday] ?? 1;
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    
    const istMidnight = new Date(parseInt(partMap.year, 10), parseInt(partMap.month, 10) - 1, parseInt(partMap.day, 10), 12, 0, 0);
    const monDate = new Date(istMidnight);
    monDate.setDate(istMidnight.getDate() + diffToMonday);
    
    const sunDate = new Date(monDate);
    sunDate.setDate(monDate.getDate() + 6);
    
    return {
      startDate: toISTDateInputString(monDate),
      endDate: toISTDateInputString(sunDate)
    };
  } catch {
    const now = new Date(refDate);
    const day = now.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const mon = new Date(now);
    mon.setDate(now.getDate() + diffToMonday);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    return {
      startDate: toISTDateInputString(mon),
      endDate: toISTDateInputString(sun)
    };
  }
};

