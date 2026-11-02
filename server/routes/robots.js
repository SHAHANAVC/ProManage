import express from "express";

const router = express.Router();

export const DEFAULT_DOMAIN = "https://trynx.trycodeinnovations.com";

/**
 * SEO / Web crawler indexing rules for https://trynx.trycodeinnovations.com/
 * Disallows search engine indexing across the entire domain.
 */
export const ROBOTS_CONFIG = {
  host: DEFAULT_DOMAIN,
  userAgent: "*",
  disallow: ["/"],
  allow: [],
};

/**
 * Generate formatted robots.txt content string
 * @param {string} [baseUrl]
 * @returns {string}
 */
export const generateRobotsTxt = (baseUrl = DEFAULT_DOMAIN) => {
  const targetUrl = baseUrl || DEFAULT_DOMAIN;
  const lines = [
    `# Web crawler indexing rules for ${targetUrl}`,
    `User-agent: ${ROBOTS_CONFIG.userAgent}`,
    ...ROBOTS_CONFIG.disallow.map((route) => `Disallow: ${route}`),
    ...ROBOTS_CONFIG.allow.map((route) => `Allow: ${route}`),
  ];

  if (targetUrl) {
    const cleanHost = targetUrl.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    lines.push(`Host: ${cleanHost}`);
  }

  return lines.join("\n") + "\n";
};

/**
 * Controller handler for serving robots.txt with text/plain content type
 */
export const getRobotsTxt = (req, res) => {
  const host = req.get("host");
  const protocol = req.protocol || "https";
  const baseUrl = process.env.BASE_URL || (host ? `${protocol}://${host}` : DEFAULT_DOMAIN);

  const content = generateRobotsTxt(baseUrl);
  res.type("text/plain; charset=utf-8").send(content);
};

// Handle both GET / and direct handler invocation
router.get("/", getRobotsTxt);

export default router;
