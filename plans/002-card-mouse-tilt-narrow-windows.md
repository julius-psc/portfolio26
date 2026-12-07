# 002 — Let the mouse tilt the card in narrow windows

- **Status**: DONE
- **Commit**: 483e465 (plus the uncommitted working tree of 2026-12-07; line numbers refer to that tree)
- **Severity**: HIGH
- **Category**: Accessibility (input gating)
- **Estimated scope**: 1 file, 1 line plus a comment

## Problem

On the essay page (`/artifacts/chrome-is-a-room`), the live 3D card tilts toward the mouse. `isMobileLike()` decides "mobile" from the **viewport width** as well as the pointer type:

```ts
// src/revolut-card/start.ts:84-90 — current
export function isMobileLike(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(max-width: 900px)').matches
  )
}
```

When that is true, the mouse handler bails out:

```ts
// src/revolut-card/start.ts:317-321 — current
const onPointerMove = (e: PointerEvent) => {
  if (mobile) return
  if (orientationActive) return
  setPointerTarget(motion, e.clientX, e.clientY, canvas.getBoundingClientRect())
}
```

The mobile touch-drag fallback also ignores mice:

```ts
// src/revolut-card/start.ts:370-372 — current
const onPointerDown = (e: PointerEvent) => {
  if (orientationActive) return
  if (e.pointerType === 'mouse') return
```

So a mouse user whose browser window is 900px or narrower (a split screen or a small laptop window) gets a card that doesn't respond at all, while the canvas label still invites them to "move over the frame to tilt". `mobile` is computed once at line 182, so widening the window later doesn't help.

## Target

A mouse always drives the pointer tilt, whatever the window width. Touch and pen in a mobile layout keep using device orientation and touch-drag, exactly as now.

`isMobileLike()` keeps its width check, because `mobile` also sets the render budget (fill at line 183, DPR at line 185, MSAA at line 191) and the "Drag to tilt" hint in `LiveCardArtifact.tsx:78`. Only the input gate changes:

```ts
// target — src/revolut-card/start.ts
const onPointerMove = (e: PointerEvent) => {
  // The mobile layout tilts by orientation or touch-drag, but a mouse always
  // tilts by pointer, so a narrow desktop window still responds.
  if (mobile && e.pointerType !== 'mouse') return
  if (orientationActive) return
  setPointerTarget(motion, e.clientX, e.clientY, canvas.getBoundingClientRect())
}
```

`orientationActive` only becomes true after a real `deviceorientation` event with non-null `beta` and `gamma` (lines 330-337), which desktop browsers without a sensor never fire. So the second guard doesn't block desktop mice.

## Repo conventions to follow

- Short `//` comments that state the reason, like `// Touch-drag fallback (also works before / without tilt permission)` at line 368.

## Steps

1. In `src/revolut-card/start.ts`, inside `onPointerMove` (lines 317-321), replace `if (mobile) return` with the two comment lines and `if (mobile && e.pointerType !== 'mouse') return` from the target.

## Boundaries

- Do NOT change `isMobileLike()`, the render-budget uses of `mobile`, the touch-drag handlers or `LiveCardArtifact.tsx`.
- Do NOT touch `motion.ts` or any spring constant.
- If the code at the cited lines doesn't match, STOP and report.

## Verification

- **Mechanical**: `./node_modules/.bin/tsc -b` passes.
- **Feel check** in a WebGPU-capable desktop browser, on `/artifacts/chrome-is-a-room`:
  - Resize the window to about 800px wide and reload. Moving the mouse over the card tilts it.
  - At full width, the behaviour is unchanged.
  - In DevTools device emulation (touch, for example iPhone), the mouse-move tilt doesn't fire and touch-drag still tilts the card.
- **Done when**: the card follows the mouse at every window width.
