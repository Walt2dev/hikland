// avatars.js - Cliente de avatares PNG guardados en el servidor local.

import { downloadSkinTemplate } from './skinTemplate.js';

const API = new URL('../../api/avatars.php', import.meta.url);
const ACTIVE_KEY = 'hikland_active_avatar';

function withUrl(avatar) {
  if (!avatar) return avatar;
  return {
    ...avatar,
    url: avatar.path ? new URL('../../' + avatar.path, import.meta.url).href : ''
  };
}

export async function listAvatars() {
  const res = await fetch(API + '?action=list', { cache: 'no-store' });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'No se pudo listar avatares');
  return (data.avatars || []).map(withUrl);
}

export async function saveAvatar({ name, file, id }) {
  const fd = new FormData();
  fd.append('name', name);
  if (id) fd.append('id', id);
  if (file) fd.append('file', file);
  const res = await fetch(API + '?action=save', { method: 'POST', body: fd });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'No se pudo guardar el avatar');
  return {
    avatar: withUrl(data.avatar),
    avatars: (data.avatars || []).map(withUrl)
  };
}

export async function renameAvatar(id, name) {
  const res = await fetch(API + '?action=rename', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, name })
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'No se pudo renombrar');
  return (data.avatars || []).map(withUrl);
}

export async function deleteAvatar(id) {
  const res = await fetch(API + '?action=delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'No se pudo eliminar');
  return (data.avatars || []).map(withUrl);
}

export function getActiveAvatarId() {
  return localStorage.getItem(ACTIVE_KEY) || '';
}

export function setActiveAvatarId(id) {
  if (id) localStorage.setItem(ACTIVE_KEY, id);
  else localStorage.removeItem(ACTIVE_KEY);
}

export { downloadSkinTemplate };
