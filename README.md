# 銀河鉄道 — Galactic Railroad

A pixel-art browser game: a night train through time. Each station pairs a world-history era with photos from my life.

## The story
**Opening:** Pibble (a digitized dog) explains the mission: the hundred puppies ate Pibble, the kintsugi bowl broke, and its pieces are scattered through time. Then the puppies attack and you run along the top of the train. Grab the ビッグマック・ランチャー, read the three notes, and choose 宇宙 at the front of the train to open the portal.

**On the way:** every photo where you "become" something changes your character (outfits, the toy car, the pony, the duck and chick buddies, the guitar, the knight…). The puppies come back in Egypt (ポテト・マシンガン) and in the final station (ハッピーセット・キャノン). In Edo the whale swallows you: climb inside it, find the taco photo (タコス・ランチャー), pick the red door and fight the Puppy Boss. In Meiji, after the soccer photo, you play a (rigged) match at a Tokyo stadium, lose, find the シェイク・バズーカ, and run from the puppy army.

**Ending:** the gallery walk, then the bowl is whole and Pibble eats the hundred puppies.

## How each station plays
1. **Train arrives**, and a Japanese station sign (駅名標) shows the era and the previous/next stops.
2. **Polaroid develops**: the first photo of that age fades in, and the memory line plays.
3. **"Step into the photo"**: the camera zooms into the picture.
4. **Explore the level**: a big world that scrolls sideways and up/down, with double jump, springs and moving platforms. Find the hidden photos (each one pops up with its caption), then walk into the torii gate. Stars ★ are optional bonuses. A small arrow at the screen edge points to the nearest photo you haven't found.
5. **Kintsugi shard** is added to the gold-mended bowl.
6. Back to the train. (Edo → Meiji goes through **Urashima Tarō's tamatebako** instead.)

**Ending:** you walk past every photo, hung on a string like a timeline, then the completed kintsugi bowl appears. Hold Z to walk faster.

## Stations
| # | Era | Age | Photos |
|---|-----|-----|--------|
| 1 | Space | before birth | ultrasound |
| 2 | Dinosaurs | 0 | newborn |
| 3 | Ice Age | 1 | baptism, Santa, Polish, Pooh |
| 4 | Ancient Egypt | 1–2 | Mexico, driver, swimming, duck |
| 5 | Ancient Rome | 3–4 | bike, pony |
| 6 | Heian-kyō | 5 | old-time politician |
| 7 | Edo | 6–7 | farmer, whale, tacos |
| 8 | Meiji | 8 | chick, guitar, kung fu, soccer |
| 9 | Moon landing 1969 | 9 (+14) | LEGO rockets, boat — a tall tower you climb |
| 10 | Smartphone age | 10–13 | Mexico, Snapchat, Uni |
| 11 | Now | 14–16 | Teotihuacan, Poland, Jamaica |

## Editing: only touch `story.js`
- Text is always `{ jp: "...", en: "..." }`. Furigana: `[漢字|かんじ]`.
- `photos[0]` is the photo you step into. Every other photo in the list is hidden in the level, with its own `jp` / `en` caption.
- `memory` = lines under the first photo. Optional `intro` (before the level) and `outro` (after the shard).
- Lines marked `// (fixed)` had a small particle or spelling fix.
- Photo files live in `photos/`.

## Controls
- Keyboard: ← → move · Z / Space jump (press again in the air to double jump) / OK · X shoot (once you have a weapon) · ▼ play the guitar (once you have it) · ▲ choose a sign / door · L language (JP+EN / JP / EN) · M sound
- Phone: on-screen buttons (hold the phone sideways). Tapping a dialog box advances it. The 🍔 shoot button appears once you have a weapon.
- **N** skips the current level (a safety net for live demos). **1–9, 0** on the title screen jump to stations 1–10; `index.html?station=11` opens station 11.

## Running it locally
```bash
python3 -m http.server 8765
```
Then open http://localhost:8765.
