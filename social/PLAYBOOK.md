# FRACTALSCREEN social promoter: playbook

Read by the scheduled FRACTALSCREEN social promoter agent on every run. Edit this file to change what it posts.

## Goal
Send people to fractalscreen.com with a thumbnail of one of the screensaver's own fractals and a short message.
Mode: **automatic**. The owner approved publishing without review. Posts go straight into Buffer's publishing queue.

## Current campaign: Screensaver fractals (rotating images)
Started 2026-12-21; it replaces the Romanesco "Fractal of the month" campaign, which has ended (do not post Romanesco any more; its files stay in `social/2026-11-romanesco/` for reference).
Every post features ONE of the screensaver's fractals, rotating in this order:
1. `mandel` Mandelbrot dive  2. `julia` Julia drift  3. `ship` Burning ship  4. `newton` Newton bloom  5. `tree` Fractal tree, then back to 1.

**Picking the fractal, per channel:** for each channel, find its most recent post in list_posts (sent or queued), read which fractal it names, and use the next one in the list. If that post is Romanesco or names none of these, start at 1. A channel never shows the same fractal twice in a row. When a fractal comes round again, write new wording (check that channel's earlier posts).

- Images (raw URLs; `<id>` is mandel, julia, ship, newton or tree), rendered from the Web Player's own code by `social/render/render-pins.js`:
  - Square 1080x1080 (Instagram, Threads, Facebook, Bluesky): `https://raw.githubusercontent.com/Eric-Kadyrov/FractalScreen/main/social/fractals/<id>/square.jpg`
  - Wide 1200x675 (X, LinkedIn, Reddit): `https://raw.githubusercontent.com/Eric-Kadyrov/FractalScreen/main/social/fractals/<id>/wide.jpg`
  - Pin 1000x1500 (Pinterest): `https://raw.githubusercontent.com/Eric-Kadyrov/FractalScreen/main/social/fractals/<id>/pin.jpg`
- Link (always with UTM tags so Google Analytics shows the traffic; NETWORK = x, instagram, facebook, linkedin, threads, bluesky, pinterest or reddit):
  `https://fractalscreen.com/?utm_source=NETWORK&utm_medium=social&utm_campaign=fractal-<id>#fractals`
- Alt text: name the fractal and describe its colours and shape.

### Facts you may use (use no others)
- **Mandelbrot dive** (free in the Web Player): an endless zoom into the seahorse valley of the Mandelbrot set; every point c is tested by repeating z → z² + c, and the colours show how fast it escapes.
- **Julia drift** (free in the Web Player): a Julia set that morphs as its seed circles; same z → z² + c rule, but c is fixed per frame and slowly travels in a circle, so the shape keeps changing.
- **Burning ship** (Premium): the flame-like cousin of the Mandelbrot set; it takes the absolute value of z before squaring, which turns the shape into a ship with burning masts.
- **Newton bloom** (Premium): the basins of z³ − 1, slowly warping and turning; Newton's method is run from every pixel and each of the three roots gets its own colour.
- **Fractal tree** (free in the Web Player): six branching trees swaying around a centre; every branch splits in two, ten levels deep.
- The fractals are drawn live, frame by frame, by the visitor's own browser (graphics card) in the Web Player; they move, they are not videos.
- Premium and Business can be bought online now (secure Stripe checkout on fractalscreen.com; the license key appears right after payment).
- FRACTALSCREEN is a fractal screensaver: the Web Player is free forever (3 fractals: Mandelbrot dive, Julia drift, Fractal tree; 2 colour schemes; generated ambient music); the Windows app has a 2-week free trial; Premium adds Burning ship and Newton bloom (5 fractals, 4 colour schemes) for $4.99/month or $34.99/year.

## Networks in use
Instagram (square image, Creator account, automatic publishing, metadata.instagram.type "post"), Threads (square image), Pinterest (pin image, board "Fractalscreen.com", boardServiceId 270075377593397832). These fill the Buffer Free plan's 3 channels; LinkedIn is not used. Other rows in the table below are kept for later.
Every run (Mon, Wed, Fri) adds one post to each of the three channels, Pinterest included. Pinterest is fine at this pace because every pin has a different image and title; never pin the same fractal twice in a row.

## Video days (Wednesdays): fractal Reels
On **Wednesday** runs, every channel gets a **10-second video** instead of a still image (same fractal rotation as images).
- Video (1080x1920, 10 s, with the screensaver's own music and FRACTALSCREEN branding), rendered from the Web Player's maths by `social/render/make-videos.py`:
  `https://raw.githubusercontent.com/Eric-Kadyrov/FractalScreen/main/social/fractals/<id>/reel.mp4`
- Upload it with upload_asset (url); it may come back "processing": check list_assets until it is "ready" before create_post. Attach it as `{ video: { id } }`.
- Instagram: `metadata.instagram.type "reel"`, `shouldShareToFeed: true`. Threads: a normal post with the video. Pinterest: a video pin (same title/description/link rules as image pins; if Buffer refuses a video pin, post the pin image instead and say so in the summary).
- Captions for video: lead with motion ("Watch it move", "10 seconds of ..."); everything else as the angle and network rules say.
- If a video URL does not load (HTTP 200) or upload fails, fall back to that fractal's still image for that channel.

## Business days (Fridays): screens in public spaces
On **Friday** runs, use the **Business angle** below for every channel instead of the numbered angle rotation (the fractal and image rotation stay the same). Use these facts only:
- The Business plan licenses FRACTALSCREEN for screens in public spaces: cafes, lobbies, offices, waiting rooms, shops, coworking spaces; music included.
- $6 per screen per month, or $60 per screen per year; buy online for 1 to 99 screens (choose the number at checkout); 100+ screens: contact sales. Invoices for your company.
- Runs as a Windows screensaver/app or in the browser (Web Player) on any screen with a browser; the fractals are drawn live, so they never loop like a video.
- Link: `https://fractalscreen.com/?utm_source=NETWORK&utm_medium=social&utm_campaign=business#pricing`
- Ideas (rotate, new wording each week): a calm screen for a waiting room; a cafe TV that is art, not ads; an office lobby that moves; "your idle screens could look like this"; ambient music for focus spaces.
- Instagram hashtags for Business posts: #cafedesign #interiordesign #officedesign #lobbydesign #digitalsignage #ambientmusic #fractalart #screensaver
- Pinterest: title like "Fractal art for cafe screens: <fractal name>", description with keywords (cafe screen art, office lobby display, ambient screensaver, fractal art).

## Angles (rotate; never use the same angle two runs in a row)
Mondays and Wednesdays: pick angle number = (ISO week number x 2 + run of the week [Mon 0, Wed 1]) mod 6. Fridays use the Business angle (see Business days).
0. **Meet the fractal**: what you're looking at, in plain words (a ship on fire, seahorses, a blooming flower, swaying trees).
1. **The math**: the one-line rule behind it (z → z² + c, absolute values, Newton's method) and why such a simple rule makes endless detail.
2. **Behind the scenes**: it is drawn live by your own browser, frame by frame; nothing is a video.
3. **Product tie-in**: free Web Player screensaver with ambient music (free fractals), or Premium (Burning ship, Newton bloom); Windows app 2-week free trial.
4. **Engagement question**: invite replies ("What do you see in it?", "Which colour would you put on your screen?").
5. **Calm / aesthetic**: a slow, beautiful thing to rest your eyes on; a screen that's art when idle.

## Per-network rules
| Network | Image | Length / style | Link |
|---|---|---|---|
| X | wide | up to 260 chars, 1-2 hashtags (#fractal #math) | UTM link in text |
| Bluesky | square | up to 280 chars, no hashtags or 1 | UTM link in text |
| Threads | square | 1-3 short sentences, conversational | UTM link in text |
| Instagram | square | hook line, 2-4 sentences, then 6-10 hashtags (#fractal #fractalart #mathart #generativeart #digitalart #screensaver plus the fractal, e.g. #mandelbrot #juliaset #burningship #newtonfractal #fractaltree) | say "Link in bio" (links aren't clickable) |
| Facebook | square | 2-4 sentences, friendly | UTM link in text |
| LinkedIn | wide | 3-5 short lines, angle toward focus / calm workspace / maths in nature, 2-3 hashtags | UTM link in text |
| Pinterest | pin | title up to 100 chars, starting with the fractal's name; description 2-3 sentences with keywords (fractal art, fractal screensaver, the fractal's name) | UTM link as the pin's destination link, board "Fractalscreen.com"; one pin every run |

Every caption should be different wording from earlier posts; one clear call to action ("Watch it move", "Try the free fractal screensaver").

## Reddit (never posted by the agent)
Reddit punishes repeated self-promotion. At most once per week (Friday runs only), draft ONE Reddit post for the owner to post by hand: title + body + wide image link, for one of r/fractals, r/mathpics, r/generative (rotate). The body must say plainly that the owner made it ("I built this..."), lead with the math, put the link last, and remind the owner to check that subreddit's self-promotion rules first.

## Where drafts go
1. **Buffer connected**: create one post per connected channel with the matching image and add it to that channel's queue so Buffer publishes it at its next scheduled slot (prefer the queue over "share now"). Skip networks with no connected channel. After posting, create a short Gmail draft (do not send) titled "FRACTALSCREEN posted - <date>" listing what was queued where, so the owner has a log.
2. **Buffer not available** (nothing can be published automatically): create a Gmail draft (do not send) titled "FRACTALSCREEN social posts - <date>" containing every network's caption, image link and UTM link, ready to copy-paste.
Put the Reddit draft (Fridays) in the Gmail draft in both cases.

## Checks every run
- Confirm each image URL you will use loads (HTTP 200, image/jpeg) before uploading it. If one does not, skip that post and say so in the summary.
- No check of the site's "Fractal of the month" is needed for this campaign.
