# 004 — Respect reduced motion across Motion-driven UI

- **Status**: DONE
- **Commit**: 483e465 (plus the uncommitted working tree of 2026-12-07; line numbers refer to that tree)
- **Severity**: MEDIUM
- **Category**: Accessibility
- **Estimated scope**: 2 files, ~10 lines

## Problem

The home reveal (CSS media query), the artifact panel (`ArtifactPanel.tsx`, via `useReducedMotion`) and the essay diagrams already honour `prefers-reduced-motion`. Several Motion-driven surfaces don't, and nothing at the app root sets a policy (`src/main.tsx` renders `<App />` bare):

```tsx
// src/main.tsx:11-15 — current
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

Surfaces that still move under reduced motion:

- **Socials bar**: the CTA slides up `initial={{ y: '100%' }}` (`src/components/SocialsBar.tsx:51`), and the bar slides and scales `initial={{ y: 24, scale: 0.97 }}` / `exit={{ y: 120, … }}` (lines 73-75).
- **Sandbox index**: list items spring up 16px (`src/pages/Sandbox.tsx:14-16`: `hidden: { opacity: 0, y: 16 }`).
- **ApprovalQueue study**: layout moves (`ApprovalQueue.tsx:83-84`, `layout="position"`) and the meter slides (`QueueItemExpanded.tsx:306-311`, `initial={{ y: "100%" }}` with a bouncy `{ type: "spring", duration: 0.8, bounce: 0.15 }`). No `useReducedMotion` exists anywhere under `src/sandbox`.
- **CTA letter flip**: on hover, every character rotates in 3D (`src/components/ui/text-3d-flip.tsx:141-170`, driven by `useAnimate`).

```tsx
// src/components/ui/text-3d-flip.tsx:141-144 — current
const handleHoverStart = useCallback(async () => {
  if (isAnimatingRef.current) return
  isAnimatingRef.current = true
```

## Target

Reduced motion means **fewer and gentler animations, not zero**: drop movement, keep opacity and colour feedback.

1. Wrap the app in Motion's `MotionConfig` with `reducedMotion="user"`. For any `motion.*` component, Motion then skips transform and layout animations when the OS setting is on, while opacity, colour and height still animate. This covers the socials bar, the Sandbox list and the queue in one place. Components that already branch on `useReducedMotion()` (ArtifactPanel, Diagrams, LiveCardArtifact) keep working unchanged.
2. The letter flip is pure rotation with no opacity component, so under reduced motion it should **not run at all**. Guard it explicitly with `useReducedMotion()` instead of relying on `useAnimate`'s handling.

```tsx
// target — src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import './index.css'
import App from './App.tsx'
…
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Under the OS's reduced-motion setting, Motion drops transform and layout
        animation everywhere; opacity and colour still animate. */}
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
)
```

```tsx
// target — src/components/ui/text-3d-flip.tsx
import {
  useAnimate,
  useReducedMotion,
  type AnimationOptions,
  type ValueAnimationTransition,
} from "motion/react"
…
  const [scope, animate] = useAnimate()
  const reduceMotion = useReducedMotion()
…
  const handleHoverStart = useCallback(async () => {
    // Pure rotation, no fade to fall back on: under reduced motion it doesn't run.
    if (reduceMotion || isAnimatingRef.current) return
    isAnimatingRef.current = true
```

Add `reduceMotion` to the `useCallback` dependency array of `handleHoverStart`.

## Repo conventions to follow

- Motion is imported from `'motion/react'` everywhere (for example `src/components/SocialsBar.tsx:2`).
- The existing JS-side pattern is `const reduced = useReducedMotion()` with an early branch, as in `src/components/artifact-panel/ArtifactPanel.tsx`. Mirror it in `text-3d-flip.tsx`.

## Steps

1. In `src/main.tsx`, add `import { MotionConfig } from 'motion/react'` and wrap `<App />` in `<MotionConfig reducedMotion="user">` with the comment shown in the target.
2. In `src/components/ui/text-3d-flip.tsx`, add `useReducedMotion` to the `motion/react` import (lines 9-13).
3. In the same file, directly after `const [scope, animate] = useAnimate()` (line 86), add `const reduceMotion = useReducedMotion()`.
4. In `handleHoverStart` (line 141), change the first line to `if (reduceMotion || isAnimatingRef.current) return` with the comment from the target. Add `reduceMotion` to that `useCallback`'s dependency array.

## Boundaries

- Do NOT edit ArtifactPanel, Diagrams, LiveCardArtifact, the ApprovalQueue files, SocialsBar or Sandbox.tsx. The root `MotionConfig` covers them.
- Do NOT change `index.css`. The skeleton pulse (`.is-pulsing`) is opacity-only, which reduced motion keeps, and the home reveal already has its media query.
- Do NOT change any duration, spring or easing.
- If the code at the cited lines doesn't match, STOP and report.

## Verification

- **Mechanical**: `./node_modules/.bin/tsc -b` and `./node_modules/.bin/eslint src/main.tsx src/components/ui/text-3d-flip.tsx` pass with no new errors.
- **Feel check**: in DevTools → Rendering, set "Emulate CSS media feature prefers-reduced-motion" to `reduce` and reload.
  - Home: scroll past 80px. The socials bar appears without sliding or scaling. Hover "Let's work together": the letters don't flip.
  - `/sandbox`: the list items appear without rising (fading is fine).
  - ApprovalQueue study: arrow between items. Cards change without sliding the meter or moving rows. Height changes and fades may remain.
  - Artifact panel: unchanged from today; it already handled this.
  - Switch emulation back to `no-preference` and reload. Every animation above behaves exactly as before.
- **Done when**: no element changes position or scale under reduced motion, and nothing changes with the setting off.
