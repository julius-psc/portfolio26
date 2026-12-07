# 001 — Retarget arrow-key navigation during a collapse

- **Status**: DONE
- **Commit**: 483e465 (plus the uncommitted working tree of 2026-12-07; line numbers refer to that tree)
- **Severity**: HIGH
- **Category**: Interruptibility
- **Estimated scope**: 1 file, ~10 lines

## Problem

In the ApprovalQueue sandbox study, moving between items is a two-phase sequence: the open card collapses first, and only when the collapse finishes does the next card open. While the collapse runs, `activeId` is `null` and the destination waits in `pendingIdRef`.

The arrow-key handler looks up the current position from `activeId` alone. During a collapse that lookup returns `-1`, so a second ↓ (or any ↑) resolves to index `0`. It then goes through `handleClick`, which, because `activeId === null`, clears the pending target and opens item 0 immediately. Pressing ↓ twice quickly sends the visitor back to the top of the queue.

```tsx
// src/sandbox/ApprovalQueue/components/approval-queue/ApprovalQueue.tsx:33-42 — current
function handleClick(id: string) {
  if (id === activeId) return;
  if (activeId === null) {
    pendingIdRef.current = null;
    setActiveId(id);
  } else {
    pendingIdRef.current = id;
    setActiveId(null);
  }
}
```

```tsx
// src/sandbox/ApprovalQueue/components/approval-queue/ApprovalQueue.tsx:51-59 — current
if (e.key === "ArrowDown" || e.key === "ArrowUp") {
  e.preventDefault();
  const idx = items.findIndex((item) => item.id === activeId);
  const nextIdx = e.key === "ArrowDown"
    ? Math.min(idx + 1, items.length - 1)
    : Math.max(idx - 1, 0);
  const target = items[nextIdx];
  if (target && target.id !== activeId) handleClick(target.id);
  return;
}
```

The same `handleClick` path also lets a click on another row during a collapse open that row immediately and drop the pending target.

## Target

While a collapse is in flight (`activeId === null` and `pendingIdRef.current !== null`):

- Navigation counts from the **pending** item: the item the visitor is heading to.
- A new choice, by arrow key or click, **replaces the pending target** and does not open anything yet. The running collapse finishes, and `handleCollapseComplete` (already present, lines 70-75) opens the latest target.

Outside a collapse, behaviour is unchanged.

```tsx
// target — handleClick
function handleClick(id: string) {
  if (id === activeId) return;
  if (activeId === null) {
    // Mid-collapse: retarget; handleCollapseComplete opens it when the collapse lands.
    if (pendingIdRef.current !== null) {
      pendingIdRef.current = id;
      return;
    }
    setActiveId(id);
  } else {
    pendingIdRef.current = id;
    setActiveId(null);
  }
}
```

```tsx
// target — arrow keys
if (e.key === "ArrowDown" || e.key === "ArrowUp") {
  e.preventDefault();
  // Mid-collapse, count from where the queue is heading, not from nothing.
  const currentId = activeId ?? pendingIdRef.current;
  const idx = items.findIndex((item) => item.id === currentId);
  const nextIdx = e.key === "ArrowDown"
    ? Math.min(idx + 1, items.length - 1)
    : Math.max(idx - 1, 0);
  const target = items[nextIdx];
  if (target && target.id !== currentId) handleClick(target.id);
  return;
}
```

## Repo conventions to follow

- The component already keeps the in-flight destination in a ref (`pendingIdRef`, line 30) and resolves it in `handleCollapseComplete` (lines 70-75). Reuse that mechanism; add no new state.
- Short `//` comments that explain *why*, written in plain sentences, as in lines 47-48 ("Only while the queue is in use…").

## Steps

1. In `src/sandbox/ApprovalQueue/components/approval-queue/ApprovalQueue.tsx`, replace the body of `handleClick` (lines 33-42) with the target `handleClick` above. The only change is the new `if (pendingIdRef.current !== null) { … return; }` branch. The old `pendingIdRef.current = null;` line becomes unnecessary, because that branch now runs only when the ref is already `null`.
2. In the same file, replace the arrow-key block (lines 51-59) with the target block above: introduce `currentId` and use it in both `findIndex` and the `target.id !== …` comparison.

## Boundaries

- Do NOT touch `QueueItemExpanded.tsx` or any spring, duration or easing value. The timing of the collapse and expand chain is deliberately out of scope.
- Do NOT change `handleCollapseComplete`, the A/D shortcuts or the keydown listener's hover/focus gate.
- Do NOT add dependencies.
- If the code at the cited lines doesn't match the excerpts, STOP and report instead of improvising.

## Verification

- **Mechanical**: `./node_modules/.bin/tsc -b` and `./node_modules/.bin/eslint src/sandbox` both pass with no new errors.
- **Feel check**: open `/sandbox/approval-queue` (Sandbox → ApprovalQueue). Hover the queue so it takes keyboard input.
  - With item 1 open, press ↓ twice quickly, the second press during the collapse. Item 3 opens, not item 1.
  - With item 1 open, press ↓ then ↑ during the collapse. Item 1 reopens, not item 0 jumping elsewhere.
  - Press ↓ once and wait: item 2 opens exactly as before.
  - Click a row, then click another row during the collapse. The second row opens once the collapse lands, and the first never opens.
- **Done when**: no sequence of arrow presses during a collapse ever lands on an item other than the one counted from the destination.
