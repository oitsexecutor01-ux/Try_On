/**
 * Optimize Cloudinary delivery URLs without removing alpha transparency.
 * Uses f_auto (preserves PNG/WebP transparency) and q_auto, plus c_limit sizing.
 */
export function optimizeCloudinaryUrl(url, { width = 800 } = {}) {
  if (!url || typeof url !== 'string') return '';

  const marker = '/image/upload/';
  if (!url.includes('res.cloudinary.com') || !url.includes(marker)) {
    return url;
  }

  const [prefix, rest] = url.split(marker);
  // Avoid double-injecting transformations if already present
  if (/^(f_|q_|w_|c_|fl_)/.test(rest)) {
    return url;
  }

  const transforms = [`f_auto`, `q_auto`, `c_limit`, `w_${width}`].join(',');
  return `${prefix}${marker}${transforms}/${rest}`;
}
