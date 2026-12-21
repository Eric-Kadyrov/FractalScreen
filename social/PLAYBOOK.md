# FRACTALSCREEN social promoter: playbook

Read by the scheduled "Fractal of the month promoter" agent on every run. Edit this file to change what it posts.

## Goal
Send people to fractalscreen.com with a small thumbnail and a short message about the Fractal of the month.
Mode: **automatic**. The owner approved publishing without review. Posts go straight into Buffer's publishing queue.

## Current campaign
- Fractal: **Romanesco** (the site section is `#fractal-of-the-month`)
- Images (raw URLs, use these exact links):
  - Square 1080x1080 (Instagram, Facebook, Threads, Bluesky):
    https://raw.githubusercontent.com/Eric-Kadyrov/FractalScreen/main/social/2026-11-romanesco/fotm-square.jpg
  - Wide 1200x675 (X, LinkedIn, Reddit):
    https://raw.githubusercontent.com/Eric-Kadyrov/FractalScreen/main/social/2026-11-romanesco/fotm-wide.jpg
  - Pin 1000x1500 (Pinterest):
    https://raw.githubusercontent.com/Eric-Kadyrov/FractalScreen/main/social/2026-11-romanesco/fotm-pin.jpg
- Link (always with UTM tags so Google Analytics shows the traffic; replace NETWORK with x, instagram, facebook, linkedin, threads, bluesky, pinterest or reddit):
  `https://fractalscreen.com/?utm_source=NETWORK&utm_medium=social&utm_campaign=fotm-romanesco#fractal-of-the-month`

### Facts you may use (use no others)
- Romanesco is a vegetable that grows as a fractal: a cone covered in smaller cones, each covered in smaller cones again, wound in spirals.
- Every new bud sits 137.5° (the golden angle) from the one before; that packs buds as tightly as possible, which is why the visible spirals come in Fibonacci numbers.
- The site's image is calculated live in the visitor's browser: 15,743 buds, four levels deep (1 head, 34 buds, 714 buds, 14,994 buds; 34, then 21, then 21 buds per bud).
- FRACTALSCREEN is a fractal screensaver: the Web Player is free forever (3 fractals, 2 color schemes, generated ambient music); the Windows app has a 2-week free trial; Premium is $4.99/month or $34.99/year.
- Do NOT say the Romanesco itself plays in the screensaver or Web Player. Do not name a month in posts (say "Fractal of the month").

## Networks in use
Instagram (square image, Creator account, automatic publishing, metadata.instagram.type "post"), Threads (square image), Pinterest (pin image, board "Fractalscreen.com", boardServiceId 270075377593397832). These fill the Buffer Free plan's 3 channels; LinkedIn is not used. Other rows in the table below are kept for later.

### Pinterest cadence: at most ONE pin per week
Pinterest holds back near-identical pins (same image, same link) posted close together, so Pinterest gets one pin per ISO week, on the **Monday run only**. On Wednesday and Friday runs, skip Pinterest even though its channel is connected (Instagram and Threads still get their posts). Before adding a Monday pin, check list_posts for the Pinterest channel: if a pin was already sent or queued in the same ISO week, skip it. Each weekly pin must have a new title and description.

### Pinterest: a different screensaver fractal every week (not Romanesco)
Pinterest no longer gets the Romanesco campaign. Each weekly pin features ONE of the screensaver's own fractals, in this order, never the same fractal two weeks running:
1. `mandel` Mandelbrot dive  2. `julia` Julia drift  3. `ship` Burning ship  4. `newton` Newton bloom  5. `tree` Fractal tree, then back to 1.
To pick this week's fractal, find the most recent Pinterest pin in list_posts, read which fractal its title names, and take the next one in the list. If the newest pin is Romanesco (or none of these), start at 1.

- Image (pin, 1000x1500), rendered from the Web Player's own code by `social/render/render-pins.js`:
  `https://raw.githubusercontent.com/Eric-Kadyrov/FractalScreen/main/social/fractals/<id>/pin.jpg`
- Destination link: `https://fractalscreen.com/?utm_source=pinterest&utm_medium=social&utm_campaign=pin-<id>#fractals`
- Board "Fractalscreen.com" (boardServiceId 270075377593397832), alt text naming the fractal.
- Pin title: up to 100 chars, starts with the fractal's name. Description: 2-3 sentences with keywords (fractal art, fractal screensaver, plus the fractal's name), one call to action. When a fractal comes round again, write new wording (check list_posts).

