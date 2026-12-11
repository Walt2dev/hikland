export const ADVENTURE_ID = 'aventura';
export const ADVENTURE_SEED = 'torre-roja';
export const ADVENTURE_SAVE_KEY = 'hikland_adventure_v1';
export const ADVENTURE_TOTAL_SLIDES = 12;
export const ADVENTURE_SAVE_VERSION = 2;

function toPositiveInt(value, fallback) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function slideNumber(id) {
  const m = /^s(\d+)$/i.exec(String(id || ''));
  return m ? toPositiveInt(m[1], 0) : 0;
}

function normalizeSlideList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const id = String(item || '').trim();
    if (!/^s\d+$/i.test(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out.sort((a, b) => slideNumber(a) - slideNumber(b));
}

function inferCompletedSlides(raw, totalSlides) {
  const explicit = normalizeSlideList(raw.completedSlides);
  if (explicit.length) return explicit;
  if (raw.completed) {
    return Array.from({ length: totalSlides }, (_, i) => 's' + (i + 1));
  }
  const current = slideNumber(raw.slide);
  if (current > 1) {
    return Array.from({ length: Math.min(current - 1, totalSlides) }, (_, i) => 's' + (i + 1));
  }
  return [];
}

export function loadAdventureSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(ADVENTURE_SAVE_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return null;
    const totalSlides = toPositiveInt(raw.totalSlides, ADVENTURE_TOTAL_SLIDES);
    return {
      version: ADVENTURE_SAVE_VERSION,
      questId: raw.questId || ADVENTURE_ID,
      slide: typeof raw.slide === 'string' ? raw.slide : 's1',
      title: typeof raw.title === 'string' ? raw.title : '',
      startedAt: Number(raw.startedAt) || 0,
      updatedAt: Number(raw.updatedAt) || 0,
      completed: !!raw.completed,
      guide: typeof raw.guide === 'string' ? raw.guide : 'Miztli',
      totalSlides,
      completedSlides: inferCompletedSlides(raw, totalSlides)
    };
  } catch (e) {
    return null;
  }
}

export function saveAdventureProgress(data = {}) {
  try {
    const previous = loadAdventureSave() || {};
    const totalSlides = toPositiveInt(data.totalSlides, previous.totalSlides || ADVENTURE_TOTAL_SLIDES);
    const completedSlides = Array.isArray(data.completedSlides)
      ? normalizeSlideList(data.completedSlides)
      : normalizeSlideList(previous.completedSlides);
    const next = {
      version: ADVENTURE_SAVE_VERSION,
      questId: ADVENTURE_ID,
      slide: data.slide || previous.slide || 's1',
      title: data.title != null ? data.title : (previous.title || ''),
      startedAt: previous.startedAt || Date.now(),
      updatedAt: Date.now(),
      completed: data.completed != null ? !!data.completed : !!previous.completed,
      guide: data.guide || previous.guide || 'Miztli',
      totalSlides,
      completedSlides
    };
    localStorage.setItem(ADVENTURE_SAVE_KEY, JSON.stringify(next));
    return next;
  } catch (e) {
    return null;
  }
}

export function recordAdventureSlideComplete(slideId, totalSlides) {
  try {
    const previous = loadAdventureSave() || {};
    const total = toPositiveInt(totalSlides, previous.totalSlides || ADVENTURE_TOTAL_SLIDES);
    const completedSlides = normalizeSlideList(previous.completedSlides);
    const id = String(slideId || '').trim();
    if (id && /^s\d+$/i.test(id) && !completedSlides.includes(id)) completedSlides.push(id);
    completedSlides.sort((a, b) => slideNumber(a) - slideNumber(b));
    const completed = completedSlides.length >= total;
    return saveAdventureProgress({
      slide: id || previous.slide || 's1',
      completed,
      totalSlides: total,
      completedSlides
    });
  } catch (e) {
    return null;
  }
}

export function resetAdventureProgress(totalSlides) {
  try {
    const previous = loadAdventureSave() || {};
    return saveAdventureProgress({
      slide: 's1',
      completed: false,
      completedSlides: [],
      totalSlides: toPositiveInt(totalSlides, previous.totalSlides || ADVENTURE_TOTAL_SLIDES)
    });
  } catch (e) {
    return null;
  }
}

export function getAdventureHaloProgress(totalFallback = ADVENTURE_TOTAL_SLIDES) {
  const save = loadAdventureSave();
  const total = Math.min(48, Math.max(1, toPositiveInt(save && save.totalSlides, totalFallback)));
  let completed = Array.isArray(save && save.completedSlides) ? save.completedSlides.length : 0;
  if (save && save.completed) completed = total;
  return { completed: Math.max(0, Math.min(total, completed)), total };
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
