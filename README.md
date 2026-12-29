<div align="center">

# Motion Curve Studio

**Timing is your signature.**

An independent Bézier workbench and native After Effects timing tool by **[Anas Abukrayem](https://www.anasabukrayem.com/)**.

[Open the workbench](https://anasabukrayem.github.io/motion-curve-studio/) · [Get the JSX](dist/MotionCurveStudio.jsx) · [Installation](docs/INSTALL.md) · [العربية](README.ar.md)

![Original Motion Curve Studio artwork](assets/cover.svg)

**1.0.0 · MIT · No plugins, accounts or runtime dependencies**

</div>

## Design motion with intent

Shape the departure and arrival of a motion, inspect its progress and velocity, then transfer the curve to actual keyframes. The AE adapter converts cubic Bézier handles into native `KeyframeEase` speeds and influences. It does not bake extra keys, add expressions or retime the selection.

This project was made from scratch. No existing films, client footage, private portfolio assets or copied project templates are included. Bézier easing is established mathematics; this is a creative-tool implementation, not a new algorithm or an Adobe product.

## Two connected workflows

| Browser workbench | After Effects panel |
| :--- | :--- |
| Drag handles, use arrow keys or enter exact coordinates. | Enter handle coordinates and view the curve. |
| Eight built-ins, including anticipation and overshoot. | Inspect selected adjacent keyframe pairs before applying. |
| Progress/velocity graphs and endpoint speed metrics. | Apply native temporal ease in a single Undo group. |
| Linear/custom travel and scale/rotation previews. | Create a completely independent native-keyframe demo. |
| Play, pause, restart, scrub and choose duration. | Save up to 20 custom presets in AE preferences. |
| Save/reload/delete up to 20 local browser presets. | Load and share the same portable curve codes. |

The two libraries are separate local stores. Curve codes transfer handles; there is no automatic browser-to-AE connection or cloud synchronization.

## Quick start

Use the [browser workbench](https://anasabukrayem.github.io/motion-curve-studio/) to design and compare a curve. The preview starts paused. Play loops with a short final hold.

In AE:

1. Download the raw [dist/MotionCurveStudio.jsx](dist/MotionCurveStudio.jsx) file.
2. Choose **File → Scripts → Run Script File…** and open it.
3. Start with **Create independent demo**, or select at least two adjacent keyframes in an active composition.
4. Choose a preset, edit coordinates, or paste an `mcs:` code and click **Load code**.
5. Click **Inspect selection**, review eligible/skipped pairs, then **Apply curve**.
6. Use **Edit → Undo** to undo application.

For installation in Window, see [Install & use](docs/INSTALL.md).

## Native application contract

A selection of keys 1, 2 and 3 modifies the two intervals. Selecting keys 1 and 3 while key 2 remains unselected does not form an eligible pair.

- Key times, values, count and spatial tangents stay unchanged.
- Outgoing ease on the first key and incoming ease on the second key become the designed curve.
- Opposite-side ease arrays and interpolation types are retained.
- **Temporal Auto Bézier and Temporal Continuous are disabled on every touched key.** This can affect neighboring automatically linked timing. Inspect adjacent motion too.
- Expressions, Hold segments, locked layers, roving spatial keys, unsupported types and curved spatial paths are skipped with explanations.
- A setter failure triggers attempted restoration of the entire planned batch from snapshots. Incomplete restoration explicitly directs you to Undo.

The runtime performs no networking, import, automatic save or automatic render. Applying a curve edits your selected animation; keep normal project backups.

## Scope and limits

| Item | Scope |
| :--- | :--- |
| X handles | 0.01–0.99: finite endpoint slopes and 1–99% AE influence. |
| Y handles | −0.8–1.8 for numeric keys; enables anticipation/overshoot. |
| Numeric keys | Scalar and non-spatial 2D/3D values; test fixtures include Slider Control and Scale. |
| Spatial Position | Straight intervals, zero facing spatial tangents, no roving, and Y handles inside 0–1. Use separated dimensions for overshoot. |
| Batch size | Up to 500 eligible adjacent pairs per action. |
| Custom library | Up to 20 presets per local store; names up to 40 characters. |

Color, Shape, Text, Marker and nonnumeric properties are outside the adapter. Orientation/quaternion behavior and third-party property types are not separately validated. The preview shows normalized interpolation, not the whole AE property/render pipeline or AE's Graph Editor UI.

## Validation

Five Node tests pass, covering inverse time solving, velocity, endpoints/overshoot, native handle geometry, strict curve/library interchange and reproducible builds. The browser was directly checked in Chrome at desktop and 390 px widths.

Direct tests in **After Effects 27.0.1x10** passed **6,269 HostQA assertions**, **22 PanelQA assertions**, **38 isolated save/reopen/render assertions**, and **35 native Undo assertions**. Balanced and Overshoot curve rendering was visually inspected. Testing found and corrected native graph redraw and interpolation restoration issues before this publication update.

The compact layout was visually checked with all controls visible in the installed floating panel. PanelQA passed 22 assertions again, including 390 × 520 sizing. Docking was subsequently observed directly in AE's main workspace (the panel and composition shared the same main window). Provide at least 370 × 480 logical pixels; 390 × 520 is recommended. A shorter dock can still clip controls because AE can ignore ScriptUI minimum dimensions. Other AE versions remain unverified. See [VALIDATION.md](VALIDATION.md).

## Develop

Node.js 20 or later; no dependencies to install.

```sh
node scripts/build.js
node --test tests/*.test.js
python3 -m http.server 8771 --directory docs
```

```text
src/core.js   ES3 Bézier math, curve codes and library format
src/host.jsx  AE inspection, native application, rollback and demo
src/ui.jsx    ScriptUI palette/dockable-panel handlers
scripts/      Build and actual AE diagnostics
dist/         Standalone generated JSX
docs/         Static interactive workbench and usage guide
tests/        Math, interchange and build checks
```

Edit source and rebuild. The build embeds shared math into the JSX and copies it to the browser. Diagnostic reports and local AEP files are ignored. Runtime use needs no file-write or network permission.

## Credits

Design and implementation: **Anas Abukrayem**, with AI-assisted implementation and review. Original artwork is code-drawn SVG; no external font/stock artwork is bundled.

API references: community-maintained [AE Property reference](https://ae-scripting.docsforadobe.dev/property/property/) and [KeyframeEase reference](https://ae-scripting.docsforadobe.dev/other/keyframeease/). API guidance and host-test evidence are documented separately.

[MIT](LICENSE). After Effects is a trademark of Adobe.

## Responsive panel

The panel now reflows handle, code and preset rows at narrow widths and provides a vertical scrollbar when the content exceeds the available height. Scroll the right-hand thumb to reach actions and the report; all controls need not be visible simultaneously. Minimum requested size: 240 × 160 logical pixels. Tested in AE 27.0.1x10 at 260 × 180, 320 × 240, 390 × 520 and 600 × 820. This supersedes the earlier 370 × 480 minimum and short-dock clipping limitation. Extremely narrow containers below the minimum remain unsupported.
