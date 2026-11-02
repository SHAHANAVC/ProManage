/**
 * SEO / Web Crawler configuration for https://trynx.trycodeinnovations.com/
 * Disallows all search engines and web crawlers from indexing the entire domain.
 */
export const robotsConfig = {
  host: "https://trynx.trycodeinnovations.com",
  userAgent: "*",
  disallow: ["/"],
  allow: [],
};

export default function robots() {
  return robotsConfig;
}
