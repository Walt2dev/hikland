'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');

const VALID_ID = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_AVATAR_BYTES = 8 * 1024 * 1024;

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(file) {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return data && typeof data === 'object' ? data : null;
  } catch (err) {
    return null;
  }
}

function writeJson(file, data) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

function removeDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

function slugify(base, fallback) {
  let id = String(base || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return id || fallback;
}

function uniqueDirId(baseDir, base, fallback, ignore) {
  const id = slugify(base, fallback);
  let candidate = id;
  let n = 2;
  while (fs.existsSync(path.join(baseDir, candidate)) && candidate !== ignore) {
    candidate = id + '_' + n;
    n += 1;
  }
  return candidate;
}

function seedDir(source, target) {
  if (!fs.existsSync(target) && fs.existsSync(source)) {
    ensureDir(path.dirname(target));
    fs.cpSync(source, target, { recursive: true });
  }
}

function prepareData(gameRoot, dataRoot) {
  ensureDir(dataRoot);
  seedDir(
    path.join(gameRoot, 'player', 'avatars'),
    path.join(dataRoot, 'player', 'avatars')
  );
  seedDir(
    path.join(gameRoot, 'player', 'garage'),
    path.join(dataRoot, 'player', 'garage')
  );
  seedDir(path.join(gameRoot, 'quests'), path.join(dataRoot, 'quests'));
  ensureDir(path.join(dataRoot, 'saves'));
}

function avatarEntry(id, meta) {
  return {
    id,
    name: typeof meta.name === 'string' ? meta.name : id,
    file: typeof meta.file === 'string' ? meta.file : '',
    path: 'player/avatars/' + id + '/' + meta.file,
    model: typeof meta.model === 'string' ? meta.model : 'custom',
    createdAt: typeof meta.createdAt === 'string' ? meta.createdAt : ''
  };
}

function refreshAvatarIndex(avatarsDir) {
  ensureDir(avatarsDir);
  const list = [];
  for (const entry of fs.readdirSync(avatarsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(avatarsDir, entry.name);
    const meta = readJson(path.join(dir, 'avatar.json'));
    if (!meta || typeof meta.file !== 'string' || meta.file === '') continue;
    if (!fs.existsSync(path.join(dir, meta.file))) continue;
    list.push(avatarEntry(entry.name, meta));
  }
  list.sort((a, b) => a.name.localeCompare(b.name));
  writeJson(path.join(avatarsDir, 'index.json'), list);
  return list;
}

function sanitizeDesignParams(input) {
  const p = input && typeof input === 'object' ? input : {};
  const styles = ['sedan', 'pickup', 'sports', 'truck', 'bocho', 'tractor', 'moto', 'nimfuzz', 'avioneta', 'jetski'];
  const rims = ['steel', 'sport', 'offroad', 'retro', 'racing', 'gold'];
  const bodyStyle = styles.includes(p.bodyStyle) ? p.bodyStyle : 'sedan';
  const rimId = rims.includes(p.rimId) ? p.rimId : 'sport';
  const color = typeof p.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.color) ? p.color.toLowerCase() : '#d8d8d8';
  const accentColor = typeof p.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.accentColor) ? p.accentColor.toLowerCase() : '#222222';
  const num = (key, fallback, min, max) => {
    const value = Number(p[key]);
    if (!Number.isFinite(value)) return fallback;
    return Math.max(min, Math.min(max, value));
  };
  return {
    bodyStyle,
    length: Math.round(num('length', 4.2, 2.0, 7.5) * 100) / 100,
    width: Math.round(num('width', 1.9, 0.55, 5.0) * 100) / 100,
    height: Math.round(num('height', 1.4, 0.7, 3.2) * 100) / 100,
    wheelRadius: Math.round(num('wheelRadius', 0.45, 0.2, 0.95) * 100) / 100,
    wheelWidth: Math.round(num('wheelWidth', 0.35, 0.12, 0.65) * 100) / 100,
    color,
    accentColor,
    rimId,
    turbo: !!p.turbo,
    turboLevel: 1,
    condition: Math.round(num('condition', 1, 0, 1) * 100) / 100
  };
}

