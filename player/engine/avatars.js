// avatars.js - Cliente de avatares PNG (API local con respaldo en localStorage).

import { downloadSkinTemplate } from './skinTemplate.js';

const API = new URL('../../api/avatars.php', import.meta.url);
const ACTIVE_KEY = 'hikland_active_avatar';
const LOCAL_KEY = 'hikland_local_avatars_v1';
export const LOCAL_AVATAR_ID = 'local_avatar';

let apiStatus = 'unknown'; // 'unknown' | 'ok' | 'down'

function withUrl(avatar) {
  if (!avatar) return avatar;
  if (avatar.url) return avatar;
  return {
    ...avatar,
    url: avatar.path ? new URL('../../' + avatar.path, import.meta.url).href : ''
  };
}

function readLocalAvatars() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(a => a && a.id && a.url)
      .map(a => ({
        id: String(a.id),
        name: a.name || 'Avatar local',
        url: a.url,
        path: '',
        local: true
      }));
  } catch (e) {
    return [];
  }
}

function writeLocalAvatars(list) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
}

function upsertLocalAvatar(avatar) {
  const list = readLocalAvatars().filter(a => a.id !== avatar.id);
  list.unshift(avatar);
  writeLocalAvatars(list);
  return avatar;
}

export function listLocalAvatars() {
  return readLocalAvatars();
}

export function saveLocalAvatar({ name, url, id } = {}) {
  if (!url) throw new Error('Falta la imagen del avatar');
  const avatar = {
    id: id || LOCAL_AVATAR_ID,
    name: (name || '').trim() || 'Mi avatar',
    url,
    path: '',
    local: true
  };
  return upsertLocalAvatar(avatar);
}

function mergeAvatars(apiList) {
  const local = readLocalAvatars();
  const ids = new Set(local.map(a => a.id));
  return [...local, ...apiList.filter(a => !ids.has(a.id))];
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('No se pudo leer la imagen'));
      reader.readAsDataURL(file);
    } catch (e) {
      reject(e);
    }
  });
}

async function requestJson(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch (e) {
    apiStatus = 'down';
    return { networkError: e };
  }
  try {
    return { data: await response.json() };
  } catch (e) {
    apiStatus = 'down';
    return { networkError: e };
  }
}

export async function listAvatars() {
  let apiList = [];
  if (apiStatus !== 'down') {
    const { data, networkError } = await requestJson(API + '?action=list', { cache: 'no-store' });
    if (!networkError && data && data.ok) {
      apiList = (data.avatars || []).map(withUrl);
      apiStatus = 'ok';
    }
  }
  return mergeAvatars(apiList);
}

export async function saveAvatar({ name, file, id }) {
  if (apiStatus !== 'down') {
    const fd = new FormData();
    fd.append('name', name);
    if (id) fd.append('id', id);
    if (file) fd.append('file', file);
    const { data, networkError } = await requestJson(API + '?action=save', { method: 'POST', body: fd });
    if (!networkError) {
      if (!data || !data.ok) throw new Error((data && data.error) || 'No se pudo guardar el avatar');
      apiStatus = 'ok';
      return {
        avatar: withUrl(data.avatar),
        avatars: mergeAvatars((data.avatars || []).map(withUrl))
      };
    }
    if (!file) throw networkError;
  }
  if (!file) throw new Error('Falta la imagen del avatar');
  const url = await readFileAsDataUrl(file);
  const avatar = saveLocalAvatar({ name, url, id: id || undefined });
  return {
    avatar,
    avatars: await listAvatars()
  };
}

export async function renameAvatar(id, name) {
  const local = readLocalAvatars().find(a => a.id === id);
  if (local || apiStatus === 'down') {
    if (!local) throw new Error('No se encontró el avatar');
    local.name = (name || '').trim() || local.name;
    upsertLocalAvatar(local);
    return listAvatars();
  }
  const res = await fetch(API + '?action=rename', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, name })
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'No se pudo renombrar');
  return mergeAvatars((data.avatars || []).map(withUrl));
}

export async function deleteAvatar(id) {
  const local = readLocalAvatars().find(a => a.id === id);
  if (local || apiStatus === 'down') {
    if (!local) throw new Error('No se encontró el avatar');
    writeLocalAvatars(readLocalAvatars().filter(a => a.id !== id));
    return listAvatars();
  }
  const res = await fetch(API + '?action=delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'No se pudo eliminar');
  return mergeAvatars((data.avatars || []).map(withUrl));
}

export function getActiveAvatarId() {
  return localStorage.getItem(ACTIVE_KEY) || '';
}

export function setActiveAvatarId(id) {
  if (id) localStorage.setItem(ACTIVE_KEY, id);
  else localStorage.removeItem(ACTIVE_KEY);
}

export { downloadSkinTemplate };
