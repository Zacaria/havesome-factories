// The landing page: the text of content/landing.md in the tower's storeys. landing.jsx then brings the scenes to life.
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const esc = (s) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const inline = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
const colour = (code) =>
  code
    .split(/('[^'\n]*'|"[^"\n]*"|\/\/ .*|\b(?:const|import|from)\b)/)
    .map((s, i) =>
      i % 2
        ? `<span class="${/^['"]/.test(s) ? 'str' : s[0] === '/' ? 'rem' : 'kw'}">${esc(s)}</span>`
        : esc(s),
    )
    .join('');
const row = (line, tag) =>
  `<tr>${line
    .split('|')
    .slice(1, -1)
    .map((cell) => `<${tag}>${inline(cell.trim())}</${tag}>`)
    .join('')}</tr>`;

// The Markdown this one file uses, nothing more. « (run) » or « (save) » gives the next code block its copy button.
export function render(text) {
  let copy = false;
  return text
    .split(/^(```\w+\n[\s\S]*?^```)$/m)
    .map((part, i) => {
      if (i % 2) {
        const [, code] = part.match(/^```\w+\n([\s\S]*?)\n?```$/),
          out = `<div class="code">${copy ? '<button class="copy" type="button">Copy</button>' : ''}<pre><code>${colour(code)}</code></pre></div>`;
        copy = false;
        return out;
      }
      return part
        .trim()
        .split(/\n{2,}/)
        .filter(Boolean)
        .map((block) => {
          if (/\((run|save)\)$/.test(block)) {
            copy = true;
            block = block.replace(/ ?\((run|save)\)$/, '');
            if (!block) return '';
          }
          if (block.startsWith('<details>')) return block.replace(/\n/g, '') + '<div class="fold">';
          if (block === '</details>') return '</div></details>';
          const lines = block.split('\n');
          if (lines[0][0] === '|')
            return `<table${lines[0].split('|').length > 5 ? ' class="wide"' : ''}><thead>${row(lines[0], 'th')}</thead><tbody>${lines
              .slice(2)
              .map((l) => row(l, 'td'))
              .join('')}</tbody></table>`;
          return `<p>${inline(block)}</p>`;
        })
        .join('\n');
    })
    .join('\n');
}

// Repeats until nothing changes, so that removing a comment never leaves the start of another one.
export function uncomment(text) {
  let before;
  do {
    before = text;
    text = text.replace(/<!--[\s\S]*?-->\n?/g, '');
  } while (text !== before);
  return text;
}

export async function parts() {
  const text = uncomment(await read('../../content/landing.md'));
  return Object.fromEntries(
    text
      .split(/^## /m)
      .slice(1)
      .map((s) => {
        const at = s.indexOf('\n');
        return [s.slice(0, at), s.slice(at).trim()];
      }),
  );
}
// What each scene does with each capability, from the API's own table.
async function effects() {
  const lines = (await read('../../docs/api.md'))
      .split('## Capabilities')[1]
      .split('\n')
      .filter((l) => l[0] === '|')
      .slice(0, 9),
    cells = (l) =>
      l
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim().replaceAll('`', ''));
  const ids = cells(lines[0]).slice(1),
    rows = lines.slice(2).map(cells);
  return Object.fromEntries(
    ids.map((id, i) => [id, Object.fromEntries(rows.map((r) => [r[0], r[i + 1]]))]),
  );
}

export async function page() {
  const md = await parts(),
    css = await read('./style.css'),
    field = (name) => md.Page.match(new RegExp(`^- ${name}: (.*)$`, 'm'))[1];
  const [title, description] = [field('Title'), field('Description')],
    url = 'https://zacaria.github.io/havesome-factories/',
    repo = 'https://github.com/Zacaria/havesome-factories';
  const [h1, lead, what, actions, terms] = md.Hero.split(/\n{2,}/).map((s) => s.replace(/^# /, ''));
  const nav = field('Navigation')
    .split(' · ')
    .map((name) => `<a href="${name === 'GitHub' ? repo : '#' + name.toLowerCase()}">${name}</a>`)
    .join('');
  const storey = (name, body) => {
    const [head, ...rest] = md[name].split(/\n{2,}/),
      say = rest[0].startsWith('- ') ? '' : rest.shift(),
      id = name.toLowerCase().replaceAll(' ', '-');
    return `<section class="storey" id="${id}"><p class="slab" aria-hidden="true">${name}</p><div class="inside"><h2>${inline(head.replace('### ', ''))}</h2>${say && `<p class="say">${inline(say)}</p>`}\n${body(rest.join('\n\n'))}</div></section>`;
  };
  const scenes = (text) =>
    `<ul class="lines">${text
      .split('\n')
      .map((l) => {
        const [, id] = l.match(/\(`(\w+)`\)/);
        return `<li data-scene="${id}">${inline(l.slice(2))}</li>`;
      })
      .join('')}</ul><div id="lift"></div>`;
  const inputs = (text) => {
    const at = text.indexOf('<details>');
    return `<div id="bench">${render(text.slice(0, at))}</div>${render(text.slice(at))}`;
  };
  const capabilities = (text) => {
    const at = text.indexOf('Turn one off');
    return `<div id="board"></div><div id="off">${render(text.slice(at))}</div><details><summary>Compare the scenes</summary><div class="fold">${render(text.slice(0, at))}</div></details>`;
  };
  const install = (text) =>
    `<div class="steps"><div>${render(text)}</div><div class="window"><div class="bar"><i></i><i></i><i></i><span>localhost:8000</span></div><div class="wait"></div><iframe src="example.html" title="The page of step 2" loading="lazy"></iframe></div></div>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>/* The demo used to live here: its links still work. */ if (/[?&](factory|team|fields|hide)=/.test(location.search)) location.replace('playground/' + location.search)</script>
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#071022">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:image" content="https://raw.githubusercontent.com/Zacaria/havesome-factories/main/docs/img/hero.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='%23071022' d='M0 0h16v16H0z'/%3E%3Cpath fill='%23ffb52e' d='M3 1h10v14H3z'/%3E%3Cpath fill='%231c1200' d='M6 4h4v3h2v4h-1v4H5v-4H4V7h2z'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Handjet:wght,ELGR,ELSH@100..900,1..2,0..16&family=Overpass:wght@400..800&display=swap">
<style>${css}</style>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', name: 'havesome-factories', description, url, codeRepository: repo, programmingLanguage: 'JavaScript', runtimePlatform: 'React', license: 'https://opensource.org/license/mit' })}</script>
</head>
<body>
<canvas id="sky" aria-hidden="true"></canvas>
<header class="top"><a class="brand" href="./">havesome-factories</a><nav aria-label="Main">${nav}</nav></header>
<main>
<div class="hero">
<div class="pitch">
<h1 aria-label="${esc(h1)}"><span aria-hidden="true">See your</span><span aria-hidden="true">agents</span><span aria-hidden="true">at work.</span></h1>
<p class="lead">${inline(lead)}</p>
<p class="what">${inline(what)}</p>
<div class="actions">${inline(actions).replace(' · ', '')}</div>
<p class="terms">${inline(terms)}</p>
</div>
<div class="tower" id="tower"><div class="roof"></div><div class="shaft"></div><div class="floors"><div class="wait"></div><div class="wait"></div><div class="wait"></div></div></div>
</div>
<div class="base"><div class="well" aria-hidden="true"><div class="cabin"><i></i>You</div></div><div>
${storey('What it is', () => '<div id="deal"></div>')}
${storey('Scenes', scenes)}
${storey('Inputs', inputs)}
${storey('Capabilities', capabilities)}
${storey('Install', install)}
${storey('Contribute', (text) => `<div id="split"></div>${render(text)}`)}
</div></div>
</main>
<footer>${render(md.Footer)}</footer>
<script type="application/json" id="effects">${JSON.stringify(await effects())}</script>
<script type="module" src="./landing.js"></script>
</body>
</html>
`;
}
// The page of step 2, as the reader saves it.
export const example = async () => (await parts()).Install.match(/```html\n([\s\S]*?)```/)[1];
