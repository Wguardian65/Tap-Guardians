import { COLORS, GAME, LAYOUT, RARITY } from '../config.js';
import { formatNumber } from '../core/NumberFormatter.js';
import { regionForStage, RIFTS } from '../data/regions.js';
import { HEROES } from '../data/heroes.js';
import { RELIC_SLOTS } from '../data/weapons.js';
import { SKILL_TREE, SKILL_PATHS, ABILITIES } from '../data/skills.js';
import { FAMILIARS } from '../data/familiars.js';
import { ACHIEVEMENTS } from '../data/achievements.js';

export class UIScene extends Phaser.Scene {
  constructor() {
    super('UIScene');
  }

  create() {
    const { width, height } = this.scale;
    this.gameState = this.registry.get('gameState');
    this.saveManager = this.registry.get('saveManager');
    this.sysx = this.registry.get('systems');
    this.audio = this.registry.get('audio') || this.sysx.audio;
    this.tab = 'battle';
    this.panelNodes = [];

    // Top bar
    this.add.rectangle(width / 2, LAYOUT.topBarH / 2, width, LAYOUT.topBarH, COLORS.panel, 0.94).setDepth(100);
    this.topAccent = this.add.rectangle(width / 2, LAYOUT.topBarH, width, 2, COLORS.gold, 0.45).setDepth(101);
    this.titleText = this.add.text(12, 8, GAME.name, { fontFamily: 'Georgia, serif', fontSize: '14px', color: '#f4eefc' }).setDepth(102);
    this.nameText = this.add.text(12, 26, '', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: '#b9a8d4' }).setDepth(102);
    this.currencyText = this.add.text(width - 12, 20, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#d4af37', align: 'right',
    }).setOrigin(1, 0.5).setDepth(102);
    this.settingsBtn = this.add.text(width - 12, 42, '⚙ More', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#cbb6ef',
    }).setOrigin(1, 0.5).setDepth(102).setInteractive({ useHandCursor: true });
    this.settingsBtn.on('pointerdown', () => { this.audio?.ui(); this.openTab('shop'); });

    // Stage strip + theme band progress
    const stageY = LAYOUT.topBarH + LAYOUT.stageBarH / 2;
    this.add.rectangle(width / 2, stageY, width, LAYOUT.stageBarH, 0x241833, 0.9).setDepth(100);
    this.regionText = this.add.text(width / 2, stageY - 10, '', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#cbb6ef' }).setOrigin(0.5).setDepth(102);
    this.stageText = this.add.text(width / 2, stageY + 6, '', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '12px', color: '#f4eefc' }).setOrigin(0.5).setDepth(102);
    this.themeBarBg = this.add.rectangle(width / 2, stageY + 18, width - 48, 4, 0x3a2a50, 1).setDepth(102);
    this.themeBarFill = this.add.rectangle(24, stageY + 18, 4, 4, COLORS.magenta, 1).setOrigin(0, 0.5).setDepth(103);

    // Overlay panel for non-battle tabs
    this.overlayBg = this.add.rectangle(width / 2, (LAYOUT.combatTop + height - LAYOUT.bottomNavH) / 2, width, height - LAYOUT.topBarH - LAYOUT.stageBarH - LAYOUT.bottomNavH, 0x120e1c, 0.97)
      .setDepth(150).setVisible(false).setInteractive();
    this.overlayTitle = this.add.text(width / 2, LAYOUT.combatTop - 8, '', {
      fontFamily: 'Georgia, serif', fontSize: '18px', color: '#f4eefc',
    }).setOrigin(0.5).setDepth(151).setVisible(false);

    // Upgrade panel (battle only)
    const panelY = height - LAYOUT.bottomNavH - LAYOUT.upgradePanelH / 2;
    this.upgradeRoot = this.add.container(0, 0).setDepth(100);
    const ubg = this.add.rectangle(width / 2, panelY, width, LAYOUT.upgradePanelH, 0x1a1428, 0.96);
    this.upgradeInfo = this.add.text(14, panelY - 30, '', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#b9a8d4' });
    this.qtyModes = [1, 10, 100, 'MAX'];
    this.qtyButtons = this.qtyModes.map((mode, i) => {
      const x = 28 + i * 48;
      const y = panelY + 8;
      const bg = this.add.rectangle(x, y, 42, 22, COLORS.voidPurple, 1).setStrokeStyle(1, COLORS.panelBorder).setInteractive({ useHandCursor: true });
      const label = this.add.text(x, y, mode === 'MAX' ? 'MAX' : `x${mode}`, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: '#f4eefc' }).setOrigin(0.5);
      bg.on('pointerdown', () => { this.gameState.data.upgradeQtyMode = mode; this.refreshUpgrades(); });
      return { mode, bg, label };
    });
    this.buyBtn = this.add.rectangle(width - 88, panelY + 4, 150, 40, COLORS.aether, 1).setStrokeStyle(2, COLORS.gold).setInteractive({ useHandCursor: true });
    this.buyLabel = this.add.text(width - 88, panelY - 4, 'Upgrade', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '12px', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
    this.buyCost = this.add.text(width - 88, panelY + 12, '', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: '#ffe9a0' }).setOrigin(0.5);
    this.buyBtn.on('pointerdown', () => this.tryBuy());
    this.upgradeRoot.add([ubg, this.upgradeInfo, ...this.qtyButtons.flatMap((q) => [q.bg, q.label]), this.buyBtn, this.buyLabel, this.buyCost]);

    // Challenge boss
    const challengeY = height - LAYOUT.bottomNavH - LAYOUT.upgradePanelH - LAYOUT.abilityBarH - 18;
    this.challengeBtn = this.add.rectangle(width / 2, challengeY, 220, 28, COLORS.corruption, 1).setStrokeStyle(2, COLORS.gold).setDepth(110).setInteractive({ useHandCursor: true }).setVisible(false);
    this.challengeLabel = this.add.text(width / 2, challengeY, 'Challenge Boss', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '12px', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5).setDepth(111).setVisible(false);
    this.challengeBtn.on('pointerdown', () => this.registry.set('challenge-boss', true));

    // Bottom nav — all unlocked now
    const navY = height - LAYOUT.bottomNavH / 2;
    this.add.rectangle(width / 2, navY, width, LAYOUT.bottomNavH, COLORS.panel, 0.96).setDepth(100);
    this.add.rectangle(width / 2, height - LAYOUT.bottomNavH, width, 2, COLORS.panelBorder, 0.7).setDepth(101);
    const tabs = [
      { id: 'battle', label: 'Battle' },
      { id: 'heroes', label: 'Heroes' },
      { id: 'relics', label: 'Relics' },
      { id: 'skills', label: 'Skills' },
      { id: 'shop', label: 'More' },
    ];
    this.navLabels = [];
    this.navUnder = [];
    tabs.forEach((tab, i) => {
      const x = (width / tabs.length) * (i + 0.5);
      const label = this.add.text(x, navY - 4, tab.label, {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '12px', color: '#f4eefc',
      }).setOrigin(0.5).setDepth(102).setInteractive({ useHandCursor: true });
      const under = this.add.rectangle(x, navY + 16, 34, 3, COLORS.aether, i === 0 ? 1 : 0).setDepth(102);
      label.on('pointerdown', () => this.openTab(tab.id));
      this.navLabels.push({ id: tab.id, label, under });
    });

    this.toast = this.add.text(width / 2, height * 0.48, '', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '16px', color: '#d4af37', stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(300).setAlpha(0);

    this.popup = this.add.container(width / 2, height / 2).setDepth(320).setVisible(false);

    this.refresh();
    this.refreshUpgrades();
    this.gameState.onChange(() => { this.refresh(); this.refreshUpgrades(); if (this.tab !== 'battle') this.renderTab(); });
    this.registry.events.on('setdata', (_p, key, value) => {
      if (key === 'toast' && value) this.flashToast(value);
      if (key === 'battleHud' || key === 'ui-refresh') { this.refresh(); this.refreshUpgrades(); }
      if (key === 'offlineReward' && value) this.showOfflinePopup(value);
    });
    this.registry.events.on('changedata', (_p, key, value) => {
      if (key === 'toast' && value) this.flashToast(value);
      if (key === 'battleHud' || key === 'ui-refresh') { this.refresh(); this.refreshUpgrades(); }
    });

    const offline = this.registry.get('offlineReward');
    if (offline) this.time.delayedCall(400, () => this.showOfflinePopup(offline));
  }

  openTab(id) {
    this.tab = id;
    this.navLabels.forEach(({ id: tid, under, label }) => {
      under.setAlpha(tid === id ? 1 : 0);
      label.setColor(tid === id ? '#f4eefc' : '#9a8bb8');
    });
    const battle = id === 'battle';
    this.upgradeRoot.setVisible(battle);
    this.overlayBg.setVisible(!battle);
    this.overlayTitle.setVisible(!battle);
    this.clearPanel();
    if (!battle) this.renderTab();
    // Pause battle input visually only — combat continues for heroes
    const battleScene = this.scene.get('BattleScene');
    if (battleScene?.abilityBtns) {
      battleScene.abilityBtns.forEach(({ bg, label, cd }) => {
        bg.setVisible(battle); label.setVisible(battle); cd.setVisible(battle);
      });
    }
  }

  clearPanel() {
    this.panelNodes.forEach((n) => n.destroy());
    this.panelNodes = [];
  }

  addPanel(...nodes) {
    nodes.forEach((n) => { n.setDepth(152); this.panelNodes.push(n); });
  }

  renderTab() {
    this.clearPanel();
    const { width } = this.scale;
    const top = LAYOUT.combatTop + 8;
    if (this.tab === 'heroes') this.renderHeroes(top, width);
    else if (this.tab === 'relics') this.renderRelics(top, width);
    else if (this.tab === 'skills') this.renderSkills(top, width);
    else if (this.tab === 'shop') this.renderMore(top, width);
  }

  renderHeroes(top, width) {
    this.overlayTitle.setText('Realmwalkers');
    let y = top + 24;
    const dps = formatNumber(Math.floor(this.sysx.heroes.totalDps(this.sysx.combat.bonuses().heroMult)));
    this.addPanel(this.add.text(width / 2, y, `Squad DPS ${dps}`, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '12px', color: '#cbb6ef' }).setOrigin(0.5));
    y += 22;
    HEROES.forEach((h) => {
      const row = this.gameState.data.heroes[h.id] || { unlocked: false, level: 0 };
      const line = row.unlocked
        ? `${h.name} Lv${row.level} · ${formatNumber(Math.floor(this.sysx.heroes.dps(h.id)))} dps`
        : `${h.name} — ${formatNumber(h.unlockCost)} gold`;
      const t = this.add.text(16, y, line, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: row.unlocked ? '#f4eefc' : '#8a7a9a' });
      const btn = this.add.text(width - 16, y, row.unlocked ? 'Upgrade' : 'Recruit', {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#d4af37',
      }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        const r = row.unlocked ? this.sysx.heroes.upgrade(h.id, 1) : this.sysx.heroes.unlock(h.id);
        this.flashToast(r.ok ? (row.unlocked ? 'Hero upgraded' : `${h.name} joins you`) : 'Not enough gold');
        this.saveManager.save();
        this.renderTab();
        this.refresh();
      });
      this.addPanel(t, btn);
      y += 28;
    });
  }

  renderRelics(top, width) {
    this.overlayTitle.setText('Relics');
    let y = top + 20;
    this.addPanel(this.add.text(16, y, 'Equipped', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '12px', color: '#d4af37' }));
    y += 18;
    for (const slot of RELIC_SLOTS) {
      const id = this.gameState.data.equipped?.[slot];
      const item = (this.gameState.data.inventory || []).find((i) => i.id === id);
      const label = item ? `${slot}: ${item.name}` : `${slot}: —`;
      this.addPanel(this.add.text(20, y, label, {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: item ? (RARITY[item.rarity]?.color || '#fff') : '#6d5f82',
      }));
      y += 16;
    }
    y += 8;
    this.addPanel(this.add.text(16, y, `Inventory (${(this.gameState.data.inventory || []).length}) — tap to equip`, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '12px', color: '#d4af37' }));
    y += 18;
    const inv = (this.gameState.data.inventory || []).slice(-12).reverse();
    inv.forEach((item) => {
      const t = this.add.text(20, y, `${item.name} [${item.rarity}]`, {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: RARITY[item.rarity]?.color || '#fff',
      }).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => {
        this.sysx.equipment.equip(item.id);
        this.flashToast(`Equipped ${item.name}`);
        this.saveManager.save();
        this.renderTab();
      });
      const sal = this.add.text(width - 16, y, 'Salvage', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: '#ba304d' }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
      sal.on('pointerdown', () => {
        const r = this.sysx.equipment.salvage(item.id);
        this.flashToast(r ? `Salvaged +${r.gold}g` : 'Cannot salvage');
        this.saveManager.save();
        this.renderTab();
        this.refresh();
      });
      this.addPanel(t, sal);
      y += 16;
      if (y > this.scale.height - LAYOUT.bottomNavH - 20) return;
    });
  }

  renderSkills(top, width) {
    this.overlayTitle.setText('Path of Ascension');
    let y = top + 18;
    const pts = this.sysx.skills.skillPoints();
    this.addPanel(this.add.text(width / 2, y, `Skill points: ${pts}  ·  Soul shards: ${formatNumber(this.gameState.data.soulShards || 0)}`, {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#cbb6ef',
    }).setOrigin(0.5));
    y += 20;
    SKILL_PATHS.forEach((p) => {
      this.addPanel(this.add.text(16, y, p.name, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#d4af37' }));
      y += 16;
      SKILL_TREE.filter((n) => n.path === p.id).forEach((n) => {
        const lvl = this.gameState.data.skills[n.id] || 0;
        const t = this.add.text(24, y, `${n.name} ${lvl}/${n.max} — ${n.desc}`, {
          fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: lvl > 0 ? '#f4eefc' : '#8a7a9a',
        }).setInteractive({ useHandCursor: true });
        t.on('pointerdown', () => {
          const ok = this.sysx.skills.buy(n.id);
          this.flashToast(ok ? `Learned ${n.name}` : 'Need points / requirements');
          this.saveManager.save();
          this.renderTab();
        });
        this.addPanel(t);
        y += 15;
      });
      y += 4;
    });
    y += 6;
    this.addPanel(this.add.text(16, y, 'Abilities unlock by stage — use buttons on Battle', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: '#8a7a9a',
    }));
    y += 16;
    ABILITIES.forEach((a) => {
      const unlocked = this.sysx.skills.abilityUnlocked(a.id);
      this.addPanel(this.add.text(24, y, `${a.name} (st ${a.unlockStage}) ${unlocked ? '✓' : '🔒'}`, {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: unlocked ? '#f4eefc' : '#6d5f82',
      }));
      y += 14;
    });
  }

  renderMore(top, width) {
    this.overlayTitle.setText('Realm & Meta');
    let y = top + 20;
    const d = this.gameState.data;

    const mkBtn = (label, yPos, fn) => {
      const b = this.add.rectangle(width / 2, yPos, width - 40, 32, COLORS.voidPurple, 1).setStrokeStyle(1, COLORS.panelBorder).setInteractive({ useHandCursor: true });
      const t = this.add.text(width / 2, yPos, label, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '12px', color: '#f4eefc' }).setOrigin(0.5);
      b.on('pointerdown', fn);
      this.addPanel(b, t);
    };

    // Rebirth
    const prev = this.sysx.rebirth.preview();
    this.addPanel(this.add.text(20, y, prev.unlocked
      ? `Rebirth ready — gain ${prev.shards} Soul Shards`
      : `Rebirth unlocks at stage 100 (best ${d.highestStage})`, {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#cbb6ef',
    }));
    y += 28;
    mkBtn(prev.unlocked ? `Rebirth (+${prev.shards} shards)` : 'Rebirth locked', y, () => {
      if (!prev.unlocked) { this.flashToast('Reach stage 100'); return; }
      this.confirmRebirth();
    });
    y += 40;

    // Daily
    mkBtn('Claim Daily Offering', y, () => {
      const r = this.sysx.achievements.claimDaily();
      this.flashToast(r.ok ? `Day ${r.offer.day}: +${formatNumber(r.offer.gold)}g` : 'Already claimed today');
      this.saveManager.save();
      this.refresh();
    });
    y += 40;

    // Corruption
    this.addPanel(this.add.text(20, y, `Corruption level: ${d.corruptionLevel || 0} (harder, better gold)`, {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#ba304d',
    }));
    y += 24;
    mkBtn('Raise Corruption', y, () => {
      d.corruptionLevel = Math.min(20, (d.corruptionLevel || 0) + 1);
      this.gameState.notify('corr');
      this.flashToast(`Corruption ${d.corruptionLevel}`);
      this.saveManager.save();
      this.renderTab();
    });
    y += 40;
    mkBtn('Lower Corruption', y, () => {
      d.corruptionLevel = Math.max(0, (d.corruptionLevel || 0) - 1);
      this.gameState.notify('corr');
      this.renderTab();
    });
    y += 40;

    // Rifts
    this.addPanel(this.add.text(20, y, `Active Rift: ${d.activeRift || 'None'}`, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#cbb6ef' }));
    y += 24;
    RIFTS.forEach((rift) => {
      const t = this.add.text(28, y, `${rift.name}${d.activeRift === rift.id ? ' ●' : ''}`, {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#f4eefc',
      }).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => {
        d.activeRift = d.activeRift === rift.id ? null : rift.id;
        this.flashToast(d.activeRift ? `${rift.name} active` : 'Rift closed');
        this.gameState.notify('rift');
        this.renderTab();
      });
      this.addPanel(t);
      y += 16;
    });
    y += 10;

    // Familiars
    this.addPanel(this.add.text(20, y, 'Familiars', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '12px', color: '#d4af37' }));
    y += 18;
    FAMILIARS.forEach((f) => {
      const row = d.familiars?.[f.id];
      const line = row?.unlocked ? `${f.name} Lv${row.level}${d.activeFamiliar === f.id ? ' (active)' : ''}` : `${f.name} @ stage ${f.unlockStage}`;
      const t = this.add.text(28, y, line, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: row?.unlocked ? '#f4eefc' : '#6d5f82' }).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => {
        if (row?.unlocked) {
          this.sysx.familiars.setActive(f.id);
          this.flashToast(`${f.name} accompanies you`);
          this.renderTab();
        }
      });
      this.addPanel(t);
      y += 14;
    });
    y += 12;

    // Achievements count
    const got = Object.keys(d.achievements || {}).length;
    this.addPanel(this.add.text(20, y, `Achievements ${got}/${ACHIEVEMENTS.length}`, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '11px', color: '#cbb6ef' }));
    y += 18;
    this.addPanel(this.add.text(20, y, 'Themes every 100 stages: Void → Frost → Infernal → Cursed → Toxic → Shadow → Celestial → Throne', {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: '#8a7aa3', wordWrap: { width: width - 48 },
    }));
    y += 34;

    // Settings / save
    this.addPanel(this.add.text(20, y, `v${GAME.version}`, {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: '#6d5f82',
    }));
    y += 18;
    mkBtn(`Sound: ${d.settings.sfxMuted ? 'Off' : 'On'}`, y, () => {
      d.settings.sfxMuted = !d.settings.sfxMuted;
      this.audio?.ui();
      this.flashToast(d.settings.sfxMuted ? 'Sound muted' : 'Sound on');
      this.saveManager.save();
      this.renderTab();
    });
    y += 36;
    mkBtn('Toggle Screen Shake', y, () => {
      d.settings.screenShake = !d.settings.screenShake;
      this.audio?.ui();
      this.flashToast(`Shake ${d.settings.screenShake ? 'on' : 'off'}`);
      this.saveManager.save();
    });
    y += 36;
    mkBtn('Rename Warrior', y, () => {
      const next = window.prompt('Warrior name', d.playerName || 'Shatterborn');
      if (!next) return;
      const cleaned = next.trim().slice(0, 18);
      if (!cleaned) return;
      d.playerName = cleaned;
      this.gameState.notify('name');
      this.audio?.ui();
      this.flashToast(`You are ${cleaned}`);
      this.saveManager.save();
      this.refresh();
    });
    y += 36;
    mkBtn('Export Save (console)', y, () => {
      // eslint-disable-next-line no-console
      console.log(this.saveManager.exportSave());
      this.flashToast('Save printed to browser console');
    });
    y += 36;
    mkBtn('Reset Progress (confirm)', y, () => this.confirmReset());
  }

  confirmRebirth() {
    const prev = this.sysx.rebirth.preview();
    const b = this.sysx.combat.bonuses();
    const shards = this.sysx.rebirth.previewShards(b.soulMult);
    this.showConfirm(`Rebirth for ${shards} Soul Shards? Gold and stage reset. Gear kept.`, () => {
      const r = this.sysx.rebirth.perform(b.soulMult);
      if (r.ok) {
        this.flashToast(`Rebirth! +${r.shards} shards`);
        this.sysx.achievements.checkAll();
        this.saveManager.save();
        const battle = this.scene.get('BattleScene');
        battle?.spawnMonster(true);
        this.openTab('battle');
        this.refresh();
      }
    });
  }

  confirmReset() {
    this.showConfirm('Delete ALL progress?', () => {
      localStorage.removeItem(GAME.saveKey);
      localStorage.removeItem(GAME.backupKey);
      location.reload();
    });
  }

  showConfirm(msg, onYes) {
    this.popup.removeAll(true);
    this.popup.setVisible(true);
    const bg = this.add.rectangle(0, 0, 300, 160, 0x1e1730, 0.98).setStrokeStyle(2, COLORS.gold);
    const t = this.add.text(0, -40, msg, {
      fontFamily: 'Trebuchet MS, sans-serif', fontSize: '13px', color: '#f4eefc', align: 'center', wordWrap: { width: 260 },
    }).setOrigin(0.5);
    const yes = this.add.text(-60, 40, 'Confirm', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '14px', color: '#ff8aa8' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const no = this.add.text(60, 40, 'Cancel', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '14px', color: '#cbb6ef' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    yes.on('pointerdown', () => { this.popup.setVisible(false); onYes(); });
    no.on('pointerdown', () => this.popup.setVisible(false));
    this.popup.add([bg, t, yes, no]);
  }

  showOfflinePopup(reward) {
    this.showConfirm(`Welcome back. Offline earnings: +${formatNumber(reward.gold)} gold (${reward.hours}h${reward.capped ? ', capped' : ''}).`, () => {
      this.registry.set('offlineReward', null);
    });
  }

  tryBuy() {
    const mode = this.gameState.data.upgradeQtyMode || 1;
    const result = this.sysx.upgrades.buy(mode);
    this.flashToast(result.ok ? `+${formatNumber(result.damageGain)} tap damage` : 'Not enough gold');
    if (result.ok) this.saveManager.save();
    this.refresh();
    this.refreshUpgrades();
  }

  refreshUpgrades() {
    if (!this.upgradeInfo) return;
    const mode = this.gameState.data.upgradeQtyMode || 1;
    const preview = this.sysx.upgrades.preview(mode);
    const d = this.gameState.data;
    this.upgradeInfo.setText(`Lv ${d.playerLevel} · Tap ${formatNumber(d.tapDamage)} · +${formatNumber(preview.damageGain)} dmg`);
    this.buyCost.setText(`${formatNumber(preview.cost)} gold`);
    this.buyLabel.setText(mode === 'MAX' ? 'Upgrade MAX' : `Upgrade x${preview.qty}`);
    this.buyBtn.setFillStyle(preview.canAfford ? COLORS.aether : 0x3a2a50);
    this.qtyButtons.forEach(({ mode: m, bg }) => {
      const active = String(m) === String(mode);
      bg.setFillStyle(active ? COLORS.aether : COLORS.voidPurple);
    });
  }

  refresh() {
    const d = this.gameState.data;
    const region = regionForStage(d.stage);
    const hud = this.registry.get('battleHud') || {};
    const needed = hud.needed || 5;
    const progress = d.pendingBossStage ? 'farming' : `${d.monstersDefeatedOnStage}/${needed}`;

    this.nameText.setText(`${d.playerName} · Lv ${d.playerLevel}`);
    this.currencyText.setText(`🪙 ${formatNumber(d.gold)}   ✦ ${formatNumber(d.aetherGems || 0)}   ◆ ${formatNumber(d.soulShards || 0)}`);
    this.regionText.setText(hud.themeName || region.name);
    if (hud.themeAccent) {
      this.regionText.setColor(hud.themeAccent);
      const accent = Phaser.Display.Color.HexStringToColor(hud.themeAccent).color;
      this.topAccent?.setFillStyle(accent, 0.7);
      this.themeBarFill?.setFillStyle(accent, 1);
    }
    const bandStart = hud.themeBandStart || 1;
    const bandEnd = hud.themeBandEnd || 100;
    const themeProg = Math.max(0, Math.min(1, (d.stage - bandStart) / (bandEnd - bandStart + 1)));
    const barW = this.scale.width - 48;
    if (this.themeBarFill) this.themeBarFill.width = Math.max(4, barW * themeProg);

    if (hud.isBoss) {
      this.stageText.setText(`BOSS · Stage ${d.stage} · ${hud.bossTimeLeft || 0}s`);
      this.stageText.setColor('#ffd76a');
    } else {
      this.stageText.setText(`Stage ${d.stage} · ${progress} · Theme ${bandStart}–${bandEnd}`);
      this.stageText.setColor('#f4eefc');
    }
    const show = !!d.pendingBossStage && this.tab === 'battle';
    this.challengeBtn.setVisible(show);
    this.challengeLabel.setVisible(show);
    if (show) this.challengeLabel.setText(`Challenge Boss (St. ${d.pendingBossStage})`);
  }

  flashToast(msg) {
    this.toast.setText(msg).setAlpha(1);
    this.tweens.killTweensOf(this.toast);
    this.tweens.add({
      targets: this.toast, alpha: 0, y: this.toast.y - 8, duration: 900, delay: 280,
      onComplete: () => { this.toast.y += 8; this.registry.set('toast', null); },
    });
  }
}
