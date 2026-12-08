# Adding a Thoock guide

Add a Markdown file under `content/<collection>/`. Use a lowercase, hyphenated filename. The collection folder and filename become the article URL.

Begin with a single `#` title, a blank line, and a plain-text summary paragraph. After another blank line, write the article with Markdown headings, steps, links, and images. The hub search indexes the title, summary, and body. Collections are defined in `catalog.ts`.

Keep screenshots under `public/screenshots/` and link to them with a site-relative path and descriptive alt text. Use actual app captures and remove credentials, license keys, or account identifiers before adding images. To embed a video, place a Markdown link to its `/videos/*.mp4` path on its own line with blank lines before and after. The link text labels the player. Use a `#t=start,end` fragment to play a chapter of a longer video.

Run `npm run build` to verify the static page, then open it through the Guides hub.

Use `##` and `###` headings for sections. They appear in the article’s “On this page” list and create shareable section links. Links to other guide articles take priority in “Related guides”, followed by other articles in the same collection.
