const ALLOWED_SVG_TAGS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'title',
  'desc',
]);

const URL_ATTRS = new Set(['href', 'xlink:href', 'src', 'style']);

const isSafeUrlRef = (value: string): boolean => {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return true;
  if (trimmed.startsWith('#')) return true;
  if (trimmed.startsWith('url(#') && trimmed.endsWith(')')) return true;
  return false;
};

const stripUnsafeSvgRegex = (raw: string): string => {
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignobject[\s\S]*?<\/foreignobject>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|xlink:href)\s*=\s*("javascript:[^"]*"|'javascript:[^']*')/gi, '')
    .replace(/(href|xlink:href)\s*=\s*("data:[^"]*"|'data:[^']*')/gi, '')
    .replace(/url\(\s*['"]?(?!#)[^)]+\)/gi, 'none');
};

/**
 * Sanitizes custom SVG markup by allow-listing safe vector elements and stripping
 * script tags, foreignObject nodes, inline event handlers, and unsafe URL references.
 */
export const sanitizeSvg = (rawSvg: string, forceStretch = false): string => {
  if (!rawSvg || typeof rawSvg !== 'string') return '';
  const trimmed = rawSvg.trim();
  if (!trimmed.toLowerCase().includes('<svg')) return '';

  // Node / non-DOM fallback (also used in unit tests)
  if (typeof DOMParser === 'undefined') {
    let cleaned = stripUnsafeSvgRegex(trimmed);
    if (forceStretch && !/preserveAspectRatio\s*=/i.test(cleaned)) {
      cleaned = cleaned.replace(/<svg\b/i, '<svg preserveAspectRatio="none"');
    }
    return cleaned;
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return '';

    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== 'svg') return '';

    const walkAndClean = (el: Element) => {
      const children = Array.from(el.children);
      for (const child of children) {
        const tag = child.tagName.toLowerCase();
        if (!ALLOWED_SVG_TAGS.has(tag)) {
          child.remove();
          continue;
        }
        walkAndClean(child);
      }

      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value;
        if (name.startsWith('on')) {
          el.removeAttribute(attr.name);
        } else if (name === 'style') {
          if (/expression\s*\(|javascript:|data:|@import|url\s*\(\s*['"]?(?!#)/i.test(val)) {
            el.removeAttribute(attr.name);
          }
        } else if (URL_ATTRS.has(name) && !isSafeUrlRef(val)) {
          el.removeAttribute(attr.name);
        }
      }
    };

    walkAndClean(root);

    if (forceStretch && !root.hasAttribute('preserveAspectRatio')) {
      root.setAttribute('preserveAspectRatio', 'none');
    }

    return new XMLSerializer().serializeToString(root);
  } catch {
    return '';
  }
};
