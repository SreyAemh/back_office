// domainSep.ts
export type ParsedDomain = {
  protocol: string;
  subdomain: string | null;
  root: string;
};

export function parseDomain(url: string): ParsedDomain {
  // Ensure URL has a protocol
  let workingURL = url;
  if (!/^https?:\/\//i.test(url)) {
    workingURL = "https://" + url;
  }

  let parsed: URL;
  try {
    parsed = new URL(workingURL);
  } catch {
    // Fallback: treat whole thing as root
    return { protocol: "", subdomain: null, root: "" };
  }

  const cleanProtocol = parsed.protocol.replace(":", "");
  const hostname = parsed.hostname; // no port
  const parts = hostname.split(".");

  let subdomain;
  let root = hostname;

  if (parts.length > 2) {
    subdomain = parts[0];
    root = parts.slice(1).join(".");
  }

  return {
    protocol: cleanProtocol,
    subdomain: subdomain || null,
    root,
  };
}