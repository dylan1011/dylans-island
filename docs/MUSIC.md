# Music and sound

## What is in the game now

All audio is made live in the browser with the Web Audio API. Nothing is downloaded, so there are no license issues and no extra page weight.

- **Music (4 tracks):** Island Breeze (sunny plucks), Lo-fi Night (soft chords), Pixel Quest (chiptune), Calm Piano.
- **Ambience:** wind (stronger in storms), rain, thunder in storms, a soft hush in snow, birds only when it is clear and sunny. Inside the room it all sounds muffled.
- **Controls:** the 🎵 button. Sound effects + ambience and music turn on/off separately, each with its own volume. Choices are saved in the browser.

## Good free music if you want real recordings later

Check each license before use. CC0 or "free for commercial use, no attribution" is the easiest.

| Source | License type | Search for |
|---|---|---|
| Pixabay Music (pixabay.com/music) | Pixabay license, free to use | "lofi chill", "ukulele happy", "cozy game", "8 bit adventure" |
| OpenGameArt (opengameart.org) | Many CC0 tracks | "cozy", "village", "overworld", "chiptune loop" |
| Kevin MacLeod (incompetech.com) | CC BY 4.0, needs credit | "Carefree", "Wallpaper", "Sneaky Snitch", "Monkeys Spinning Monkeys" |
| FreePD (freepd.com) | Public domain | "Upbeat", "Calm", "World" |
| Kenney (kenney.nl/assets) | CC0 | "Music Jingles", "Interface Sounds" (for UI clicks) |

Styles that fit the island:
- Daytime: light ukulele or marimba, 90 to 110 BPM.
- Night: lo-fi hip hop or soft piano, 65 to 80 BPM.
- Room: quiet lo-fi with vinyl crackle.
- Storm: low ambient pad, no drums.

Tips: keep each file a seamless loop of 1 to 2 minutes, export as `.mp3` at 128 kbps (about 1 to 2 MB), and keep music quieter than the sound effects. Adding files needs a small change to `src/js/app.js` (play an `<audio>` element per track instead of the built-in tracks).
