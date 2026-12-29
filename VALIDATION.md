# Validation record

**11 December 2026 · 1.0.0**

| Area | Result | Evidence |
| :--- | :--- | :--- |
| Pure math, interchange and generated builds | PASS: five Node tests | Direct command output |
| Browser workbench | PASS within the scope below | Direct Chrome UI/DOM observation |
| Native HostQA | PASS: 6,269 assertions | Direct AE result alert, 27.0.1x10 |
| Native PanelQA | PASS: 22 assertions | Direct AE result alert |
| AEP persistence and render | PASS: 38 assertions | Isolated save/reopen, sampled native values, completed nonempty render |
| Manual Undo | PASS: 35 assertions | Apply, native Edit → Undo, sampled restored values/ease |
| Native curve drawing | PASS | Direct visual inspection of Balanced and Overshoot |
| Installed panel | PASS | Installed through AE, restarted, opened from Window |
| Render playback | PASS within observed scope | QuickTime opened 1440 × 900 H.264, played four seconds; departure and settled end visually checked |
| Workspace docking | Directly observed | MotionCurveStudio and Composition were present in the same main AE window |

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

Direct tests completed on **After Effects 27.0.1x10**, 11 December 2026. HostQA passed **6,269 assertions** after fixture selection/dimension corrections and a native interpolation restoration fix. AE can promote interpolation types when temporal ease is set; the adapter now restores the intended interpolation types last, including during rollback.

The diagnostic exercises eight presets at 24/25/30/60 fps on ascending, descending and stationary scalar values, 2D/3D Scale and guarded straight spatial Position. It samples actual `valueAtTime` at 17 points per interval with 0.08 property-unit tolerance, checks interpolation/times/key count, rejects expressions/Hold/unselected gaps/curved paths/locked layers, handles shared middle keys, and tests rollback after an injected native setter failure.

## Native interface

PanelQA passed **22 assertions**, exercising actual handlers for field editing, valid/invalid curve codes, preference persistence and deletion, the 11-layer independent demo, resizing at 390/600 px, and reuse of an embedded Panel container. It restores the preset library and removes its own demo.

Direct visual inspection confirmed the graph and all controls rendered, and choosing Overshoot updated coordinates, portable code, scope warning and the drawn curve. The preview uses a custom-drawn ScriptUI Button with native paint invalidation; it does not call unsupported Panel/Image notification APIs.

## Persistence, render and Undo

An isolated local project test passed **38 assertions**: created the original Overshoot comparison, saved and reopened its AEP, compared 33 native property samples, verified key counts/interpolation and absence of expressions, then completed a four-second render and checked that its output was nonempty. The saved AEP and render remain local. A subsequent QuickTime review confirmed a four-second 1440 × 900 H.264 file, visible linear/custom timing differences during playback, and both markers settled at the endpoint. The code label inherited the host’s numeral styling; it is descriptive text, not the portable-code input.

A separate test passed **35 assertions** after applying a different curve and invoking native Undo: 33 sampled values and endpoint ease properties returned to their prior values. The test project was opened through AE's UI to isolate Undo history. An earlier test that switched projects from inside a script produced an Undo-group mismatch; that sequence is not used as evidence of a successful Undo.

The pre-test project was preserved as a checkpoint and reopened afterward. No user media or project files are published. These results belong to Motion Curve Studio; no results are inherited from Motion Timing Lab. Actual workspace docking by dragging, Undo of demo creation and other AE versions are not claimed.

## Installed-panel follow-up

Installed the built JSX using File → Scripts → Install ScriptUI Panel, accepted AE’s restart, and opened MotionCurveStudio.jsx from Window. The actual native panel rendered its curve and coordinate controls. Its initial floating host window was too short and clipped controls below Load code. The documented minimum height must be provided manually; AE did not enforce the ScriptUI minimum on this initial host window. Attempts to drag/resize through UI automation failed with `noWindowsAvailable`, so docking and a full installed-panel workflow remain open acceptance items. The taller palette/modal UI and embedded Panel handler tests above do not establish successful real workspace docking.