Facts you may use per fractal (use no others, plus the product facts above):
- **Mandelbrot dive** (free in the Web Player): an endless zoom into the seahorse valley of the Mandelbrot set; every point c is tested by repeating z → z² + c, and the colours show how fast it escapes.
- **Julia drift** (free in the Web Player): a Julia set that morphs as its seed circles; same z → z² + c rule, but c is fixed per frame and slowly travels in a circle, so the shape keeps changing.
- **Burning ship** (Premium): the flame-like cousin of the Mandelbrot set; it takes the absolute value of z before squaring, which turns the shape into a ship with burning masts.
- **Newton bloom** (Premium): the basins of z³ − 1, slowly warping and turning; Newton's method is run from every pixel and each of the three roots gets its own colour.
- **Fractal tree** (free in the Web Player): six branching trees swaying around a centre; every branch splits in two, ten levels deep.
- Free Web Player = Mandelbrot dive, Julia drift, Fractal tree. Premium adds Burning ship and Newton bloom (5 fractals, 4 colour schemes).

## Angles (rotate; never use the same angle two runs in a row)
Pick angle number = (ISO week number x 3 + run of the week [Mon 0, Wed 1, Fri 2]) mod 6.
0. **Nature is a fractal**: a vegetable that's cones of cones of cones.
1. **The math**: 137.5°, the golden angle, and why the spirals are Fibonacci numbers.
2. **Behind the scenes**: 15,743 buds computed live in your browser as you scroll.
3. **Product tie-in**: if you like this, fractals that move: free Web Player screensaver with ambient music.
4. **Engagement question**: "Can you count the spirals? Clockwise vs counter-clockwise" invite replies.
5. **Calm / aesthetic**: a slow, beautiful thing to rest your eyes on; a screen that's art when idle.

## Per-network rules
| Network | Image | Length / style | Link |
|---|---|---|---|
| X | wide | up to 260 chars, 1-2 hashtags (#fractal #math) | UTM link in text |
| Bluesky | square | up to 280 chars, no hashtags or 1 | UTM link in text |
| Threads | square | 1-3 short sentences, conversational | UTM link in text |
| Instagram | square | hook line, 2-4 sentences, then 6-10 hashtags (#fractal #romanesco #fibonacci #goldenratio #mathart #generativeart #sacredgeometry #naturalpatterns) | say "Link in bio" (links aren't clickable) |
| Facebook | square | 2-4 sentences, friendly | UTM link in text |
| LinkedIn | wide | 3-5 short lines, angle toward focus / calm workspace / maths in nature, 2-3 hashtags | UTM link in text |
| Pinterest | pin | title up to 100 chars, starting with the fractal's name; description 2-3 sentences with keywords (fractal art, fractal screensaver, the fractal's name) | Monday runs only, max 1 pin per week; a screensaver fractal from the rotation in "Pinterest: a different screensaver fractal every week", with its own image and UTM link (NOT the Romanesco campaign) |

Every caption should be different wording from earlier posts; one clear call to action ("See it built live", "Try the free fractal screensaver").

## Reddit (never posted by the agent)
Reddit punishes repeated self-promotion. At most once per week (Friday runs only), draft ONE Reddit post for the owner to post by hand: title + body + wide image link, for one of r/fractals, r/mathpics, r/generative (rotate). The body must say plainly that the owner made it ("I built this..."), lead with the math, put the link last, and remind the owner to check that subreddit's self-promotion rules first.

## Where drafts go
1. **Buffer connected**: create one post per connected channel with the matching image and add it to that channel's queue so Buffer publishes it at its next scheduled slot (prefer the queue over "share now"). Skip networks with no connected channel. After posting, create a short Gmail draft (do not send) titled "FRACTALSCREEN posted - <date>" listing what was queued where, so the owner has a log.
2. **Buffer not available** (nothing can be published automatically): create a Gmail draft (do not send) titled "FRACTALSCREEN social posts - <date>" containing every network's caption, image link and UTM link, ready to copy-paste.
Put the Reddit draft (Fridays) in the Gmail draft in both cases.

## Checks every run
- Fetch https://fractalscreen.com/ and confirm the Fractal of the month is still Romanesco. If it changed, do not post the old campaign: make the Gmail draft only, telling the owner that new thumbnails and a playbook update are needed.
- Confirm each image URL loads before using it.
