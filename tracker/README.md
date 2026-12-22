# Platinum Guider

A trophy tracker for any PlayStation game: what you have, what is left, and how to get it. No build step and no server. Open `tracker/index.html` in a browser.

## Add a game in the app

Choose **Add a game**, then fill in the form or write the list:

```
silver | Treasure Hunter | Find every relic
> Buy the map from the merchant in Act 2.
! You cannot go back after the final mission.
- 10x Relic
- Talk to the curator
```

| Line | Meaning |
|---|---|
| `grade \| name \| description` | A trophy. The grade is `bronze`, `silver`, `gold` or `platinum`. |
| `>` | How to get it |
| `!` | What makes it missable |
| `- 10x Thing` | A count to reach |
| `- Thing` | Something to tick |

A trophy with things to track is earned when they are all done. The platinum is earned when every other trophy is. Any trophy can also be marked by hand.

Games added this way are saved in your browser with your progress. Use **Backup** on the home page to keep or move them.

## Add a game to the site

To give everyone a game, create `games/my-game.js` and add a `<script>` line for it in `index.html`:

```js
Tracker.addGame({
  name: 'My Game',
  platform: 'PS5',
  color: '#234a52',
  trophies: `
silver | Treasure Hunter | Find every relic
- 10x Relic
`,
});
```

A game can also have shared `lists` (such as every weapon) and a `walkthrough`. See `games/dark-souls-3.js`.

Progress is stored by id, and ids in a text list come from the names. Renaming a trophy or an item resets it.

## Dark Souls III

Its lists and walkthrough come from the cheat sheet in the root of this repository. After you edit that page, run:

```
node tools/import-cheat-sheet.js
```

Progress exported from the cheat sheet can be restored on the tracker's home page.

## Tests

```
node --test tracker/test.js
```
