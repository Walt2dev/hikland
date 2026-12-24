// chessPlaza.js - Tablero gigante de tamaño humano (16×16 m) de ajedrez real en las praderas de Ensenarua.
// Permite partidas reales contra cualquier NPC cercano con validación legal de movimientos,
// IA ligera y sincronización instantánea en 3D. Geometrías/materiales compartidos, 0 PNGs, 0 PointLights.

import * as THREE from 'three';

const FILES = 'abcdefgh';
const GLYPHS = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
};

function makeInitialBoard() {
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let c = 0; c < 8; c++) {
    b[0][c] = 'b' + back[c];
    b[1][c] = 'bP';
    b[6][c] = 'wP';
    b[7][c] = 'w' + back[c];
  }
  return b;
}

function clearPath(board, r0, c0, r1, c1) {
  const dr = Math.sign(r1 - r0);
  const dc = Math.sign(c1 - c0);
  let r = r0 + dr, c = c0 + dc;
  while (r !== r1 || c !== c1) {
    if (board[r][c]) return false;
    r += dr; c += dc;
  }
  return true;
}

export function isLegalMove(board, r0, c0, r1, c1, turn) {
  if (r0 === r1 && c0 === c1) return false;
  if (r1 < 0 || r1 > 7 || c1 < 0 || c1 > 7) return false;
  const p = board[r0][c0];
  if (!p || p[0] !== turn) return false;
  const dst = board[r1][c1];
  if (dst && dst[0] === turn) return false;
  const dr = r1 - r0, dc = c1 - c0;
  const ar = Math.abs(dr), ac = Math.abs(dc);
  const type = p[1];

  if (type === 'P') {
    const dir = turn === 'w' ? -1 : 1;
    const startRow = turn === 'w' ? 6 : 1;
    if (dc === 0 && dr === dir && !dst) return true;
    if (dc === 0 && r0 === startRow && dr === 2 * dir && !dst && !board[r0 + dir][c0]) return true;
    if (ac === 1 && dr === dir && dst && dst[0] !== turn) return true;
    return false;
  }
  if (type === 'R') return (dr === 0 || dc === 0) && clearPath(board, r0, c0, r1, c1);
  if (type === 'B') return ar === ac && clearPath(board, r0, c0, r1, c1);
  if (type === 'Q') return (dr === 0 || dc === 0 || ar === ac) && clearPath(board, r0, c0, r1, c1);
  if (type === 'N') return (ar === 2 && ac === 1) || (ar === 1 && ac === 2);
  if (type === 'K') return ar <= 1 && ac <= 1;
  return false;
}

export function getAllLegalMoves(board, turn) {
  const moves = [];
  for (let r0 = 0; r0 < 8; r0++) {
    for (let c0 = 0; c0 < 8; c0++) {
      if (!board[r0][c0] || board[r0][c0][0] !== turn) continue;
      for (let r1 = 0; r1 < 8; r1++) {
        for (let c1 = 0; c1 < 8; c1++) {
          if (isLegalMove(board, r0, c0, r1, c1, turn)) {
            moves.push({ r0, c0, r1, c1, capture: board[r1][c1] });
          }
        }
      }
    }
  }
  return moves;
}

export class ChessPlazaSystem {
  constructor({ scene, terrain, onToast = () => {} } = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.onToast = onToast;

    this.pos = { x: 960, z: 220 };
    this.tileSize = 2.0; // 16m × 16m tamaño humano
    this.group = new THREE.Group();
    this.group.name = 'ensenarua_chess_plaza';
    this.scene.add(this.group);

    this.board = makeInitialBoard();
    this.turn = 'w';
    this.winner = null;
    this.selected = null;
    this.pieceMeshes = new Map();
    this._modal = null;

    this.matLightTile = new THREE.MeshLambertMaterial({ color: 0xf1e7d2 });
    this.matDarkTile = new THREE.MeshLambertMaterial({ color: 0x455a64 });
    this.matFrame = new THREE.MeshLambertMaterial({ color: 0x7c5334 });
    this.matWhite = new THREE.MeshLambertMaterial({ color: 0xfbf5e6 });
    this.matBlack = new THREE.MeshLambertMaterial({ color: 0x222933 });

    this._buildBoard();
    this._syncPieces3D();
  }

