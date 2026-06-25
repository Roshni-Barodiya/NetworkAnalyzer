/**
 * GeoIP Enrichment (Extra Feature)
 * Uses ip-api.com free tier to add country/ISP info to IPs.
 * Caches results in memory to avoid hammering the API.
 * Free tier: 45 requests/minute (no key needed).
 */

const cache = new Map(); // { ip: { country, isp, city, ts } }
const CACHE_TTL = 3600 * 1000; // 1 hour

async function lookupIp(ip) {
  // Skip private/reserved IPs
  if (isPrivateIp(ip)) return null;

  // Check cache
  const cached = cache.get(ip);
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return cached;
  }

  try {
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=country,city,isp,org`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.status === 'fail') return null;

    const result = {
      country: data.country || null,
      city: data.city || null,
      isp: data.isp || data.org || null,
      ts: Date.now(),
    };
    cache.set(ip, result);
    return result;
  } catch {
    return null;
  }
}

function isPrivateIp(ip) {
  return (
    ip.startsWith('192.168.') ||
    ip.startsWith('10.') ||
    ip.startsWith('172.16.') ||
    ip.startsWith('127.') ||
    ip === '::1' ||
    ip === 'localhost'
  );
}

module.exports = { lookupIp };
