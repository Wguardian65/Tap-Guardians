import { COLORS } from '../config.js';

/** Procedural textures so Phase 1 needs no external image assets. */
export function generateTextures(scene) {
  makeForestBg(scene);
  makePlayer(scene);
  makeMonsterBodies(scene);
  makeUiBits(scene);
  makeSlash(scene);
}

function g(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const gfx = scene.make.graphics({ x: 0, y: 0, add: false });
  draw(gfx);
  gfx.generateTexture(key, w, h);
  gfx.destroy();
}

function makeForestBg(scene) {
  g(scene, 'bg-forest', 390, 844, (gfx) => {
    gfx.fillGradientStyle(0x1a2430, 0x1a2430, 0x16121f, 0x16121f, 1);
    gfx.fillRect(0, 0, 390, 844);
    // canopy haze
    gfx.fillStyle(0x243528, 0.85);
    gfx.fillEllipse(195, 120, 420, 220);
    // trees
    for (let i = 0; i < 7; i++) {
      const x = 20 + i * 55;
      gfx.fillStyle(0x1c2a22, 1);
      gfx.fillRect(x + 14, 180, 14, 280);
      gfx.fillStyle(0x2f4a38, 0.95);
      gfx.fillTriangle(x - 10, 240, x + 21, 120 + (i % 3) * 20, x + 52, 240);
      gfx.fillTriangle(x - 4, 200, x + 21, 90 + (i % 2) * 18, x + 46, 200);
    }
    // crystal shards
    for (let i = 0; i < 8; i++) {
      const x = 30 + i * 45;
      const y = 520 + (i % 3) * 40;
      gfx.fillStyle(COLORS.aether, 0.55);
      gfx.fillTriangle(x, y, x + 10, y - 28, x + 20, y);
      gfx.lineStyle(1, 0xd4af37, 0.35);
      gfx.strokeTriangle(x, y, x + 10, y - 28, x + 20, y);
    }
    // ground
    gfx.fillStyle(0x1a1510, 1);
    gfx.fillEllipse(195, 720, 460, 180);
    gfx.fillStyle(0x2a2238, 0.5);
    gfx.fillEllipse(195, 700, 280, 60);
  });
}

function makePlayer(scene) {
  g(scene, 'player', 96, 128, (gfx) => {
    // cape
    gfx.fillStyle(0x382452, 1);
    gfx.fillTriangle(18, 48, 48, 40, 12, 110);
    // armor
    gfx.fillStyle(0x4a5568, 1);
    gfx.fillRoundedRect(30, 42, 40, 46, 8);
    // head
    gfx.fillStyle(0xd7c4a8, 1);
    gfx.fillCircle(50, 30, 16);
    // helm crest
    gfx.fillStyle(COLORS.aether, 1);
    gfx.fillTriangle(50, 8, 40, 24, 60, 24);
    // eyes glow
    gfx.fillStyle(0xb8f0ff, 1);
    gfx.fillCircle(44, 30, 2.5);
    gfx.fillCircle(56, 30, 2.5);
    // arms / sword
    gfx.fillStyle(0x4a5568, 1);
    gfx.fillRect(68, 50, 12, 28);
    gfx.fillStyle(0xc0c8d4, 1);
    gfx.fillRect(78, 28, 6, 58);
    gfx.fillStyle(COLORS.gold, 1);
    gfx.fillRect(74, 54, 14, 6);
    // legs
    gfx.fillStyle(0x2d3340, 1);
    gfx.fillRect(34, 86, 14, 30);
    gfx.fillRect(52, 86, 14, 30);
    // boots
    gfx.fillStyle(0x16121f, 1);
    gfx.fillRect(32, 112, 18, 10);
    gfx.fillRect(50, 112, 18, 10);
    // core shard on chest
    gfx.fillStyle(COLORS.corruption, 1);
    gfx.fillCircle(50, 62, 6);
    gfx.fillStyle(0xff8aa8, 0.8);
    gfx.fillCircle(50, 62, 3);
  });
}

