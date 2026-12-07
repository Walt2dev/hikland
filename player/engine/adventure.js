export const ADVENTURE_ID = 'aventura';
export const ADVENTURE_SEED = 'torre-roja';
export const ADVENTURE_SAVE_KEY = 'hikland_adventure_v1';

export function loadAdventureSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(ADVENTURE_SAVE_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return null;
    return {
      version: 1,
      questId: raw.questId || ADVENTURE_ID,
      slide: typeof raw.slide === 'string' ? raw.slide : 's1',
      title: typeof raw.title === 'string' ? raw.title : '',
      startedAt: Number(raw.startedAt) || 0,
      updatedAt: Number(raw.updatedAt) || 0,
      completed: !!raw.completed,
      guide: typeof raw.guide === 'string' ? raw.guide : 'Miztli'
    };
  } catch (e) {
    return null;
  }
}

export function saveAdventureProgress(data = {}) {
  try {
    const previous = loadAdventureSave() || {};
    const next = {
      version: 1,
      questId: ADVENTURE_ID,
      slide: data.slide || previous.slide || 's1',
      title: data.title != null ? data.title : (previous.title || ''),
      startedAt: previous.startedAt || Date.now(),
      updatedAt: Date.now(),
      completed: data.completed != null ? !!data.completed : !!previous.completed,
      guide: data.guide || previous.guide || 'Miztli'
    };
    localStorage.setItem(ADVENTURE_SAVE_KEY, JSON.stringify(next));
    return next;
  } catch (e) {
    return null;
  }
}

export function clearAdventureSave() {
  try {
    localStorage.removeItem(ADVENTURE_SAVE_KEY);
    return true;
  } catch (e) {
    return false;
  }
}

export function adventureSlideUrl(slideId) {
  const params = new URLSearchParams({
    quest: ADVENTURE_ID,
    slide: slideId || 's1',
    autostart: '1'
  });
  return 'player/sandbox.html?' + params.toString();
}