  _gy(x, z) {
    return this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : 0;
  }

  _tileToWorld(r, c) {
    const half = this.tileSize * 4;
    const x = this.pos.x - half + (c + 0.5) * this.tileSize;
    const z = this.pos.z - half + (r + 0.5) * this.tileSize;
    return { x, z };
  }

  _buildBoard() {
    const baseY = this._gy(this.pos.x, this.pos.z);
    const full = this.tileSize * 8;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(full + 1.4, 0.45, full + 1.4), this.matFrame);
    frame.position.set(this.pos.x, baseY + 0.22, this.pos.z);
    this.group.add(frame);

    const tileGeo = new THREE.BoxGeometry(this.tileSize, 0.14, this.tileSize);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const w = this._tileToWorld(r, c);
        const m = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? this.matLightTile : this.matDarkTile);
        m.position.set(w.x, baseY + 0.52, w.z);
        this.group.add(m);
      }
    }
    this.boardTopY = baseY + 0.59;
  }

  _makePieceMesh(code) {
    const mat = code[0] === 'w' ? this.matWhite : this.matBlack;
    const t = code[1];
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.22, 8), mat);
    base.position.y = 0.11;
    g.add(base);
    if (t === 'P') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.65, 7), mat);
      body.position.y = 0.52;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mat);
      head.position.y = 0.96;
      g.add(body, head);
    } else if (t === 'R') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.0, 8), mat);
      body.position.y = 0.68;
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.68), mat);
      top.position.y = 1.24;
      g.add(body, top);
    } else if (t === 'N') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.64), mat);
      body.position.y = 0.68;
      body.rotation.x = 0.16;
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.44), mat);
      snout.position.set(0, 1.15, 0.22);
      g.add(body, snout);
    } else if (t === 'B') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.38, 1.15, 8), mat);
      body.position.y = 0.76;
      const mitre = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 7), mat);
      mitre.position.y = 1.52;
      g.add(body, mitre);
    } else if (t === 'Q') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 1.38, 8), mat);
      body.position.y = 0.88;
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 6, 8), mat);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 1.62;
      g.add(body, crown);
    } else {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.44, 1.52, 8), mat);
      body.position.y = 0.95;
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.14), mat);
      crossV.position.y = 1.88;
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.14), mat);
      crossH.position.y = 1.94;
      g.add(body, crossV, crossH);
    }
    return g;
  }

  _syncPieces3D() {
    for (const m of this.pieceMeshes.values()) {
      if (m.parent) m.parent.remove(m);
    }
    this.pieceMeshes.clear();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const code = this.board[r][c];
        if (!code) continue;
        const m = this._makePieceMesh(code);
        const w = this._tileToWorld(r, c);
        m.position.set(w.x, this.boardTopY, w.z);
        this.group.add(m);
        this.pieceMeshes.set(`${r},${c}`, m);
      }
    }
  }

  isNearBoard(px, pz, radius = 14) {
    return Math.hypot(px - this.pos.x, pz - this.pos.z) <= radius;
  }

  resetMatch() {
    this.board = makeInitialBoard();
    this.turn = 'w';
    this.winner = null;
    this.selected = null;
    this._syncPieces3D();
  }

  makeMove(r0, c0, r1, c1) {
    if (this.winner || !isLegalMove(this.board, r0, c0, r1, c1, this.turn)) return false;
    const captured = this.board[r1][c1];
    let piece = this.board[r0][c0];
    this.board[r0][c0] = null;
    if (piece === 'wP' && r1 === 0) piece = 'wQ';
    if (piece === 'bP' && r1 === 7) piece = 'bQ';
    this.board[r1][c1] = piece;
    if (captured && captured[1] === 'K') {
      this.winner = this.turn === 'w' ? 'Tú (Blancas)' : 'NPC Rival (Negras)';
    }
    this.turn = this.turn === 'w' ? 'b' : 'w';
    this._syncPieces3D();
    return true;
  }

  aiMove() {
    if (this.winner || this.turn !== 'b') return false;
    const moves = getAllLegalMoves(this.board, 'b');
    if (!moves.length) { this.winner = 'Empate'; return false; }
    const val = { K: 99, Q: 9, R: 5, B: 3, N: 3, P: 1 };
    moves.sort((a, b) => ((b.capture ? val[b.capture[1]] : 0) + (Math.random() * 0.4)) - ((a.capture ? val[a.capture[1]] : 0) + (Math.random() * 0.4)));
    const mv = moves[0];
    return this.makeMove(mv.r0, mv.c0, mv.r1, mv.c1);
  }

  openModal(npcName = 'Vecino de Ensenarua') {
    if (typeof document === 'undefined') return;
    if (this._modal) this._modal.remove();
    const wrap = document.createElement('div');
    wrap.id = 'hk-chess-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:10100;background:rgba(4,9,18,0.82);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;';
    const box = document.createElement('div');
    box.style.cssText = 'background:#132036;border:1px solid rgba(255,209,102,.42);border-radius:16px;padding:16px;color:#f1f5f9;max-width:420px;width:100%;';
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    this._modal = wrap;

    const close = () => { wrap.remove(); this._modal = null; };
    const render = () => {
      const status = this.winner ? `¡Fin! Ganador: ${this.winner}` : (this.turn === 'w' ? 'Tu turno (Blancas)' : `Turno de ${npcName}…`);
      let cells = '';
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const code = this.board[r][c];
          const isDark = (r + c) % 2 === 1;
          const isSel = this.selected && this.selected.r === r && this.selected.c === c;
          const bg = isSel ? '#f59e0b' : (isDark ? '#455a64' : '#efe3c8');
          const fg = code && code[0] === 'w' ? '#1e293b' : '#0b0e14';
          cells += `<button type="button" data-ch-r="${r}" data-ch-c="${c}" style="aspect-ratio:1;border:none;background:${bg};color:${fg};font-size:24px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;">${code ? GLYPHS[code] : ''}</button>`;
        }
      }
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <div>
            <div style="font:800 10px monospace;color:#ffd166;letter-spacing:.12em;">PRADERAS DE ENSENARUA</div>
            <div style="font-size:16px;font-weight:800;">Ajedrez vs ${npcName}</div>
          </div>
          <button type="button" data-ch-close style="background:#1e2d45;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:4px 10px;cursor:pointer;">✕</button>
        </div>
        <div style="font:700 12px monospace;color:#7dffae;margin-bottom:8px;">${status}</div>
        <div style="display:grid;grid-template-columns:repeat(8,1fr);border:3px solid #7c5334;border-radius:6px;overflow:hidden;">${cells}</div>
        <div style="display:flex;justify-content:space-between;margin-top:10px;gap:8px;">
          <button type="button" data-ch-reset style="padding:7px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:#1c2c46;color:#fff;font-weight:700;cursor:pointer;">Reiniciar partida</button>
          <button type="button" data-ch-close style="padding:7px 14px;border-radius:8px;border:none;background:#f59e0b;color:#14171d;font-weight:800;cursor:pointer;">Cerrar</button>
        </div>
      `;
      box.querySelectorAll('[data-ch-close]').forEach((b) => b.addEventListener('click', close));
      box.querySelector('[data-ch-reset]').addEventListener('click', () => { this.resetMatch(); render(); });
      box.querySelectorAll('[data-ch-r]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.winner || this.turn !== 'w') return;
          const r = Number(btn.dataset.chR);
          const c = Number(btn.dataset.chC);
          if (this.selected) {
            if (this.makeMove(this.selected.r, this.selected.c, r, c)) {
              this.selected = null;
              render();
              if (!this.winner) {
                setTimeout(() => { this.aiMove(); if (this._modal) render(); }, 380);
              }
              return;
            }
          }
          const code = this.board[r][c];
          if (code && code[0] === 'w') this.selected = { r, c };
          else this.selected = null;
          render();
        });
      });
    };
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    render();
  }

  getLandmarks() {
    return [{ id: 'ens_chess', name: 'Tablero de Ajedrez (Praderas de Ensenarua)', x: this.pos.x, z: this.pos.z, color: '#f8fafc', main: true }];
  }

  dispose() {
    if (this.group && this.group.parent) this.group.parent.remove(this.group);
    if (this._modal) this._modal.remove();
  }
}
