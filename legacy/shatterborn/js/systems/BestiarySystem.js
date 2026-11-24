import { MONSTERS } from '../data/monsters.js';

export class BestiarySystem {
  constructor(state) {
    this.state = state;
    this.ensure();
  }

  ensure() {
    if (!this.state.data.bestiary) this.state.data.bestiary = {};
  }

  record(monster) {
    if (!monster) return;
    this.ensure();
    const id = monster.id || monster.name;
    const row = this.state.data.bestiary[id] || {
      name: monster.name,
      faction: monster.faction,
      kills: 0,
      discovered: false,
    };
    row.discovered = true;
    row.kills += 1;
    row.name = monster.name;
    row.faction = monster.faction;
    this.state.data.bestiary[id] = row;

    // milestone bonuses every 100 kills of a type
    if (row.kills === 100) {
      this.state.data.tapDamage += 1;
      this.state.notify('bestiary');
    }
  }

  list() {
    this.ensure();
    return MONSTERS.map((m) => {
      const row = this.state.data.bestiary[m.id];
      return {
        ...m,
        discovered: !!row?.discovered,
        kills: row?.kills || 0,
      };
    });
  }
}
