const eq = await import(process.argv[2] + '/src/content/equipment.ts');
const vc = await import(process.argv[2] + '/src/content/vaultCatalog.ts');
const out = { bases: eq.ITEM_BASES.map(b=>({id:b.id,name:b.name,slot:b.slot,set:b.setId,lore:b.lore,reward:!!b.reward,vault:!!b.lootbox})),
 sets: eq.SETS.map(s=>({id:s.id,name:s.name,lore:s.lore,look:s.look,vaultRarity:s.vaultRarity,slots:s.slots})),
 vault: vc.VAULT_SET_SPECS.map(s=>({id:s.id,name:s.name,look:s.look,rarity:s.vaultRarity,palette:s.palette,pieces:Object.fromEntries(Object.entries(s.pieces).map(([k,p])=>[k,{id:p.id,name:p.name,motif:p.motif,lore:p.lore}]))})) };
console.log(JSON.stringify(out,null,1));