Optional reports go into ignored `local-verification/` if script writes are already allowed. No additional permissions are required for runtime use.

## Limits

No universal compatibility, all-defects guarantee or new-algorithm claim is made. Orientation/quaternion behavior, third-party types, large production projects, 500-pair performance, host-specific preset storage limits and every possible custom curve remain unproven.

## Compact-layout follow-up

The compact UI replaces the 780-pixel layout with a 370 × 480 minimum and 390 × 520 preferred size, horizontal X/Y fields, a shorter graph and report. All controls were visually observed in both the modal QA and actual installed floating panel. PanelQA passed 22 assertions again, including 390 × 520 and 600 × 820 sizes. The installed copy was updated through AE and restarted.

Subsequently, docking was directly observed: MotionCurveStudio appeared inside the main Untitled Project window above Composition, with its controls also present in that window's accessibility tree. This supersedes the earlier unverified docking status. The dock was initially shorter than the minimum and clipped its lower actions; attempts to enlarge it through automation failed with noWindowsAvailable. Thus docking is confirmed, while usability in arbitrarily short docks is not. Provide the recommended height. No claim is made about which actor completed the final docking transition. Other AE versions remain untested.

## Responsive scroll follow-up (supersedes compact-layout size limits)

PanelQA passed **32 assertions** in AE 27.0.1x10 on the final source. It exercised existing field/code/preset/demo handlers, four sizes (260 × 180, 320 × 240, 390 × 520, 600 × 820), scroll offsets and report visibility at the bottom, and embedded Panel construction. Initial embedded-size and excessive-scroll-range defects were found, fixed and retested. Direct visual review in a 260 × 180 modal using the actual UI constructor confirmed the scrollbar moved content and exposed Save preset, Delete and the full report at the bottom. The narrow library dropdown was also visually confirmed. The modal's Close button is a local QA wrapper, not shipped UI.

The responsive source is shared by palettes and installed panels. The final responsive build was tested in an embedded Panel and modal; an installed workspace restart/resize with this newest build was not separately repeated. Earlier actual workspace docking evidence still applies to the panel architecture. Containers below 240 × 160 are unsupported. Use the scrollbar rather than expecting simultaneous visibility of all controls in a small dock.

## Installed responsive panel after restart — 29 December 2026

Installed the responsive dist/MotionCurveStudio.jsx through AE's Install ScriptUI Panel, overwrote the previous installed copy, and restarted AE. Before restart the unsaved project was preserved in an ignored local AEP checkpoint; it was not discarded or published. The native disk-cache space warning was acknowledged without changing preferences or deleting files.

The responsive panel loaded already docked in the main workspace, with its scrollbar visible. Direct pointer dragging reduced the dock's content height to approximately 190 logical pixels. At the wide setting, scrolling down exposed Inspect, Apply, Create independent demo, Save preset, Delete and the report. The dock width was then reduced to approximately 280 and 320 logical pixels (estimated from the Retina screenshots, not a script-measured exact dimension). Rows reflowed vertically. Scrolling between top, middle and bottom exposed the library/graph, coordinates/code/Load code, Inspect/Apply/demo, and Save/Delete/report. No horizontal clipping of these interactive controls was observed in these dock sizes.

Inspect and Apply were clicked in the narrow installed panel without an active composition: each returned the expected “Open a composition and select adjacent keyframes” guard in the reachable report. This checks UI dispatch and feedback, not another successful selected-key application. Other positive handlers remain covered by the earlier 32-assertion PanelQA; preset save/delete and demo creation were not re-executed in this installed-panel follow-up.

The original dock width and height were restored after testing, and scrolling returned to the top. No additional software changes were required. This completes the previously pending installed-responsive restart/resize/scroll review for AE 27.0.1x10. Other versions and containers below the supported minimum remain unverified.
