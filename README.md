# A Christmas gift for Adwita

## Run it
Double-click `index.html`. For the most reliable music and preview, run a local server in this folder:
`python -m http.server 8000`, then open http://localhost:8000

## Music and effects
Copy your song to `assets/audio/snowman.mp3`. It starts with the first gift click at `music.loopStart` (6 s) and loops from there. `songLines` sets the captions and their times. A GitHub Pages site is public, so only upload audio you are allowed to share. Her reply is shared or copied by her; nothing is saved.

## Design and motion
Fonts: Gloock, Outfit, Space Mono. Colours and easing are at the top of `style.css`; the opening sequence is `unwrap` in `script.js`. New key `craftLine` sets the closing line.

## Edit
If you saved a draft in the old editor, press *Discard draft* to get the new default text.
**Easy way:** open `editor.html`, change anything, press *Save and preview*. When happy, press *Download content.js* and replace the old file. *Export JSON* is a backup you can import later.

**By hand:** edit `content.js`. Keep the quotes and commas. `\n` starts a new line. `{name}`, `{sender}` and `{gaming}` insert the names.

- **Memories:** add or delete `{ title, description, date, image, emoji }` blocks. Put photos in `assets/images/` and set `image: "assets/images/photo1.jpg"`.
- **Phrases:** `bengaliPhrases`, each with `phrase` and `meaning`.
- **Music:** `enabled`, `title`, `artist`, `position` (`bottom-right` or `bottom-left`), `expanded`.

## Publish free with GitHub Pages
1. Create a GitHub account and a new **public** repository.
2. *Add file → Upload files*: drag in the **contents** of this folder, so `index.html` is at the top level. Commit.
3. *Settings → Pages → Deploy from a branch →* `main`, `/ (root)` → Save.
4. After a few minutes the link appears on that page.

**Privacy:** the site and repository are public, so anyone with the link can read the letter and see photos. Skip anything private. `noindex` only asks search engines not to list it. You can leave `editor.html` and `editor.js` out of the upload.
