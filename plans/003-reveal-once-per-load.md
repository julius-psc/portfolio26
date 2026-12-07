# 003 — Play the home reveal once per page load

- **Status**: DONE
- **Commit**: 483e465 (plus the uncommitted working tree of 2026-12-07; line numbers refer to that tree)
- **Severity**: MEDIUM
- **Category**: Purpose & frequency
- **Estimated scope**: 2 files, ~20 lines

## Problem

The home page's load reveal does the following, about 2s in all:

- The dotted ring draws itself.
- The avatar settles into it.
- The header rises a word at a time.
- The intro and the sections rise in turn.

It's meant to greet a page load. But the site routes with `history.pushState` plus a synthetic `popstate`, and `App` remounts `MainPortfolio` whenever the path returns to `/`:

```tsx
// src/App.tsx:192-203 — current (App)
if (path === '/sandbox') return <Sandbox />
…
return <MainPortfolio />
```

So every in-app return home replays the whole sequence: the Back link on `/sandbox`, browser back from a study or the essay. A visitor exploring the site sits through it again and again.

The reveal is paused until first paint, then set running:

```tsx
// src/App.tsx:148-163 — current
function MainPortfolio() {
  // The reveal waits for the page's first painted frame: started any earlier,
  // its clock runs while the page is still loading and it's over unseen.
  const [isRevealed, setIsRevealed] = useState(false)
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setIsRevealed(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div
      data-revealed={isRevealed || undefined}
      className="relative w-full min-h-screen bg-surface dark:bg-base"
    >
```

```css
/* src/index.css:257-284 — current (relevant part) */
@media (prefers-reduced-motion: no-preference) {
  .intro-rise   { animation: intro-rise 600ms var(--ease-ui) var(--delay, 0ms) backwards paused; }
  .intro-settle { animation: intro-settle 600ms var(--ease-ui) var(--delay, 0ms) backwards paused; }
  /* Ease-in-out, so the stroke reads as being traced rather than snapping on. */
  .intro-ring {
    animation: intro-draw 1200ms cubic-bezier(0.65, 0, 0.35, 1) var(--delay, 0ms) backwards paused;
  }
  [data-revealed] :is(.intro-rise, .intro-settle, .intro-ring) {
    animation-play-state: running;
  }
}
```

Note: the animations are attached unconditionally, so simply starting with `isRevealed = true` would *replay* the reveal rather than skip it.

## Target

- A full page load or refresh plays the reveal, exactly as now.
- Returning to `/` within the same page load shows the page at rest, with no animation.
- Every timing, curve and keyframe stays exactly as it is.

Mechanism:

1. A module-level flag in `App.tsx` records that the reveal has played. Module state lives for the page load and resets on refresh, which is the intended scope.
2. The root `<div>` carries `data-reveal="waiting"` until first paint, then `data-reveal="playing"`. On later mounts it carries no `data-reveal` attribute at all.
3. The CSS attaches the animations only under `[data-reveal]`, and runs them only under `[data-reveal="playing"]`.

```tsx
// target — src/App.tsx
/** Set once the reveal has started: it greets a page load, not every return home. */
let hasRevealed = false

function MainPortfolio() {
  // Only the first mount in a page load reveals. The reveal also waits for the
  // first painted frame: started any earlier, its clock runs while the page is
  // still loading and it's over unseen.
  const [reveal, setReveal] = useState<'waiting' | 'playing' | undefined>(() =>
    hasRevealed ? undefined : 'waiting',
  )
  useEffect(() => {
    if (reveal !== 'waiting') return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        hasRevealed = true
        setReveal('playing')
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [reveal])

  return (
    <div
      data-reveal={reveal}
      className="relative w-full min-h-screen bg-surface dark:bg-base"
    >
```

```css
/* target — src/index.css, replacing the @media block and the last sentence of the comment above it */
/* …each piece lands on its own resting style. Only attached under
   [data-reveal] (the first home mount in a page load), held paused on the first
   frame, and run once the page sets [data-reveal="playing"]. */
…
@media (prefers-reduced-motion: no-preference) {
  [data-reveal] .intro-rise   { animation: intro-rise 600ms var(--ease-ui) var(--delay, 0ms) backwards paused; }
  [data-reveal] .intro-settle { animation: intro-settle 600ms var(--ease-ui) var(--delay, 0ms) backwards paused; }
  /* Ease-in-out, so the stroke reads as being traced rather than snapping on. */
  [data-reveal] .intro-ring {
    animation: intro-draw 1200ms cubic-bezier(0.65, 0, 0.35, 1) var(--delay, 0ms) backwards paused;
  }
  [data-reveal="playing"] :is(.intro-rise, .intro-settle, .intro-ring) {
    animation-play-state: running;
  }
}
```

Keep `.intro-ring { stroke-dasharray: 1; }` *outside* the media query and *unscoped*, exactly as it is now. It's what keeps the ring fully drawn at rest.

## Repo conventions to follow

- Reveal timings live as constants at the top of `src/App.tsx` (`REVEAL_RING`, `REVEAL_AVATAR`, …); put `hasRevealed` directly below `revealDelay`, next to them.
- Comments explain *why* in plain sentences, like the existing "The reveal waits for the page's first painted frame…" comment.

## Steps

1. In `src/App.tsx`, add the `hasRevealed` declaration and its doc comment directly after the `revealDelay` constant.
2. In `src/App.tsx`, replace the `isRevealed` state, its effect and the `data-revealed` attribute in `MainPortfolio` (lines 148-163) with the target code. Nothing else in `MainPortfolio` changes.
3. In `src/index.css`, in the `@media (prefers-reduced-motion: no-preference)` block of the "Load reveal on the home page" section (lines 274-284), prefix the three animation selectors with `[data-reveal] `. Change `[data-revealed]` to `[data-reveal="playing"]`.
4. In the comment above that section (lines 257-261), replace "Held paused on the first frame until the page sets [data-revealed]." with the target sentence.
5. Search the repo for `data-revealed` and `isRevealed`. There must be no remaining references.

## Boundaries

- Do NOT change any keyframe, duration, delay constant, easing or stagger.
- Do NOT touch the ring color/availability code in `ProfileCard`.
- Do NOT use `sessionStorage`: a refresh must replay the reveal.
- If the code at the cited lines doesn't match, STOP and report.

## Verification

- **Mechanical**: `./node_modules/.bin/tsc -b` and `./node_modules/.bin/eslint src/App.tsx` pass. Running `grep -rn "data-revealed" src` prints nothing.
- **Feel check**:
  - Reload `/`. The full reveal plays: the ring draws, the avatar settles, the words rise, then the sections.
  - Click into Sandbox, then use its Back link. Home appears instantly at rest, with no fade, blur or ring draw.
  - Open a study from the home page, then press browser back. Again no reveal.
  - Reload again. The reveal plays again.
  - In DevTools Rendering, emulate `prefers-reduced-motion: reduce` and reload. There's no animation and the ring is fully drawn.
- **Done when**: the reveal plays exactly once per page load.
