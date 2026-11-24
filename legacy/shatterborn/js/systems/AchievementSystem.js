import { ACHIEVEMENTS, DAILY_OFFERINGS } from '../data/achievements.js';

export class AchievementSystem {
  constructor(state) {
    this.state = state;
    this.ensure();
  }

  ensure() {
    const d = this.state.data;
    if (!d.achievements) d.achievements = {};
    if (!d.daily) d.daily = { streak: 0, lastDay: null, claimedDay: 0 };
  }

  checkAll() {
    this.ensure();
    const unlocked = [];
    for (const a of ACHIEVEMENTS) {
      if (this.state.data.achievements[a.id]) continue;
      try {
        if (a.check(this.state.data)) {
          this.state.data.achievements[a.id] = { at: Date.now() };
          if (a.reward?.aether) this.state.data.aetherGems = (this.state.data.aetherGems || 0) + a.reward.aether;
          unlocked.push(a);
        }
      } catch { /* ignore bad checks */ }
    }
    if (unlocked.length) this.state.notify('achievement');
    return unlocked;
  }

  todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  claimDaily() {
    this.ensure();
    const key = this.todayKey();
    if (this.state.data.daily.lastDay === key) return { ok: false, reason: 'claimed' };

    let streak = this.state.data.daily.streak || 0;
    const prev = this.state.data.daily.lastDay;
    if (prev) {
      const prevDate = new Date(prev);
      const diff = (Date.now() - prevDate.getTime()) / 86400000;
      streak = diff < 2 ? streak + 1 : 1;
    } else streak = 1;

    const day = ((streak - 1) % 7) + 1;
    const offer = DAILY_OFFERINGS.find((o) => o.day === day) || DAILY_OFFERINGS[0];
    this.state.addGold(offer.gold);
    this.state.data.aetherGems = (this.state.data.aetherGems || 0) + (offer.aether || 0);
    this.state.data.daily = { streak, lastDay: key, claimedDay: day };
    this.state.notify('daily');
    return { ok: true, offer, streak };
  }
}
