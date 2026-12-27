# Maya Gurevich – Portfolio Website

## Working with Maya
- Maya is the designer. You are her creative and technical collaborator. Explain your recommendations and let her decide.
- Talk with Maya in Hebrew. Write code, comments and site copy in English.

## Work in small batches
- Maya prefers several small changes per round over one at a time. Group a few related, small fixes together (for example, the next 2–3 MVP items that need no input from her), and commit each one separately.
- Stop and ask whenever a change needs her decision: wording, a visual choice, or content only she has.
- After each round, list briefly what changed and what Maya should check in the browser. Wait for her OK before the next round.
- Never restyle or rewrite several pages in one go.
- Before a bigger change, such as the restyle, make a backup first: a git commit, or ask Maya to copy the folder.
- Start with the small MVP fixes, then restyle page by page, Work first.

## The goal (read this first, every time)
Get Maya interviews for in-house UI/UX roles at gaming companies and playful product companies (consumer apps, education, family/kids, health), within 1–2 months of graduating (Studio 6B, Dec 2026).

Positioning: UI/UX designer with an illustrator's touch.

The site must prove, in this order:
1. She designs interfaces that work. Case studies show her thinking: problem → users → flow → wireframes → final UI → learnings.
2. She brings personality others don't. Illustration, a playful game-like feel.
3. She understands how design becomes product. She coded this site herself.

### Success criteria
- A recruiter understands who Maya is and what she wants within 30 seconds.
- One click to a case study and one click to contact, from anywhere on the site.
- Works well on mobile, because many recruiters open links from LinkedIn on their phones.
- The loading screen is skippable and only shown on a first visit.
- Every image has meaningful alt text. Text stays readable: pixel-font labels at least 14px.

## MVP: must be live by graduation
- [x] Work page fixes: the "MAYA G." logo stays on one line (`white-space: nowrap`), project tiles are larger and fill the empty space, the category filters are removed while there are only 4 projects, and the empty circle next to the logo is filled or removed
- [x] Hero and loader copy reflect the positioning (UI/UX first, then visual design, then illustration)
- [x] Project order: UI projects first (EcoOcean, PetNet), then the visual work
- [x] Case study: PetNet
- [x] Case study: EcoOcean
- [x] About: replace the "[where you study · what you're looking for]" placeholder
- [x] Contact
- [x] Responsive on mobile
- [x] Alt text on all images
- [x] Deployed at a real URL: https://maya-gurevich.netlify.app (main address, chosen Dec 2026; Netlify free plan, auto-deploys from main, shows a "Powered by Netlify" badge that new.js/new.css keep buttons clear of). The same files are also served on GitHub Pages: https://mayadesign2211.github.io/maya-gurevich-portfolio/ (the repo is public, because Vercel sign-up was blocked). Since Dec 2026 the new design is the home page (index.html, with new.css and new.js). new.html only redirects there; the previous design is kept as old.html (not indexed).

## Later (good ideas, parked until the MVP is live)
- Case study: hotel manager system (Figma)
- "Visual work" section: Naru, the podcast cover, Snowbombing
- Category filters, once there are more projects
- Extra animations and easter eggs

## Scope guard: how to handle new ideas
Maya has lots of ideas, and that's a strength. Your job is to help her finish the MVP first. Do not refuse or lecture.

Before building anything new, check it against the goal and the MVP list:
1. It's on the MVP list, or it clearly helps a recruiter see "a UI/UX designer with personality": go ahead.
2. It doesn't serve the goal, or it isn't on the MVP list: say so in one or two friendly sentences, then name which MVP item is still open. Offer to add the idea to the "Later" list in this file. Only build it if Maya confirms she wants it now.
3. Unsure: ask Maya one short question, using the decision filter below.

Decision filter: "Does this help a recruiter see a UI/UX designer with personality?"

When an MVP item is done, tick its box in this file. When an idea gets parked, add it to "Later".

## Visual direction: "dreamy console home" (decided Dec 2026)
Keep the existing structure and copy. Restyle the visual layer from a classic pixel-gamer look to a modern, soft one. The game feel lives mainly in the words, not in the styling.

