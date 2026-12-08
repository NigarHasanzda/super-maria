# Deploying the web version (Vercel)

Every `git push` to `main` rebuilds the game and updates the live link.

## One-time setup (about 5 minutes)

1. Go to https://vercel.com and sign in with the GitHub account that owns the repo (**NigarHasanzda**).
2. Click **Add New… → Project**, find **super-maria** and click **Import**.
   If it isn't listed, click **Adjust GitHub App Permissions** and give Vercel access to the repo.
3. On the configuration screen:

   | Field | Value |
   |---|---|
   | Framework Preset | **Other** |
   | Root Directory | `./` (leave as is) |
   | Build Command | leave empty (comes from `vercel.json`: `npm run build:web`) |
   | Output Directory | leave empty (comes from `vercel.json`: `dist`) |
   | Install Command | leave empty (comes from `vercel.json`: `npm install`) |
   | Environment Variables | none needed |

4. Click **Deploy**. After about 2–3 minutes you get a link like `https://super-maria-xxxx.vercel.app`.

From then on, every push to `main` redeploys automatically. Pushes to other branches get their own preview links.

## Day-to-day

```bash
git add -A
git commit -m "Describe your change"
git push
```

Watch progress in the Vercel dashboard under **Deployments**. A failed build keeps the previous version live.

## Test the production build locally (optional)

```bash
npm run build:web     # writes dist/
npx serve -s dist     # open the printed URL; -s = SPA fallback like Vercel
```

## Playing and installing

- **Phone browsers:** turn the phone sideways. In portrait the page shows "Rotate your device to play".
- **Android (Chrome):** menu ⋮ → **Add to Home screen / Install app**. It opens full-screen in landscape.
- **iPhone (Safari):** Share → **Add to Home Screen**. It opens without browser bars. iOS doesn't lock orientation for web apps, so players rotate the phone themselves.
- **Saves:** progress is stored per browser (localStorage). An installed app and the browser tab keep separate saves.

## Common build failures

| Symptom | Cause | Fix |
|---|---|---|
| Blank page; console shows `Failed to load CanvasKit` or a 404 for `canvaskit.wasm` | The Skia WASM file is missing from the build. It's gitignored and recreated by `setup-skia-web`. | Keep `build:web` as `setup-skia-web public && expo export -p web`. Don't remove `public/` from the repo. |
| `404: NOT_FOUND` when refreshing `/levels` or opening a shared `/game/1` link | No SPA fallback | Keep the `rewrites` rule in `vercel.json`. |
| `npm error ERESOLVE could not resolve` during install | Mismatched peer versions (often `react-dom`) | Run `npx expo install --fix` locally, commit `package-lock.json`, push again. |
| `Unable to resolve module ./Foo` on Vercel, but it works on your Mac | macOS ignores filename case; Vercel's Linux doesn't. | Make the `import`/`require` path match the file name exactly, including case. |
