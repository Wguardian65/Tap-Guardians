# New Guardian art drop-off

Put each new Guardian's sprite sheet here, exactly as the image generator produced it (no cropping,
no edits, no background removal):

    art-src/guardians/incoming/<guardian-name>.png      e.g. voidbound.png

- One image per Guardian: the five poses in one row (idle, wind-up, strike, impact, recover),
  all facing right, on flat green (#00B140).
- Name the file after the Guardian in lowercase with dashes: `voidbound.png`, `ember-warlord.png`.
- If a Guardian came out as five separate images instead of one sheet, put them in a folder:
  `incoming/<guardian-name>/1-idle.png`, `2-windup.png`, `3-strike.png`, `4-impact.png`, `5-recover.png`.
- Optional: add `incoming/<guardian-name>.txt` with a one-line description or name ideas.

Commit to the `art/guardians` branch (not `main`) and push. Claude cuts out the backgrounds, splits
the poses, sizes them for the game and adds them to the Guardian list from there.
