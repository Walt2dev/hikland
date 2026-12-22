// mexicanLore.js - Tres hitos de lore y juego emergente de Hikland (ultra-ligero, 0 PNGs, 0 PointLights):
// 1. Panteón & Sepulturero en Valle de la Muerte: Guerras de botellas con tierra, equipo con NPCs y escudo de cartón.
// 2. Cuadra de papel viejo en G. De la Unión: montones de hojas con texto ilegible que funcionan como trampolín.
// 3. Cerro de Emiliano Zapata: montaña alta con barda de piedras para saltar y simular volar sobre el valle.

import * as THREE from 'three';

function makeOldPaperTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  // Papel envejecido amarillento
  ctx.fillStyle = '#e7dcc1';
  ctx.fillRect(0, 0, 256, 256);
  // Manchas suaves de humedad y tiempo
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(158,132,88,0.12)' : 'rgba(120,98,64,0.09)';
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 28, 0, Math.PI * 2);
    ctx.fill();
  }
  // Líneas borrosas e ilegibles de texto antiguo (simulación de documentos viejos)
  ctx.strokeStyle = 'rgba(62,50,36,0.36)';
  for (let y = 14; y < 246; y += 7) {
    ctx.lineWidth = (y % 28 === 0) ? 1.8 : 1.1;
    ctx.beginPath();
    let x = 10 + Math.random() * 14;
    ctx.moveTo(x, y);
    while (x < 244) {
      const seg = 6 + Math.random() * 18;
      if (Math.random() < 0.78) {
        ctx.lineTo(Math.min(246, x + seg), y + (Math.random() - 0.5) * 2.2);
      } else {
        ctx.moveTo(Math.min(246, x + seg), y);
      }
      x += seg + 3 + Math.random() * 5;
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.shared = true;
  return tex;
}

function makeSignTexture(title, sub = '') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#3f2e1f';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#d4b483';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, sub ? 48 : 66);
  if (sub) {
    ctx.fillStyle = '#d9c4a3';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(sub, 256, 88);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class MexicanLoreSystem {
  constructor({ scene, terrain, onToast = () => {}, getMoney = () => 0, spendMoney = () => false, addMoney = () => {} } = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.onToast = onToast;
    this.getMoney = getMoney;
    this.spendMoney = spendMoney;
    this.addMoney = addMoney;

    this.group = new THREE.Group();
    this.group.name = 'hikland_mexican_lore';
    this.scene.add(this.group);

    // Coordenadas clave
    this.panteonPos = { x: -320, z: 50 };
    this.paperBlockPos = { x: -446, z: 612 };
    this.zapataPos = { x: 450, z: 0 };

    // Estado de guerra de botellas
    this.emptyBottles = 0;
    this.filledBottles = 0;
    this.shieldHp = 0;        // Escudo de cartón (0 = sin escudo, 100 = nuevo)
    this.warActive = false;
    this.allyCount = 0;
    this.scoreAlly = 0;
    this.scoreRival = 0;
    this.projectiles = [];
    this.paperPiles = [];
    this.teamBots = [];
    this.dustPuffs = [];
    this.gliding = false;
    this._bounceCd = 0;
    this._throwCd = 0;
    this._shieldMesh = null;

    this._paperTex = makeOldPaperTexture();
    this._bottleGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.34, 7);
    this._bottleMatFilled = new THREE.MeshLambertMaterial({ color: 0x7c5a38 });
    this._dustGeo = new THREE.IcosahedronGeometry(0.35, 0);
    this._dustMat = new THREE.MeshBasicMaterial({ color: 0xc9a87c, transparent: true, opacity: 0.72 });

    this._buildPanteonAndSepulturero();
    this._buildPaperBlock();
    this._buildCerroZapata();
  }

  _groundY(x, z) {
    return this.terrain && this.terrain.heightAt ? this.terrain.heightAt(x, z) : 0;
  }

  _buildPanteonAndSepulturero() {
    const g = new THREE.Group();
    g.name = 'panteon_valle_muerte';
    const px = this.panteonPos.x;
    const pz = this.panteonPos.z;
    const py = this._groundY(px, pz);

    const wallMat = new THREE.MeshLambertMaterial({ color: 0x8f8272 });
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x6f6960 });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x2f2b28 });
    const shirtMat = new THREE.MeshLambertMaterial({ color: 0x4b5563 });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xd9a77e });

    // Arco de entrada del Panteón
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 1.1), wallMat);
      pillar.position.set(px + side * 3.4, py + 2.2, pz);
      g.add(pillar);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.9, 1.2), wallMat);
    lintel.position.set(px, py + 4.5, pz);
    g.add(lintel);

    const signTex = makeSignTexture('PANTEÓN DEL VALLE', 'SEPULTURERO · BOTELLAS Y ESCUDOS');
    if (signTex) {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 1.55),
        new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      );
      sign.position.set(px, py + 5.7, pz);
      g.add(sign);
    }

    // Lápidas sencillas atrás del arco
    const graveGeo = new THREE.BoxGeometry(0.75, 1.35, 0.24);
    for (let row = 0; row < 3; row++) {
      for (let col = -3; col <= 3; col++) {
        const grave = new THREE.Mesh(graveGeo, stoneMat);
        const gx = px + col * 3.2 + (row % 2) * 0.6;
        const gz = pz - 6.5 - row * 4.2;
        grave.position.set(gx, this._groundY(gx, gz) + 0.65, gz);
        grave.rotation.y = (col % 3) * 0.08;
        g.add(grave);
      }
    }

    // El Sepulturero (NPC afuera del panteón)
    const npc = new THREE.Group();
    npc.position.set(px + 2.3, py, pz + 2.8);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.78, 8), shirtMat);
    torso.position.y = 1.0;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), skinMat);
    head.position.y = 1.6;
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.06, 10), darkMat);
    hatBrim.position.y = 1.76;
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 8), darkMat);
    hatTop.position.y = 1.88;
    const shovel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.7, 5), darkMat);
    shovel.position.set(0.42, 0.95, 0.1);
    shovel.rotation.z = -0.14;
    npc.add(torso, head, hatBrim, hatTop, shovel);
    g.add(npc);
    this.sepultureroPos = { x: px + 2.3, z: pz + 2.8 };

    this.group.add(g);
  }

  _buildPaperBlock() {
    const g = new THREE.Group();
    g.name = 'cuadra_papel_golems_union';
    const bx = this.paperBlockPos.x;
    const bz = this.paperBlockPos.z;
    const by = this._groundY(bx, bz);

    // Base de cuadra cubierta de hojas sueltas viejas
    const baseMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      map: this._paperTex || null
    });
    const base = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), baseMat);
    base.rotation.x = -Math.PI / 2;
    base.position.set(bx, by + 0.08, bz);
    g.add(base);

    // 9 montones grandes de papel viejo (cada uno funciona como trampolín!)
    const pileMat = new THREE.MeshLambertMaterial({
      color: 0xf4ead2,
      map: this._paperTex || null
    });
    const offsets = [
      [-10, -10, 3.6, 1.8], [0, -10, 4.1, 2.2], [10, -10, 3.4, 1.7],
      [-10, 0, 3.9, 2.1], [0, 0, 4.9, 2.9], [10, 0, 3.7, 2.0],
      [-10, 10, 3.5, 1.7], [0, 10, 4.2, 2.3], [10, 10, 3.6, 1.9]
    ];
    for (const [ox, oz, rad, h] of offsets) {
      const px = bx + ox;
      const pz = bz + oz;
      const py = this._groundY(px, pz);
      const pile = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), pileMat);
      pile.position.set(px, py + h * 0.5, pz);
      pile.rotation.y = (ox + oz) * 0.17;
      g.add(pile);
      this.paperPiles.push({ x: px, z: pz, y: py, radius: rad, height: h });
    }

    const signTex = makeSignTexture('CUADRA DE PAPELES', 'SALTA EN LA BASURA · TRAMPOLÍN');
    if (signTex) {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(6.6, 1.5),
        new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      );
      sign.position.set(bx, by + 3.4, bz + 16.5);
      g.add(sign);
    }

    this.group.add(g);
  }

  _buildCerroZapata() {
    const g = new THREE.Group();
    g.name = 'cerro_emiliano_zapata';
    const zx = this.zapataPos.x;
    const zz = this.zapataPos.z;
    const baseY = this._groundY(zx, zz);

    const rockMat = new THREE.MeshLambertMaterial({ color: 0x7c7265, flatShading: true });
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x998e7f, flatShading: true });

    // Montaña escalonada alta
    const tiers = [
      { r1: 28, r2: 20, h: 10 },
      { r1: 20, r2: 13, h: 10 },
      { r1: 13, r2: 8.5, h: 9 }
    ];
    let curY = baseY;
    for (const t of tiers) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(t.r2, t.r1, t.h, 8), rockMat);
      m.position.set(zx, curY + t.h * 0.5, zz);
      g.add(m);
      curY += t.h;
    }
    this.zapataTopY = curY;

    // Barda de piedras en la cima (para saltar y simular volar!)
    const wallBlocks = 9;
    for (let i = 0; i < wallBlocks; i++) {
      const ang = -Math.PI * 0.45 + (i / (wallBlocks - 1)) * Math.PI * 0.9;
      const wx = zx + Math.sin(ang) * 7.6;
      const wz = zz + Math.cos(ang) * 7.6;
      const stone = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.35, 1.15), wallMat);
      stone.position.set(wx, curY + 0.65, wz);
      stone.rotation.y = ang;
      g.add(stone);
    }

    const signTex = makeSignTexture('CERRO EMILIANO ZAPATA', 'BARDA DE PIEDRAS · SALTA Y VUELA');
    if (signTex) {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 1.6),
        new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      );
      sign.position.set(zx, curY + 3.4, zz + 5.2);
      g.add(sign);
    }

    this.group.add(g);
  }

  // ---------- Interacción con el Sepulturero ----------
  isNearSepulturero(px, pz, radius = 6.5) {
    if (!this.sepultureroPos) return false;
    return Math.hypot(px - this.sepultureroPos.x, pz - this.sepultureroPos.z) <= radius;
  }

  buyBottles(qty = 5, price = 120) {
    if (!this.spendMoney(price)) {
      this.onToast('Sepulturero', `Necesitas ${price} D para comprar ${qty} botellas de vidrio.`);
      return false;
    }
    this.emptyBottles += qty;
    this.onToast('El Sepulturero', `Compraste ${qty} botellas vacías. Rellénalas con arena (R) en el Valle.`);
    return true;
  }

  buyCardboardShield(price = 90) {
    if (!this.spendMoney(price)) {
      this.onToast('Sepulturero', `Necesitas ${price} D para un escudo de cartón.`);
      return false;
    }
    this.shieldHp = 100;
    this.onToast('Escudo de Cartón', '¡Listo! Tu escudo de cartón absorbe golpes de botellas con tierra.');
    return true;
  }

  refillBottles() {
    if (this.emptyBottles <= 0) {
      this.onToast('Botellas', 'No tienes botellas vacías. Cómpralas con el Sepulturero del Panteón.');
      return 0;
    }
    const n = this.emptyBottles;
    this.emptyBottles = 0;
    this.filledBottles += n;
    this.onToast('Arena recogida', `Rellenaste ${n} botellas con tierra. ¡Lánzalas con F!`);
    return n;
  }

  startBottleWar(origin = this.panteonPos) {
    // Limpiar equipo anterior
    for (const b of this.teamBots) {
      if (b.mesh && b.mesh.parent) this.group.remove(b.mesh);
    }
    this.teamBots = [];
    this.warActive = true;
    this.scoreAlly = 0;
    this.scoreRival = 0;
    this.allyCount = 2;

    const allyMat = new THREE.MeshLambertMaterial({ color: 0x22c55e });
    const rivalMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
    const headMat = new THREE.MeshLambertMaterial({ color: 0xe6b995 });
    const makeBot = (x, z, team) => {
      const m = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.9, 7), team === 'ally' ? allyMat : rivalMat);
      body.position.y = 0.85;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), headMat);
      head.position.y = 1.48;
      m.add(body, head);
      m.position.set(x, this._groundY(x, z), z);
      this.group.add(m);
      return { mesh: m, x, z, team, throwCd: 1.5 + Math.random() * 2.0, phase: Math.random() * 6 };
    };

    for (let i = 0; i < 2; i++) {
      this.teamBots.push(makeBot(origin.x - 4 + i * 3, origin.z + 6, 'ally'));
    }
    for (let i = 0; i < 3; i++) {
      this.teamBots.push(makeBot(origin.x - 5 + i * 5, origin.z + 18, 'rival'));
    }
    this.onToast('¡Guerra de Botellas!', 'Equipo Verde (tú + 2 NPCs) vs Equipo Rojo. Rellena con R y lanza con F.');
  }

  throwBottle(origin, dir, team = 'ally') {
    if (team === 'ally' && origin.isPlayer) {
      if (this.filledBottles <= 0) {
        if (this.emptyBottles > 0) this.refillBottles();
        else this.onToast('Sin botellas', 'Compra botellas con el Sepulturero afuera del Panteón.');
        return false;
      }
      this.filledBottles--;
    }
    const mesh = new THREE.Mesh(this._bottleGeo, this._bottleMatFilled);
    mesh.position.set(origin.x, (origin.y || 0) + 1.35, origin.z);
    this.group.add(mesh);
    const speed = 22;
    this.projectiles.push({
      mesh,
      team,
      vx: dir.x * speed,
      vy: 6.2,
      vz: dir.z * speed,
      life: 0
    });
    return true;
  }

  _spawnDust(x, y, z) {
    const m = new THREE.Mesh(this._dustGeo, this._dustMat);
    m.position.set(x, y, z);
    this.group.add(m);
    this.dustPuffs.push({ mesh: m, life: 0 });
  }

  update(dt, player) {
    if (!player) return;
    if (this._bounceCd > 0) this._bounceCd -= dt;
    if (this._throwCd > 0) this._throwCd -= dt;

    // 1. Trampolines de papel viejo en G. De la Unión
    if (this._bounceCd <= 0) {
      for (const p of this.paperPiles) {
        const d = Math.hypot(player.x - p.x, player.z - p.z);
        if (d < p.radius + 0.6 && player.y <= p.y + p.height + 1.0 && player.y >= p.y - 0.5 && (player.vy || 0) <= 0.8) {
          player.vy = 16.5;
          player.grounded = false;
          this._bounceCd = 0.45;
          this._spawnDust(player.x, player.y + 0.2, player.z);
          this.onToast('Cuadra de Papeles', '¡BOING! Rebotaste en los documentos viejos ilegibles.');
          break;
        }
      }
    }

    // 2. Cerro de Emiliano Zapata: simular volar/planear al saltar desde la barda de piedras
    const dz = Math.hypot(player.x - this.zapataPos.x, player.z - this.zapataPos.z);
    if (dz < 14 && player.y > this.zapataTopY - 2 && !player.grounded && (player.vy || 0) < 0) {
      this.gliding = true;
      this.onToast('Cerro Emiliano Zapata', '¡Saltaste de la barda de piedras! Planeando sobre el valle…');
    }
    if (this.gliding) {
      if (player.grounded) {
        this.gliding = false;
      } else if ((player.vy || 0) < -2.4) {
        player.vy = -2.4;
      }
    }

    // 3. Actualizar proyectiles de botellas con tierra
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life += dt;
      pr.vy -= 18 * dt;
      pr.mesh.position.x += pr.vx * dt;
      pr.mesh.position.y += pr.vy * dt;
      pr.mesh.position.z += pr.vz * dt;
      pr.mesh.rotation.x += dt * 10;

      const gy = this._groundY(pr.mesh.position.x, pr.mesh.position.z);
      let hit = pr.mesh.position.y <= gy + 0.15 || pr.life > 3.5;

      // Golpe al jugador si viene del equipo rival
      if (!hit && pr.team === 'rival' && Math.hypot(pr.mesh.position.x - player.x, pr.mesh.position.z - player.z) < 1.2) {
        hit = true;
        if (this.shieldHp > 0) {
          this.shieldHp = Math.max(0, this.shieldHp - 22);
          this.onToast('¡Bloqueado!', `Tu escudo de cartón detuvo el botellazo (${this.shieldHp}% restante).`);
        } else {
          this.scoreRival++;
          this.onToast('¡Botellazo de tierra!', 'Cúbrete o compra un escudo de cartón con el Sepulturero.');
        }
      }
      // Golpe a NPCs del equipo contrario
      if (!hit) {
        for (const b of this.teamBots) {
          if (b.team === pr.team) continue;
          if (Math.hypot(pr.mesh.position.x - b.x, pr.mesh.position.z - b.z) < 1.3) {
            hit = true;
            if (pr.team === 'ally') this.scoreAlly++;
            else this.scoreRival++;
            break;
          }
        }
      }

      if (hit) {
        this._spawnDust(pr.mesh.position.x, gy + 0.4, pr.mesh.position.z);
        this.group.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // 4. IA ligera de los equipos en guerra de botellas
    if (this.warActive && Math.hypot(player.x - this.panteonPos.x, player.z - this.panteonPos.z) < 80) {
      for (const b of this.teamBots) {
        b.phase += dt;
        b.throwCd -= dt;
        b.x += Math.sin(b.phase * 0.9) * dt * 1.4;
        b.mesh.position.set(b.x, this._groundY(b.x, b.z), b.z);
        if (b.throwCd <= 0) {
          b.throwCd = 2.8 + Math.random() * 2.2;
          const target = b.team === 'ally'
            ? this.teamBots.find((t) => t.team === 'rival')
            : { x: player.x, z: player.z };
          if (target) {
            const dx = target.x - b.x;
            const dzT = target.z - b.z;
            const len = Math.max(0.1, Math.hypot(dx, dzT));
            this.throwBottle({ x: b.x, y: b.mesh.position.y, z: b.z }, { x: dx / len, z: dzT / len }, b.team);
          }
        }
      }
    }

    // 5. Nubes de tierra/hojas temporales
    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const d = this.dustPuffs[i];
      d.life += dt;
      d.mesh.scale.setScalar(1 + d.life * 4.5);
      d.mesh.position.y += dt * 1.4;
      if (d.life > 0.65) {
        this.group.remove(d.mesh);
        this.dustPuffs.splice(i, 1);
      }
    }
  }

  getLandmarks() {
    return [
      { id: 'lore_panteon', name: 'Panteón del Valle (Sepulturero)', x: this.panteonPos.x, z: this.panteonPos.z, color: '#ef4444', main: true },
      { id: 'lore_papeles', name: 'Cuadra de Papeles (G. De la Unión)', x: this.paperBlockPos.x, z: this.paperBlockPos.z, color: '#f59e0b', main: true },
      { id: 'lore_zapata', name: 'Cerro de Emiliano Zapata', x: this.zapataPos.x, z: this.zapataPos.z, color: '#22c55e', main: true }
    ];
  }

  dispose() {
    if (this.group && this.group.parent) this.group.parent.remove(this.group);
    this._bottleGeo.dispose();
    this._bottleMatFilled.dispose();
    this._dustGeo.dispose();
    this._dustMat.dispose();
  }
}
