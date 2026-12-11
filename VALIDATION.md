# Validation record

**11 December 2026 · 1.0.0**

| Area | Result | Evidence |
| :--- | :--- | :--- |
| Pure math, interchange and generated builds | PASS: five Node tests | Direct command output |
| Browser workbench | PASS within the scope below | Direct Chrome UI/DOM observation |
| First native fixture run | Failed at setup: 2D tangent array passed to a 3D layer | Direct AE alert: 27.0.1x10 |
| Corrected HostQA | PASS reported by author | Author confirmed running HostQA and seeing PASS; final alert/count not independently captured |
| PanelQA | Not yet verified | Included diagnostic; native controls did not launch it reliably |
| Docking, manual Undo, AEP persistence, render | Not yet verified for this project | No evidence inherited from Motion Timing Lab |

## Node

Run `node scripts/build.js` and `node --test tests/*.test.js`.

Tests cover inverse-time solving including crossing-handle extremes, analytic velocity versus finite differences, endpoints/finite values/overshoot, native speed/influence geometry with positive/negative/zero deltas, strict curve and library round trips, corrupt/duplicate/oversized input rejection, and generated JSX/browser source equivalence. Node does not emulate AE.

## Browser, directly observed

Chrome desktop and 390 × 844 viewport:

- Default UI/graphs rendered; Overshoot showed progress outside 0–1 and the matching AE spatial warning.
- Scrubbing at 50% moved the custom preview appropriately.
- Handle ArrowRight changed X from 0.30 to 0.31 and updated the code.
- Named QA preset survived reload, then was deleted.
- Invalid `mcs:0,0,1,1` was rejected; valid code loaded.
- Play/Pause and Restart produced expected UI states.
- At 390 px, document width was 390 px and all coordinate inputs remained visible.

A console error came from Grammarly's extension stylesheet, not app code. Pointer/touch hardware, clipboard-permission variants and other browsers are not exhaustively tested.

## Actual AE integration

`HostQA.jsx` evaluates the built adapter with a test-only API hook, creates/removes only its own temporary composition/folder, and does not save the existing project. Diagnostic creation/removal may leave a dirty project flag.

The first directly observed run failed before assertions because AE inherited a 3D-layer state. The demo helper and 2D fixtures were corrected with explicit `threeDLayer=false`. The author subsequently confirmed **PASS** for HostQA. No assertion count is claimed without independent capture.

The diagnostic exercises eight presets at 24/25/30/60 fps on ascending, descending and stationary scalar values, 2D/3D Scale and guarded straight spatial Position. It samples actual `valueAtTime` at 17 points per interval with 0.08 property-unit tolerance, checks interpolation/times/key count, rejects expressions/Hold/unselected gaps/curved paths/locked layers, handles shared middle keys, and tests rollback after an injected native setter failure.

The later `makeUI` test hook exposes the existing constructor for PanelQA without changing the native easing algorithm. The panel minimum size was set explicitly. The reported integration pass does not claim GUI acceptance.

## Native UI diagnostic and open acceptance

`PanelQA.jsx` invokes actual handlers for field editing, code load/rejection, local preset save/delete, independent demo creation and palette resizing at 390/600 px widths. It restores library contents and removes its own demo. No completed result has been observed yet.

- [ ] Observe successful PanelQA.
- [ ] Install/dock and exercise real selection → Inspect → Apply.
- [ ] Verify manual Undo for application/demo creation.
- [ ] Save/reload an isolated AEP and confirm native ease retention.
- [ ] Render and visually inspect this project's independent demo.

Optional reports go into ignored `local-verification/` if script writes are already allowed. Do not enable extra permissions just for diagnostics.

## Limits

No universal compatibility, all-defects guarantee or new-algorithm claim is made. Orientation/quaternion behavior, third-party types, large production projects, 500-pair performance, host-specific preset storage limits and every possible custom curve remain unproven.
