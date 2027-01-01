// What every scene shares: the host's React, small drawing helpers and the labels.
// `h` and the hooks are set once by withReact(): this module never imports React.
export let h, Fragment, useEffect, useRef, useState;
export function setReact(React) {
  ({ createElement: h, Fragment, useEffect, useRef, useState } = React);
}

export const px = (x, y, w, ht, fill, extra) =>
  h('rect', Object.assign({ x, y, width: w, height: ht, fill }, extra || {}));

const LABELS = {
  ready: 'Ready · {count}',
  scheduled: 'Scheduled · {count}',
  work: 'At work · {count}',
  workOf: 'At work · {count}/{slots}',
  mine: 'Waiting on you · {count}',
  blocked: 'Other blocked · {count}',
  exit: 'Exit',
  statusReady: 'ready',
  statusScheduled: 'scheduled',
  statusWork: 'at work',
  statusMine: 'waiting on you',
  statusBlocked: 'blocked',
  more: '{count} more, enlarge to see them',
  later: '{count} more scheduled later',
  closes: 'closes after this card',
  private: 'Private',
  thinkingLight: 'light thinking',
  thinkingNormal: 'normal thinking',
  thinkingIntense: 'intense thinking',
  delivered: 'Done',
  free: 'free',
  projects: 'Projects',
  allProjects: 'Show every project',
  failed: 'This scene could not load: Robot House is shown instead.',
  retry: 'Retry',
};
export const labeller =
  (labels) =>
  (key, params = {}) =>
    String((labels ? labels[key] : labels) ?? LABELS[key]).replace(
      /\{(\w+)\}/g,
      (match, name) => params[name] ?? match,
    );

export const workLabel = (t, count, desks) =>
  desks.max == null || desks.blocked
    ? t('work', { count })
    : t('workOf', { count, slots: desks.max });
// A card in one line: its title and project, then its situation and how hard it thinks.
export const itemLabel = (t, item, kind, closes) =>
  [
    [item.title, item.project].filter(Boolean).join(' — '),
    item.status || t(`status${kind[0].toUpperCase()}${kind.slice(1)}`),
    item.thinking && t(['thinkingLight', 'thinkingNormal', 'thinkingIntense'][item.thinking - 1]),
    closes && t('closes'),
  ]
    .filter(Boolean)
    .join(' · ');
// « +N »: a button only when the host can show the others.
export const moreProps = (t, count, onMore) => ({
  title: t('more', { count }),
  ...(onMore && { type: 'button', 'aria-label': t('more', { count }), onClick: () => onMore() }),
});