function garageEntry(id, design) {
  const params = design && design.params && typeof design.params === 'object' ? design.params : {};
  return {
    id,
    name: typeof design.name === 'string' ? design.name : id,
    bodyStyle: typeof params.bodyStyle === 'string' ? params.bodyStyle : 'sedan',
    color: typeof params.color === 'string' ? params.color : '#d8d8d8',
    rimId: typeof params.rimId === 'string' ? params.rimId : 'sport',
    turbo: !!params.turbo,
    updated: typeof design.updatedAt === 'string' ? design.updatedAt : ''
  };
}

function refreshGarageIndex(garageDir) {
  ensureDir(garageDir);
  const list = [];
  for (const entry of fs.readdirSync(garageDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(garageDir, entry.name);
    const design = readJson(path.join(dir, 'vehicle.json'));
    if (!design) continue;
    list.push(garageEntry(entry.name, design));
  }
  list.sort((a, b) => String(b.updated).localeCompare(String(a.updated)));
  writeJson(path.join(garageDir, 'index.json'), list);
  return list;
}

function refreshQuestIndex(questsDir) {
  ensureDir(questsDir);
  const list = [];
  for (const entry of fs.readdirSync(questsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = path.join(questsDir, entry.name, 'quest.json');
    const quest = readJson(file);
    if (!quest) continue;
    let updated = 0;
    try {
      updated = Math.floor(fs.statSync(file).mtimeMs / 1000);
    } catch (err) {
      updated = 0;
    }
    list.push({
      id: entry.name,
      name: typeof quest.name === 'string' ? quest.name : entry.name,
      description: typeof quest.description === 'string' ? quest.description : '',
      cover: typeof quest.cover === 'string' ? quest.cover : '',
      slides: Array.isArray(quest.slides) ? quest.slides.length : 0,
      updated
    });
  }
  list.sort((a, b) => a.name.localeCompare(b.name));
  writeJson(path.join(questsDir, 'index.json'), list);
  return list;
}

function jsonError(res, status, message) {
  res.status(status).json({ ok: false, error: message });
}

function createGameServer(options) {
  const gameRoot = options.gameRoot;
  const dataRoot = options.dataRoot;
  const avatarsDir = path.join(dataRoot, 'player', 'avatars');
  const garageDir = path.join(dataRoot, 'player', 'garage');
  const questsDir = path.join(dataRoot, 'quests');

  prepareData(gameRoot, dataRoot);
  refreshAvatarIndex(avatarsDir);
  refreshGarageIndex(garageDir);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
    next();
  });

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_AVATAR_BYTES, files: 1 }
  });

  function handleAvatars(req, res) {
    const action = String((req.query && req.query.action) || (req.body && req.body.action) || 'list');
    const requested = req.body && typeof req.body.id === 'string' ? req.body.id.trim() : '';
    try {
      if (action === 'list') {
        return res.json({ ok: true, avatars: refreshAvatarIndex(avatarsDir) });
      }

      if (action === 'save') {
        const name = req.body && typeof req.body.name === 'string' ? req.body.name.trim() : '';
        if (!name) return jsonError(res, 400, 'Falta el nombre');
        if (requested && !VALID_ID.test(requested)) return jsonError(res, 400, 'ID invalido');
        const id = requested || uniqueDirId(avatarsDir, name, 'avatar', '');
        const dir = path.join(avatarsDir, id);
        ensureDir(dir);

        const existing = readJson(path.join(dir, 'avatar.json')) || {};
        let file = typeof existing.file === 'string' ? existing.file : '';
        const createdAt = existing.createdAt ? String(existing.createdAt) : new Date().toISOString();

        if (req.file) {
          const ext = path.extname(req.file.originalname || '').toLowerCase();
          if (!['.png', '.jpg', '.jpeg'].includes(ext)) {
            return jsonError(res, 400, 'Usa PNG o JPG');
          }
          for (const old of fs.readdirSync(dir)) {
            if (old.startsWith('skin.')) fs.rmSync(path.join(dir, old), { force: true });
          }
          file = 'skin' + ext;
          fs.writeFileSync(path.join(dir, file), req.file.buffer);
        }

        if (!file || !fs.existsSync(path.join(dir, file))) {
          return jsonError(res, 400, 'Falta la imagen PNG');
        }

        writeJson(path.join(dir, 'avatar.json'), {
          id,
          name,
          file,
          model: 'custom',
          createdAt
        });
        const list = refreshAvatarIndex(avatarsDir);
        return res.json({
          ok: true,
          avatar: list.find((item) => item.id === id) || null,
          avatars: list
        });
      }

      if (action === 'rename') {
        const id = requested;
        const name = req.body && typeof req.body.name === 'string' ? req.body.name.trim() : '';
        if (!VALID_ID.test(id)) return jsonError(res, 400, 'ID invalido');
        if (!name) return jsonError(res, 400, 'Falta el nombre');
        const metaPath = path.join(avatarsDir, id, 'avatar.json');
        const meta = readJson(metaPath);
        if (!meta) return jsonError(res, 404, 'Avatar no encontrado');
        meta.name = name;
        writeJson(metaPath, meta);
        return res.json({ ok: true, avatars: refreshAvatarIndex(avatarsDir) });
      }

      if (action === 'delete') {
        const id = requested || String((req.query && req.query.id) || '');
        if (!VALID_ID.test(id)) return jsonError(res, 400, 'ID invalido');
        const dir = path.join(avatarsDir, id);
        if (!fs.existsSync(dir)) return jsonError(res, 404, 'Avatar no encontrado');
        removeDir(dir);
        return res.json({ ok: true, avatars: refreshAvatarIndex(avatarsDir) });
      }

      return jsonError(res, 400, 'Accion desconocida');
    } catch (err) {
      return jsonError(res, 500, err.message || 'Error interno');
    }
  }

  function handleGarage(req, res) {
    const action = String((req.query && req.query.action) || (req.body && req.body.action) || 'list');
    const payload = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      if (action === 'list') {
        return res.json({ ok: true, vehicles: refreshGarageIndex(garageDir) });
      }

      if (action === 'load') {
        const id = String((req.query && req.query.id) || payload.id || '');
        if (!VALID_ID.test(id)) return jsonError(res, 400, 'ID invalido');
        const design = readJson(path.join(garageDir, id, 'vehicle.json'));
        if (!design) return jsonError(res, 404, 'Vehiculo no encontrado');
        design.id = id;
        return res.json({ ok: true, id, design });
      }

      if (action === 'save') {
        let name = typeof payload.name === 'string' ? payload.name.trim() : '';
        if (!name) return jsonError(res, 400, 'Falta el nombre del vehiculo');
        name = name.slice(0, 40);
        const requested = typeof payload.id === 'string' ? payload.id.trim() : '';
        if (requested && !VALID_ID.test(requested)) return jsonError(res, 400, 'ID invalido');
        const id = requested || uniqueDirId(garageDir, name, 'vehiculo', '');
        const dir = path.join(garageDir, id);
        ensureDir(dir);
        const existing = readJson(path.join(dir, 'vehicle.json')) || {};
        const now = new Date().toISOString();
        const design = {
          id,
          name,
          params: sanitizeDesignParams(payload.params),
          createdAt: existing.createdAt ? String(existing.createdAt) : now,
          updatedAt: now
        };
        writeJson(path.join(dir, 'vehicle.json'), design);
        const list = refreshGarageIndex(garageDir);
        return res.json({ ok: true, id, design, vehicles: list });
      }

      if (action === 'delete') {
        const id = String(payload.id || (req.query && req.query.id) || '');
        if (!VALID_ID.test(id)) return jsonError(res, 400, 'ID invalido');
        const dir = path.join(garageDir, id);
        if (!fs.existsSync(dir)) return jsonError(res, 404, 'Vehiculo no encontrado');
        removeDir(dir);
        return res.json({ ok: true, vehicles: refreshGarageIndex(garageDir) });
      }

      return jsonError(res, 400, 'Accion desconocida');
    } catch (err) {
      return jsonError(res, 500, err.message || 'Error interno');
    }
  }

  function handleQuests(req, res) {
    const action = String((req.query && req.query.action) || (req.body && req.body.action) || 'list');
    const payload = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      if (action === 'list') {
        const index = readJson(path.join(questsDir, 'index.json'));
        return res.json({ ok: true, quests: Array.isArray(index) ? index : refreshQuestIndex(questsDir) });
      }

      if (action === 'load') {
        const id = String((req.query && req.query.id) || payload.id || '');
        if (!VALID_ID.test(id)) return jsonError(res, 400, 'ID invalido');
        const quest = readJson(path.join(questsDir, id, 'quest.json'));
        if (!quest) return jsonError(res, 404, 'Quest no encontrado');
        return res.json({ ok: true, id, quest });
      }

      if (action === 'save') {
        const id = String(payload.id || '');
        const quest = payload.quest;
        if (!VALID_ID.test(id)) return jsonError(res, 400, 'ID invalido');
        if (!quest || typeof quest !== 'object' || Array.isArray(quest)) {
          return jsonError(res, 400, 'quest invalido');
        }
        const dir = path.join(questsDir, id);
        ensureDir(dir);
        quest.id = id;
        writeJson(path.join(dir, 'quest.json'), quest);
        return res.json({ ok: true, id, quests: refreshQuestIndex(questsDir) });
      }

      if (action === 'delete') {
        const id = String(payload.id || (req.query && req.query.id) || '');
        if (!VALID_ID.test(id)) return jsonError(res, 400, 'ID invalido');
        const dir = path.join(questsDir, id);
        if (!fs.existsSync(dir)) return jsonError(res, 404, 'Quest no encontrado');
        removeDir(dir);
        return res.json({ ok: true, quests: refreshQuestIndex(questsDir) });
      }

      return jsonError(res, 400, 'Accion desconocida');
    } catch (err) {
      return jsonError(res, 500, err.message || 'Error interno');
    }
  }

  app.get('/api/avatars.php', handleAvatars);
  app.post('/api/avatars.php', upload.single('file'), handleAvatars);
  app.get('/api/garage.php', handleGarage);
  app.post('/api/garage.php', handleGarage);
  app.get('/api/quests.php', handleQuests);
  app.post('/api/quests.php', handleQuests);

  app.use('/player/avatars', express.static(avatarsDir, { index: false, fallthrough: true }));
  app.use('/player/garage', express.static(garageDir, { index: false, fallthrough: true }));
  app.use('/quests', express.static(questsDir, { index: false, fallthrough: true }));

  app.use(express.static(gameRoot, { extensions: ['html'], index: ['index.html'] }));

  app.use('/api', (req, res) => {
    res.status(404).json({ ok: false, error: 'Endpoint no disponible en el launcher' });
  });

  app.use((err, req, res, next) => {
    if (req.path.startsWith('/api/')) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return jsonError(res, 400, 'Imagen demasiado grande (max 8MB)');
      }
      return jsonError(res, 500, err.message || 'Error interno');
    }
    return next(err);
  });

  return app;
}

function startServer(options) {
  return new Promise((resolve, reject) => {
    const app = createGameServer(options);
    const server = app.listen(0, '127.0.0.1', () => {
      resolve({ app, server, port: server.address().port });
    });
    server.on('error', reject);
  });
}

module.exports = {
  createGameServer,
  startServer,
  prepareData,
  refreshAvatarIndex,
  refreshGarageIndex,
  refreshQuestIndex,
  sanitizeDesignParams
};