function makeMonsterBodies(scene) {
  const shapes = {
    crawler: (gfx, tint) => {
      gfx.fillStyle(tint, 1);
      gfx.fillEllipse(64, 70, 90, 50);
      gfx.fillCircle(40, 48, 22);
      gfx.fillCircle(88, 48, 18);
      gfx.fillStyle(COLORS.corruption, 1);
      gfx.fillCircle(36, 44, 5);
      gfx.fillCircle(84, 44, 4);
      for (let i = 0; i < 6; i++) {
        gfx.fillStyle(0x2a1a40, 1);
        gfx.fillRect(20 + i * 16, 88, 4, 22);
      }
    },
    wolf: (gfx, tint) => {
      gfx.fillStyle(tint, 1);
      gfx.fillEllipse(64, 72, 100, 48);
      gfx.fillTriangle(110, 60, 140, 72, 110, 84);
      gfx.fillCircle(40, 52, 24);
      gfx.fillTriangle(28, 34, 36, 18, 44, 34);
      gfx.fillTriangle(44, 34, 52, 16, 58, 34);
      gfx.fillStyle(0xff6688, 1);
      gfx.fillCircle(34, 52, 4);
      gfx.fillCircle(48, 52, 4);
    },
    slime: (gfx, tint) => {
      gfx.fillStyle(tint, 0.9);
      gfx.fillEllipse(64, 78, 100, 70);
      gfx.fillStyle(0xffffff, 0.25);
      gfx.fillEllipse(48, 60, 30, 18);
      gfx.fillStyle(0x102010, 1);
      gfx.fillCircle(48, 70, 6);
      gfx.fillCircle(78, 70, 6);
      gfx.fillStyle(0x9cffb0, 1);
      gfx.fillCircle(64, 40, 8);
    },
    spider: (gfx, tint) => {
      gfx.fillStyle(tint, 1);
      gfx.fillCircle(64, 70, 28);
      gfx.fillCircle(64, 48, 18);
      gfx.lineStyle(4, 0x1a2010, 1);
      for (let i = 0; i < 4; i++) {
        gfx.lineBetween(40, 70, 8, 40 + i * 18);
        gfx.lineBetween(88, 70, 120, 40 + i * 18);
      }
      gfx.fillStyle(0xff4060, 1);
      gfx.fillCircle(58, 46, 3);
      gfx.fillCircle(70, 46, 3);
    },
    stalker: (gfx, tint) => {
      gfx.fillStyle(tint, 1);
      gfx.fillRoundedRect(40, 30, 48, 80, 16);
      gfx.fillCircle(64, 28, 20);
      gfx.fillStyle(0x16121f, 1);
      gfx.fillEllipse(64, 28, 28, 10);
      gfx.fillStyle(COLORS.aether, 1);
      gfx.fillCircle(56, 30, 3);
      gfx.fillCircle(72, 30, 3);
      gfx.fillStyle(0x2a1838, 0.8);
      gfx.fillTriangle(40, 50, 10, 100, 40, 90);
      gfx.fillTriangle(88, 50, 118, 100, 88, 90);
    },
  };

  for (const [body, draw] of Object.entries(shapes)) {
    // generate a neutral key; tint applied at runtime
    g(scene, `monster-${body}`, 128, 128, (gfx) => draw(gfx, 0xffffff));
  }
}

function makeUiBits(scene) {
  g(scene, 'panel', 64, 64, (gfx) => {
    gfx.fillStyle(COLORS.panel, 0.92);
    gfx.fillRoundedRect(0, 0, 64, 64, 10);
    gfx.lineStyle(2, COLORS.panelBorder, 1);
    gfx.strokeRoundedRect(1, 1, 62, 62, 10);
  });

  g(scene, 'gold-coin', 32, 32, (gfx) => {
    gfx.fillStyle(COLORS.gold, 1);
    gfx.fillCircle(16, 16, 14);
    gfx.fillStyle(0xffe9a0, 1);
    gfx.fillCircle(12, 12, 5);
    gfx.lineStyle(2, 0x8a6a14, 1);
    gfx.strokeCircle(16, 16, 14);
  });
}

function makeSlash(scene) {
  g(scene, 'slash', 64, 64, (gfx) => {
    gfx.lineStyle(6, 0xffffff, 1);
    gfx.beginPath();
    gfx.moveTo(8, 48);
    gfx.lineTo(28, 18);
    gfx.lineTo(56, 8);
    gfx.strokePath();
    gfx.lineStyle(2, COLORS.aether, 1);
    gfx.beginPath();
    gfx.moveTo(12, 52);
    gfx.lineTo(32, 24);
    gfx.lineTo(58, 14);
    gfx.strokePath();
  });
}