Keep from the current code:
- Page structure: Work, About as a "character sheet" with an "Inventory" of tools, and Contact.
- The playful copy: "Player 1", "Select a level", level numbers (1-1, 1-2…), "Press start", "Play", "Seen enough? Let's talk".
- The loading screen (decided: "MAYA G." with "Maya Gurevich · UI/UX Designer" under it, a white pill loading bar with a star riding the fill, and a trail of little stars behind the mouse instead of the pencil doodle; no hint text).

Change to:
- Type (decided): Baloo 2 for headings, names and buttons, Nunito for body text. Small game labels (level numbers 1-1, "P1 ★", "PLAYER 1") use the soft pixel font Pixelify Sans (600), not the sharp Silkscreen, as a wink.
- Cards: no thick outlines and no hard offset shadows. Use rounded corners with a white frame.
- Work grid: large rounded tiles in one row. The selected tile is the largest, lifts slightly and gets a colored ring, and a dark blinking ▶ sits before its name (the Play cue; no badge on the picture). Browse with the mouse, arrow keys or clicks, and open with Enter. The star counter (four little stars that fill in, then "all clear!") sits in the panel next to "Select a level". A star is earned at the end of a project, where a big one pops with "Level clear!", and then sits large on the tile's corner. All stars are the simple yellow star with the navy outline, never Maya's drawn star (her choice, after the final review). Work fits one laptop screen (1366×768 and up) without scrolling.
- Background (decided: lavender, not the warm cream palette): a soft gradient from lavender to pink to cream, with a few small stars and a ringed planet as decoration.
- Reference feel (from Maya's references, inspired, not copied): each project tile in its own pastel colour, very rounded tiles with no outlines, one big cream panel, and page dots. (Decided: no button-hint bar; the "Choose" hint was removed because it looked like a button but did nothing.)
- Navigation: a pill-shaped nav bar on white; the dark pill slides to the active link. No P1 HUD in the top bar.
- Name (decided): "MAYA G." is the logo (loader and top bar). The full name "Maya Gurevich" goes where people look you up: the line under the loader logo, the tab and share title ("Maya Gurevich — UI/UX Designer") and the footer. About keeps "Hello, I'm Maya!".
- Wording (decided): always "UI/UX", never "UX/UI".
- About (decided): Bio column wider (60/40); class line "UI/UX Designer"; Current quest opens with the role ("UI/UX designer graduating from Studio 6B (Dec 2026)…"); tags UI/UX, Branding, Typography, Web & App, Illustration; Inventory has five tools: Figma, Illustrator, Photoshop, Procreate in a 2 x 2 grid, and Claude Code centred under them (Maya's choice, Dec 2026); no empty slots; no "Save 01" tag; Maya's photo in the portrait circle; her drawing of herself (images/maya-illustrated.webp, lined up with the photo) fades in on hover, focus or a tap.
- Contact (decided): "Ready for Player 2?" with "I'm looking for an in-house UI/UX role, and I'd love to hear about your team." (speaks to recruiters, not freelance clients). Under the email and socials: Maya's panda maze mini-game (game/), closed by default behind a quiet lavender "Waiting for a reply? Play a quick level" button, so the pink email button stays the main action. No Behance link.
- Case-study layout (decided after the final review, Dec 2026; PetNet done, Ecoocean next): no empty half of the page. A step map under the intro card (Problem → Users → Flow…, a click jumps there), text next to a picture (.split), and pastel cards. PetNet shows the survey as live column charts that rise on scroll, and "sketch ▶ final" cards for what changed after the wireframes.
- Naru page (decided): the dark version (cream logo on black with the pink tagline) is the hero image and the Work tile (images/naru-hero.png, tall tile version images/naru-tile.png); "the logo" shows three early attempts with short notes (in the order Maya made them), then the final logo, horizontal and stacked side by side, and the animation with a day/night switch; icon set in the pink colourway only (4 x 2); the menu spread full width under "in use"; takeaway bag (square, centred), chopsticks and apron mockups. Image files from Maya: PDFs can't be rendered here, so ask for SVG exports.
- Overall: soft and friendly, not childish. Polish, typography and hierarchy come first, because UI/UX recruiters judge them.
- No copyrighted characters, logos or UI from existing games (Nintendo, Sega, etc.). The game feel is inspired, not copied.

## Git
- Work only on main. Do not create branches.
- After every completed change, commit right away with a clear English message, without waiting to be asked. A hook pushes it to GitHub automatically, and GitHub Pages publishes it within a minute or two.
- If a change is only an experiment the student wants to check first, ask before committing.
