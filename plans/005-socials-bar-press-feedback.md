# 005 — Press feedback on the socials bar

- **Status**: DONE
- **Commit**: 483e465 (plus the uncommitted working tree of 2026-12-07; line numbers refer to that tree)
- **Severity**: MEDIUM
- **Category**: Physicality
- **Estimated scope**: 1 file, 5 elements

## Problem

The floating socials bar on the home page (`src/components/SocialsBar.tsx`) holds the site's only call to action: "Let's work together", a `mailto:` link. It also has the copy-email button and three icon links. None of them responds to being pressed. The rest of the site's controls scale down on press through `.btn-press` (`src/index.css:176-183`: `scale(0.96)` on `:active`, 100ms on `var(--ease-ui)`).

```tsx
// src/components/SocialsBar.tsx:48-55 — current (CTA)
<motion.a
  href={`mailto:${EMAIL}`}
  className="bg-accent rounded-tl-lg rounded-tr-lg px-4 py-2 flex items-center gap-2 w-fit"
  initial={{ y: '100%' }}
  animate={{ y: 0 }}
  exit={{ y: '100%', transition: { type: 'spring', stiffness: 200, damping: 28 } }}
  transition={{ type: 'spring', stiffness: 160, damping: 26, delay: 0.14 }}
>
```

```tsx
// src/components/SocialsBar.tsx:81-85 — current (copy-email button)
<button
  type="button"
  onClick={copyEmail}
  title="Copy email"
  className="hidden sm:inline-grid cursor-pointer text-primary text-sm font-medium opacity-60 hover:opacity-100 transition-opacity duration-150 whitespace-nowrap selectable"
>
```

```tsx
// src/components/SocialsBar.tsx:107-112 — current (one of three identical icon links: GitHub, LinkedIn, X)
<a
  href="https://github.com/julius-psc"
  target="_blank"
  rel="noopener noreferrer"
  className="opacity-60 hover:opacity-100 transition-opacity duration-150"
>
```

**Why `.btn-press` can't simply be added to these:**

- **The CTA**: it's a `motion.a` that animates `y`, so Motion writes an inline `transform`. An inline style beats `.btn-press:active { transform: … }`, so the press scale would never show.
- **The email button and the icons**: `.btn-press` is unlayered CSS and sets `transition-property: transform, color, background-color`. That would override their `transition-opacity` utility and kill the hover fade.

## Target

Every pressable element in the bar scales to **0.96** while pressed, as `.btn-press` does sitewide, and their existing hover fades keep working.

- **CTA (motion element)**: use Motion's `whileTap`, with a per-value transition so the scale gets a 100ms press on the site's `EASE_UI` curve while `y` keeps its existing spring and 0.14s delay:

```tsx
// target — CTA
<motion.a
  href={`mailto:${EMAIL}`}
  className="bg-accent rounded-tl-lg rounded-tr-lg px-4 py-2 flex items-center gap-2 w-fit"
  initial={{ y: '100%' }}
  animate={{ y: 0 }}
  whileTap={{ scale: 0.96 }}
  exit={{ y: '100%', transition: { type: 'spring', stiffness: 200, damping: 28 } }}
  transition={{
    y: { type: 'spring', stiffness: 160, damping: 26, delay: 0.14 },
    scale: { duration: 0.1, ease: EASE_UI },
  }}
>
```

- **Copy-email button and the three icon links**: Tailwind v4's `active:scale-96` sets the CSS `scale` property, so transition `opacity` and `scale` together. Replace `transition-opacity duration-150` with `transition-[opacity,scale] duration-150 active:scale-96` on each of the four elements. Everything else in their `className` stays as is.

```tsx
// target — copy-email button className
className="hidden sm:inline-grid cursor-pointer text-primary text-sm font-medium opacity-60 hover:opacity-100 transition-[opacity,scale] duration-150 active:scale-96 whitespace-nowrap selectable"
```

```tsx
// target — each icon link className
className="opacity-60 hover:opacity-100 transition-[opacity,scale] duration-150 active:scale-96"
```

## Repo conventions to follow

- `EASE_UI` (`[0.23, 1, 0.32, 1]`) is exported from `src/revolut-card/motionTokens.ts` and mirrors the CSS `--ease-ui`. Import it as other components do: `import { EASE_UI } from '../revolut-card/motionTokens'`, the relative path from `src/components/`.
- The press scale used sitewide is 0.96 (`.btn-press:active`), and Motion components press the same way, as in `whileTap={{ scale: 0.96 }}` at `src/sandbox/ApprovalQueue/components/approval-queue/QueueItemExpanded.tsx:547`.

## Steps

1. In `src/components/SocialsBar.tsx`, add `import { EASE_UI } from '../revolut-card/motionTokens';` after the existing imports (the file uses semicolons).
2. On the CTA `motion.a` (lines 48-55), add `whileTap={{ scale: 0.96 }}` and replace the `transition` prop with the per-value object from the target. Leave `initial`, `animate` and `exit` untouched.
3. On the copy-email `<button>` (line 85), replace `transition-opacity duration-150` with `transition-[opacity,scale] duration-150 active:scale-96`.
4. On each of the three icon `<a>` elements (the GitHub, LinkedIn and X links, lines ~107-130), make the same replacement.

## Boundaries

- Do NOT change the bar's entrance or exit (`initial`, `animate`, `exit`, the bar's own `transition`), the email crossfade spans or `Text3DFlip`.
- Do NOT edit `.btn-press` in `index.css`.
- Do NOT add dependencies.
- If the code at the cited lines doesn't match, STOP and report.

## Verification

- **Mechanical**: `./node_modules/.bin/tsc -b` and `./node_modules/.bin/eslint src/components/SocialsBar.tsx` pass with no new errors.
- **Feel check** on `/`, scrolled past 80px so the bar shows:
  - Press and hold "Let's work together". It shrinks slightly at once (about 100ms) and springs back on release, with no delay before either.
  - When the bar first appears, the CTA still slides up from under the bar with its short delay, the same as before.
  - Press and hold each icon and the email address: each shrinks slightly, and hovering still fades it from 60% to 100% opacity.
  - In DevTools → Animations, at 10% playback, confirm the press is a scale only, with no movement.
- **Done when**: all five controls in the bar give the same 0.96 press as the rest of the site, and every existing hover and entrance is unchanged.
