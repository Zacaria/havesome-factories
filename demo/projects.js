// Logos of every shape: round, white on nothing, wide, tall, and a project without any.
const logo = (width, height, body) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 4}" height="${height * 4}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  );
export const projects = {
  shop: { name: 'Corner Shop', colour: '#e8565c' },
  bus: {
    name: 'Night Bus',
    colour: '#3f9bf0',
    logo: logo(
      24,
      24,
      '<circle cx="12" cy="12" r="12" fill="#ffd34d"/><path d="M15 4a9 9 0 1 0 5 13A9 9 0 0 1 15 4" fill="#17306b"/>',
    ),
  },
  garden: {
    name: 'Paper Garden',
    colour: '#46c46c',
    logo: logo(
      24,
      24,
      '<path d="M1 12 23 2 17 22 11 15z" fill="#fff"/><path d="M11 15 23 2 9 13v8z" fill="#b9f0d3"/>',
    ),
  },
  light: {
    name: 'Lighthouse',
    colour: '#f0a02c',
    logo: logo(
      12,
      24,
      '<path d="M4 8h4l2 16H2z" fill="#d8342a"/><path d="M3.4 13h5.2l.5 4H2.9z" fill="#fff"/><path d="M3 3h6v5H3z" fill="#222"/><path d="M4 0h4v3H4z" fill="#d8342a"/>',
    ),
  },
  tide: {
    name: 'Tide Tables',
    colour: '#b07cff',
    logo: logo(
      32,
      14,
      '<g fill="none" stroke="#2a1c66" stroke-width="4"><path d="M0 5q4-6 8 0t8 0 8 0 8 0"/><path d="M0 11q4-6 8 0t8 0 8 0 8 0"/></g>',
    ),
  },
};
