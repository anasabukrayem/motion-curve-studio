# Install and use

Download the raw `dist/MotionCurveStudio.jsx`, not GitHub's HTML page. Choose **File → Scripts → Run Script File…**. The floating palette has an approximately 370 × 480 minimum layout; give it enough vertical space.

For a dockable panel, use **File → Scripts → Install ScriptUI Panel…**, restart AE if prompted, then open **Window → MotionCurveStudio.jsx**. The tool does not install itself or change permissions. Installation, restart and opening from Window were directly verified in AE 27.0.1x10. The compact installed floating panel showed every control. Workspace docking was directly observed afterward. Use at least 370 × 480 logical pixels (390 × 520 recommended). AE can ignore the minimum: enlarge a short dock vertically until the action buttons, preset row and report are visible.

## Workflow

1. Choose a preset, enter coordinates, or load a portable code.
2. Open a composition and select actual adjacent keyframes, not just a layer name.
3. Choose **Inspect selection** and read eligible/skipped reasons.
4. Choose **Apply curve**. Review neighboring motion too; temporal auto/continuous flags are disabled on touched keys. One Undo group covers the application.

The native graph visualizes your numerical edits. The browser graph additionally supports draggable/keyboard handles. **Create independent demo** makes a fresh comparison with native keys, without importing any media.

For Position anticipation/overshoot, use **Separate Dimensions**, then select numeric X/Y/Z keys. Straight non-roving spatial intervals also work with Y handles inside 0–1. Curved tangents are skipped; the tool never straightens a path automatically.

Scalar Slider Control, Scale and separated Position are practical starting points. Color, Shape, Text, Marker, nonnumeric values, existing expressions and Hold segments are skipped. Orientation-specific wrapping and third-party types are not separately validated.

## Presets and curve codes

Paste a code like `mcs:0.3,0.1,0.7,0.9` into the code field, then click **Load code**. Select/copy the panel's code to transfer it back to the browser. Six decimal places are retained.

**Save preset** stores a named custom curve locally. An existing custom name is replaced. Select a custom item to delete it; built-ins cannot be deleted. Maximum: 20 items, 40-character names without `|` or line breaks.

AE uses `app.settings` under `Anas.MotionCurveStudio`. Browser presets use origin-specific localStorage. Nothing is uploaded or synchronized. AE may enforce a preference size limit; a failed save is reported and restores the in-memory library. Keep important curve codes as a portable backup.

## Troubleshooting

- **No eligible pair:** select consecutive keys on the same supported property. Selecting 1 and 3 cannot jump an unselected key 2.
- **Spatial path skipped:** use separated dimensions or an intentionally straight, non-roving interval.
- **Neighboring motion changes:** Undo; automatic temporal linking was disabled on a shared key.
- **Apply error:** batch restoration is attempted. If incomplete rollback is reported, Undo immediately and report the exact error.
- **Preset save fails:** check range/name/item count and host preference storage limits.
- **Clipped UI:** allow at least the documented minimum space. Native resize tests passed at 390/600 px widths; workspace docking was directly observed; undersized docks can clip controls.
- **Text/numerals differ in demo:** the host's default font/text settings are used.

The runtime needs no file-write/network permission. Diagnostics may write optional local reports only when existing AE settings already permit it; do not weaken settings to obtain a report.

## Responsive panel

The panel now reflows handle, code and preset rows at narrow widths and provides a vertical scrollbar when the content exceeds the available height. Scroll the right-hand thumb to reach actions and the report; all controls need not be visible simultaneously. Minimum requested size: 240 × 160 logical pixels. Tested in AE 27.0.1x10 at 260 × 180, 320 × 240, 390 × 520 and 600 × 820. This supersedes the earlier 370 × 480 minimum and short-dock clipping limitation. Extremely narrow containers below the minimum remain unsupported.
