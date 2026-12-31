import { HOUSE_KINDS } from './queue-layout.js';

const FIELDS = ['project', 'activity', 'about', 'model', 'turns', 'thinking'];
// Translate the public state without changing the host's card objects. `shown`: the fields to keep.
export function stateToHouse(state, shown = FIELDS) {
  state ||= {};
  const house = {
    ready: [],
    scheduled: [],
    work: [],
    mine: [],
    blocked: [],
    more: state.later || 0,
    done: (state.done || []).map((id) => ({ id })),
  };
  for (const card of state.cards || []) {
    if (!HOUSE_KINDS.includes(card.room)) continue;
    const item = { ...card, original: card };
    for (const field of FIELDS) if (!shown.includes(field)) delete item[field];
    // How hard the card thinks is shown at work only; anything but 1, 2 or 3 is no measure.
    if (card.room !== 'work' || ![1, 2, 3].includes(item.thinking)) delete item.thinking;
    if (item.project) {
      const key = item.project,
        project = state.projects?.[key];
      item.project_slug = key;
      item.project = project?.name;
      item.logo = project?.logo;
      item.colour = project?.colour;
    }
    house[card.room].push(item);
  }
  const max = state.slots ?? null,
    closed = state.closedSlots || 0;
  const open = max ?? (closed ? house.work.length : null);
  return { house, desks: { max, blocked: max === 0, open, drawn: (open ?? 0) + closed } };
}
