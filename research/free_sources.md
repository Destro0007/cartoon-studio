# Free reusable sources for anime/cartoon fighter building (no API key)
Verification key: V = page opened this session; S = seen only in search results; K = from background knowledge, NOT opened (check licence before use).
Many sites (OpenGameArt, Kenney audio, itch.io some pages) block automated fetching, so those are S/K.
No source here was checked for "no login" by actually downloading (shell has no internet); login status is as stated on the page.

## Sprite sheets / fighter art
1. Kenney asset packs - https://kenney.nl/assets - CC0 (V, page states "CC Zero", attribution optional). 2D sprite packs (Base, Platformer, UI, etc.); character fighter packs are limited. Download: page does not mention login (historically none, K).
2. OpenGameArt (search "fighter", "punch", "kick", "LPC") - https://opengameart.org/ - per-asset licence: filter to CC0 / CC-BY. S (fetch blocked by robots). Many fighter/character sheets. Browsing and download need no login (K).
3. itch.io free character animations (CC0 filter) - https://itch.io/game-assets/free/tag-fighting - licences vary per pack; read each page. K. Most free downloads need no login.

## Character turnarounds / model sheets
4. Wikimedia Commons (search "turnaround", "model sheet") - https://commons.wikimedia.org/ - PD/CC0/CC-BY per file. K (category URL I tried did not exist; use search). No login.
5. Quaternius rigged base characters - https://quaternius.com/ - licence not stated on the page I opened (V), historically CC0 (K; confirm on pack page). Rigged 3D base characters usable to render turnarounds. No login mentioned (V).
6. Meshy pose reference page - https://www.meshy.ai/pose-reference - S only; licence unknown, do not assume reusable.

## Pose / action reference
7. Meshy animation library, fighting - https://www.meshy.ai/animation-library/fighting - S; licence/login unknown, treat as unverified.
8. Quaternius Universal Animation Library 1 and 2 - https://quaternius.com/ - (V listed) humanoid rig, locomotion and combat animations. Licence: confirm CC0 on pack page (K).

## Mocap data
9. CMU Graphics Lab Motion Capture Database - https://mocap.cs.cmu.edu/ - V. Free incl. commercial products; data cannot be resold directly even converted; cite/acknowledge CMU. Formats ASF/AMC (+ Vicon). Page asks not to crawl; login not mentioned. NOT CC0/CC-BY: custom permissive terms.
10. cgspeed CMU BVH conversion - https://www.cgspeed.com/ - V. 2500+ BVH files from CMU; same CMU terms; page does not state login.
11. CMU mocap Blender pack (Quaternius-hosted/others) - V (a page I opened): 2000+ animations, Blender meta-rig, free to use/modify/redistribute but not to sell the animations; credit mocap.cs.cmu.edu. Scripts GPL-3.0. Login not stated.
12. Rokoko 13 free fight animations - https://www.rokoko.com/resources/rokoko-mocap-13-free-fight-animations - V. FBX, Mixamo skeleton, 30 FPS; usable commercially per page but NO named licence; REQUIRES a sign-up form (name/email), then Google Drive link. Fails the "no login" test.
13. Rancidmilk free 3D character animations - https://rancidmilk.itch.io/free-character-animations - S only (fetch failed in batch); licence unknown.
14. Mixamo - https://www.mixamo.com/ - K: free animations but REQUIRES Adobe ID; fails "no login". Page did not load for me.

## Anime-style backgrounds
15. Miitosz free anime visual novel backgrounds (25 mix) - https://miitosz.itch.io/free-anime-visual-novel-backgrounds-mix - V. Custom licence: credit required, use in games OK, NO resale, NO AI training/AI editing. Not CC0/CC-BY. Download without login: yes per page ("Download Now", name your price, may be 0).
16. Free Japanese Backgrounds (the-outlander) - https://the-outlander.itch.io/free-japanese-backgrounds - S; page fetch failed; check licence.
17. OpenGameArt backgrounds - https://opengameart.org/content/backgrounds-cc0 , https://opengameart.org/content/japanese-style-simple-backgrounds , https://opengameart.org/content/visualnovelanimemanga-cc0 - S (from search; fetch blocked). Titles suggest CC0; confirm on page.
18. Pixabay images - https://pixabay.com/service/license-summary/ - V. Pixabay Content Licence (free, modify OK, attribution not required; no standalone resale, no trademarks). Not CC0 formally. Download login: not stated on page.

## Sound effects
19. Freesound - https://freesound.org/ - V. Licences CC0 / CC-BY / CC-BY-NC (filter out NC). Downloading REQUIRES a login (page says so). Fails "no login"; previews are free.
20. Kenney audio packs - https://kenney.nl/assets/category:Audio - fetch blocked; Kenney assets are CC0 (V on main page). Audio listing unverified (the main assets page I opened showed only sprite packs).
21. OpenGameArt SFX/audio (punch, hit, whoosh) - https://opengameart.org/art-search-advanced?field_art_type_tid=13 - K; per-asset licence; no login.

## Music
22. Incompetech (Kevin MacLeod) - https://incompetech.com/music/royalty-free/ - V (FAQ). CC-BY 4.0; credit "Kevin MacLeod (incompetech.com)" with licence link. Login not mentioned.
23. Free Music Archive - https://freemusicarchive.org/ - V. Open/Creative Commons licensed per track; login for download not stated; check each track's licence (some NC).
24. Musopen (public-domain classical) - https://musopen.org/ - K; page fetch failed. Some downloads need account.
25. OpenGameArt music - https://opengameart.org/art-search-advanced?field_art_type_tid=12 - K; per-asset CC0/CC-BY, no login.

## Takeaways
- Strictly CC0 + verified: only Kenney (sprites). Best verified no-login mocap: CMU/cgspeed (custom terms, not CC).
- Fails "no login": Freesound, Rokoko, Mixamo.
- Not usable for AI-training pipelines: Miitosz backgrounds.
- Several entries are unverified because OpenGameArt/Kenney audio block automated access; open them in a browser to confirm licence per asset.
