# Animation plans

These plans come from an animation audit run on 2026-12-07 against commit `483e465` plus that day's uncommitted working tree. Each plan is self-contained and can be run by any agent.

| # | Plan | Severity | Status |
| --- | --- | --- | --- |
| 001 | [Retarget arrow-key navigation during a collapse](001-queue-arrow-retarget.md) | HIGH | DONE |
| 002 | [Let the mouse tilt the card in narrow windows](002-card-mouse-tilt-narrow-windows.md) | HIGH | DONE |
| 003 | [Play the home reveal once per page load](003-reveal-once-per-load.md) | MEDIUM | DONE |
| 004 | [Respect reduced motion across Motion-driven UI](004-reduced-motion-everywhere.md) | MEDIUM | DONE |
| 005 | [Press feedback on the socials bar](005-socials-bar-press-feedback.md) | MEDIUM | DONE |

## Recommended order

1. **001** and **002**: independent HIGH fixes, one or a few lines each.
2. **003**: home reveal only.
3. **004** before **005**: 004 wraps the app in `MotionConfig reducedMotion="user"`, which also tones down 005's `whileTap` scale under reduced motion. 005 works without 004, but run 004 first so 005's reduced-motion feel check reflects the final behaviour.

## Dependencies

- None of the plans edit the same lines.
- 004 and 005 both touch Motion behaviour in `SocialsBar`, but only 005 edits that file.

## Deliberately not planned

These came up in the audit and were set aside by the owner:

- **Approval Queue keyboard navigation running as a 1.3–2.6s chain**: the owner chose not to change it.
- The LOW findings (13 in all) and the four places where animation is missing. Rerun `/julius:improve-animations` to revisit them.
