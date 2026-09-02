/**
 * Escapes special regex characters in user-supplied search input to prevent ReDoS and Regex Injection attacks.
 *
 * @param {string} string - Raw user input string
 * @returns {string} - Escaped string safe to pass into new RegExp()
 */
export const escapeRegex = (string) => {
  if (!string || typeof string !== "string") return "";
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

/**
 * Creates a case-insensitive safe search query for MongoDB matching multiple fields.
 *
 * @param {string} search - Search query term
 * @param {string[]} fields - Array of schema field names to match
 * @returns {object} - MongoDB $or filter object or empty object if query is empty
 */
export const buildSafeSearchFilter = (search, fields = []) => {
  if (!search || typeof search !== "string" || !search.trim()) return {};
  const safeSearch = escapeRegex(search.trim());
  const regex = new RegExp(safeSearch, "i");
  return {
    $or: fields.map((field) => ({ [field]: regex })),
  };
};

export default {
  escapeRegex,
  buildSafeSearchFilter,
};
