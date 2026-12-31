// A project's tile: its logo, or its initials on a dithered pattern drawn from its key.
import { h } from './kit.js';

export function projectInitials(name) {
  const words = String(name || '')
    .split(/[\s\-_.]+/u)
    .filter(Boolean);
  return (
    words.length > 1
      ? Array.from(words[0])[0] + Array.from(words[1])[0]
      : Array.from(words[0] || '')
          .slice(0, 2)
          .join('')
  ).toUpperCase();
}
const logoPaths = new Map();
export function logoPattern(slug) {
  if (logoPaths.has(slug)) return logoPaths.get(slug);
  let hash = 2166136261;
  for (const c of Array.from(slug || '')) hash = Math.imul(hash ^ c.codePointAt(0), 16777619) >>> 0;
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5],
    direction = hash % 4;
  let d = '';
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const level = [15 - x, x, 15 - y, y][direction];
      if (bayer[(y % 4) * 4 + (x % 4)] <= level) d += `M${x * 2} ${y * 2}h2v2h-2z`;
    }
  const value = {
    d,
    color: ['var(--amber)', 'var(--blue)', 'var(--purple)', 'var(--green)', 'var(--yellow)'][
      hash % 5
    ],
  };
  logoPaths.set(slug, value);
  return value;
}
export function ProjectLogo({ item, size }) {
  const pattern = logoPattern(item.project_slug);
  return h(
    'span',
    { className: 'project-logo', 'aria-hidden': true, style: { width: size, height: size } },
    item.logo
      ? h('img', { src: item.logo, alt: '' })
      : h(
          'svg',
          { viewBox: '0 0 32 32' },
          h('path', { d: pattern.d, fill: item.colour || pattern.color }),
          item.project &&
            h(
              'text',
              {
                x: 16,
                y: 17,
                textAnchor: 'middle',
                dominantBaseline: 'central',
                className: 'logo-initials',
              },
              projectInitials(item.project),
            ),
        ),
  );
}
