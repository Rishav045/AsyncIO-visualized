# AsyncIO, visualized

An interactive site for learning Python's `asyncio`, built on the examples from Corey Schafer's video
[Python Tutorial: AsyncIO - Complete Guide to Asynchronous Programming with Animations](https://www.youtube.com/watch?v=oAkLSJNr5zY)
and his repo [AsyncIO-Code-Examples](https://github.com/CoreyMSchafer/AsyncIO-Code-Examples).

It is a plain static site: HTML, CSS and JavaScript, with no build step and no server code.
That's why it can be hosted for free on GitHub Pages or Vercel.

## What's inside

| Page | What it does |
| --- | --- |
| `index.html` | Home page and learning path |
| `concepts.html` | Key ideas: coroutine to Task to result, event loop, IO-bound vs CPU-bound |
| `visualizer.html` | Step-by-step event-loop visualizer for Corey's 7 examples |
| `timeline.html` | Timeline lab: compare strategies and see the total time |
| `playground.html` | Run real Python asyncio in the browser (Pyodide) |
| `errors.html` | Errors lab: `gather` vs `TaskGroup` when a task fails |
| `choose.html` | Pick asyncio, threads or processes |
| `quiz.html` | 8 predict-the-output questions |
| `cheatsheet.html` | API cheat sheet and common pitfalls |
| `practices.html` | Best practices: task-order labs, production habits for asyncio and pools, anti-patterns |

```
asyncio-visualized/
├── index.html            ← home page (must stay at the top level)
├── concepts.html … practices.html
├── assets/
│   ├── css/style.css     ← shared styles for every page
│   ├── favicon.svg
│   └── js/
│       ├── common.js         ← shared helpers, loaded on every page
│       ├── visualizer.js     ← example programs + event-loop simulator
│       ├── playground.js     ← editor and presets
│       ├── pyodide-worker.js ← runs Python in a background thread
│       └── timeline.js, errors.js, choose.js, quiz.js, cheatsheet.js, practices.js
│   └── pyodide/          ← Python for the playground (Pyodide 0.26.4, about 14 MB)
├── serve.py              ← local preview server (python serve.py)
├── vercel.json           ← Vercel setting: serve /quiz as well as /quiz.html
└── .nojekyll             ← tells GitHub Pages to serve files as they are
```

Shareable links: `visualizer.html#example-3` opens Example 3, and `playground.html#semaphore` opens that preset.

---

## 1. Preview it on your computer (optional)

Open a terminal in this folder and run:

```bash
python serve.py
```

It opens http://localhost:8000 in your browser. Press `Ctrl + C` to stop. On Windows, use `py serve.py` if `python` isn't found; on Mac or Linux, use `python3 serve.py`.

Don't open the HTML files by double-clicking them. The playground's Python runner needs the page to come from a web server, even a local one.
`python -m http.server` also works on most computers. `serve.py` additionally fixes a Windows quirk where `.js` files get the wrong type and the playground can't start.

---

## 2. Put the code on GitHub (needed for both options)

You need a free GitHub account: https://github.com/signup

### Option A: upload in the browser (no Git needed)

1. Go to https://github.com/new.
2. **Repository name:** `asyncio-visualized` (or any name you like).
3. Choose **Public**. Free GitHub Pages needs a public repository.
4. Click **Create repository**.
5. On the empty repository page, click the **uploading an existing file** link.
6. Open this folder on your computer and select **everything inside it**: all the `.html` files, the `assets` folder, `serve.py`, `vercel.json` and `README.md`. Drag them onto the upload area.
   - Wait until every file has finished uploading. The `assets/pyodide` folder is about 14 MB; its largest file, `pyodide.asm.wasm`, is about 10 MB, well under GitHub's 25 MB browser-upload limit.
   - Drag the *contents* of the folder, not the folder itself, so `index.html` ends up at the top level of the repository.
   - Your file browser may hide `.nojekyll`, since it starts with a dot. That's fine; the site works without it.
7. Click **Commit changes**.
8. Check the repository's file list: you should see `index.html` and an `assets` folder at the top level.

### Option B: use Git on the command line

Create an empty public repository on https://github.com/new (don't add a README there), then run this inside this folder:

```bash
git init
git add .
git commit -m "AsyncIO, visualized"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/asyncio-visualized.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username.

---

## 3A. Deploy on GitHub Pages (free)

1. Open your repository on GitHub and click **Settings** (top bar, far right).
2. In the left sidebar, under **Code and automation**, click **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Under **Branch**, choose **main** and the folder **/ (root)**, then click **Save**.
5. Wait about 1 to 2 minutes. You can watch progress in the repository's **Actions** tab ("pages build and deployment").
6. Refresh **Settings → Pages**. A banner shows your address:

   `https://YOUR-USERNAME.github.io/asyncio-visualized/`

7. Click **Visit site** and share that link with your mates.

**Updating:** every change you commit to `main`, by upload or `git push`, republishes the site automatically within a minute or two.

---

## 3B. Deploy on Vercel (free Hobby plan)

1. Go to https://vercel.com/signup.
2. Choose **Hobby** (the free plan for personal projects), enter your name, then pick **Continue with GitHub** and sign in.
3. On your Vercel dashboard, click **Add New… → Project**.
4. Under **Import Git Repository**, find `asyncio-visualized` and click **Import**.
   - If it isn't listed, click **Adjust GitHub App Permissions** (or **Configure GitHub App**). Give Vercel access to this repository, then come back.
5. On the **Configure Project** screen:
   - **Framework Preset:** `Other`
   - **Root Directory:** `./` (leave as is)
   - **Build Command** and **Output Directory:** leave empty or default. There's nothing to build.
6. Click **Deploy**. After about 30 seconds you'll see a "Congratulations" screen.
7. Click the preview or **Continue to Dashboard → Visit**. Your address looks like:

   `https://asyncio-visualized.vercel.app`

   If that name is taken, Vercel adds a few characters. You can rename the project under **Settings → General** to change it.

**Updating:** every push to `main` on GitHub triggers a new Vercel deployment automatically.

### Optional: deploy to Vercel without GitHub (command line)

If you have Node.js installed, run this inside this folder:

```bash
npx vercel          # first run: log in, accept the defaults, get a preview link
npx vercel --prod   # publish to your production address
```

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| GitHub Pages shows a 404 | Make sure `index.html` is at the top level of the repository, not inside a subfolder. Check that **Settings → Pages** uses branch `main` and folder `/ (root)`. Then wait a couple of minutes and refresh. |
| The page loads but looks unstyled | The `assets` folder didn't upload, or a file was renamed. Paths are case-sensitive on both hosts: keep `assets/css/style.css` exactly as it is. |
| Playground stays on "Loading Python" or shows "could not load" | Python ships with the site in `assets/pyodide/`. Make sure that folder, with all 5 files, was uploaded or copied. If it's missing, the playground falls back to `cdn.jsdelivr.net`, which some networks block or slow down. The output panel shows the exact error. |
| Playground says "The browser blocked the Python runner" | You opened the file directly (the address starts with `file://`). Use `python serve.py` or the deployed link instead. |
| Vercel can't find the repository | Give the Vercel GitHub App access to it: **Adjust GitHub App Permissions** on the import screen. |
| Example 6 isn't in the playground | Expected. Browsers have no threads or processes, so `to_thread` and `ProcessPoolExecutor` only work in the visualizer. |

## Customising

- **Change texts or examples:** each page's HTML is plain text. Visualizer examples live in the `EX` array in `assets/js/visualizer.js`. Playground presets live in the `PRE` array in `assets/js/playground.js`; add a matching slug to `PRE_SLUGS`.
- **Python version in the playground:** replace the files in `assets/pyodide/` with another Pyodide release, and update the CDN fallback address in `assets/js/pyodide-worker.js` to match.
- **Colours and fonts:** the variables at the top of `assets/css/style.css`.

## Credits

Examples and explanations follow Corey Schafer's AsyncIO tutorial and code repo (links at the top). Python in the browser is powered by [Pyodide](https://pyodide.org) (Mozilla Public License 2.0). Its unmodified release files are included in `assets/pyodide/`.
