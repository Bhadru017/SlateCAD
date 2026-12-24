# SlateCAD for Xiaomi Pad 8 Pro

Android tablet preview 0.2.0 · Based on CADCraft 0.22.1

[Download the Android APK](https://github.com/Bhadru017/SlateCAD/releases/download/v0.2.0/SlateCAD-Tablet-0.2.0.apk) · [Release notes and checksum](https://github.com/Bhadru017/SlateCAD/releases/tag/v0.2.0)

This preview opens DWG and DXF drawings for offline editing and exports DWG copies. The Android app has not been run on a device or emulator.

## Install and open

1. Open SlateCAD-Tablet-0.2.0.apk on the tablet. Choose Install or Update. If prompted, allow installation from that file manager for this installation. Save any open drawings in the previous version before updating.
2. Pair your stylus, turn the tablet to landscape and launch SlateCAD. The editor is packaged locally and does not need an account or an internet connection.
3. Choose **Sample DWG** for the example floor plan. **Fit** frames the drawing. Choose **New drawing** for a blank metric drawing or **Open DWG / DXF** for your own file.

## Edit a DWG

1. Select **Open DWG / DXF** in SlateCAD and choose a DWG from the Android file picker. Conversion takes place on the tablet. If any records are reported missing, review the details before opening the copy.
2. The editor shows a working copy with a **.dxf** name. Select and edit the supported drawing objects using the normal drawing tools. The input file stays intact.
3. Use **Save DWG** on the top toolbar or **SlateCAD → Save DWG copy**. Choose 2018, 2013 or 2010, then **Create copy**. Review any conversion notes. Choose a destination in Android and wait for confirmation. The suggested name ends in **-edited.dwg**.
4. **Save DXF** also saves an editable backup. The embedded editor's own Save command writes the working DXF. A DWG export does not clear the working drawing's unsaved marker.

DWG conversion can change or omit custom objects, external references, 3D solids, dynamic blocks, layouts, text or dimensions. Some losses may go unreported. Keep the original and review the copy in your usual CAD software. The preview accepts DWG files up to 32 MiB and a working DXF up to 128 MiB. Highly compressed or complex drawings may exceed the available memory even below those limits. A conversion can be cancelled and times out after two minutes.

## Draft with the stylus

- **Pen** starts on. Pick points, select objects and operate the editor's menus with the stylus. Drag a finger to pan. Spread or pinch two fingers to zoom. Single finger taps are ignored inside the editor in Pen mode.
- If the stylus behaves like a finger, turn **Pen** off to enable touch drawing. **Pan** switches the pen to navigation until you tap Pan again. A connected mouse and keyboard can also be used.
- Swipe the bottom strip to see drawing and editing tools. Tap **…** for more. **Enter** finishes a command and **Esc** cancels it. The original editor also has layers, snaps, properties, dimensions and a command line.
- For a 100 mm horizontal line in a new metric drawing, choose **Line**, tap **Input**, enter `0,0` and tap **Enter** on the keypad. Tap **Input** again, enter `@100,0`, and tap the keypad's **Enter**. Tap **Enter** on the lower toolbar to finish. Tap **Fit**. Use **ABC** to type text or commands.

## Save and transfer

Tap **Save DXF**, choose the folder and name in Android, then wait for the save confirmation. Saving creates a copy. The name shown inside the editor can differ from the final Android file name. If you cancel or Android cannot finish writing, tap **Pending** and choose the copy to save again. Pending files are private to the app and are removed if you uninstall it or clear its storage. Unsaved drawing changes are held in memory. Save before closing or switching away.

Tap the upper left **SlateCAD** menu to export a PDF, PNG or SVG. For DWG output, always use the SlateCAD toolbar or menu. The embedded desktop-style editor does not provide its own DWG export.

## Compatibility

This is a locally signed prototype. It has been built for Android 9 or later with an up-to-date Android System WebView and WebGL 2. It has not been run on a physical tablet or emulator. The actual pen, touch, drawing exchange, performance and graphics support still need device confirmation. Xiaomi pen-specific squeeze and rotation gestures are not integrated. The main Open shortcut accepts files up to 128 MiB each. Large or complex drawings may need more memory than the editor can use. If startup fails, use **Try another graphics mode** or update Android System WebView.

## Project files and licenses

The Android shell and tablet controls load the official unmodified [CADCraft web release](https://github.com/storytold/cadcraft/releases/tag/v0.22.1) in a local WebView. It uses the supported same-origin embedding interface. Its [sample plan](https://github.com/storytold/cadcraft/blob/v0.22.1/examples/apartment.dxf) is included under the project's dual license. CADCraft is copyright 2026 ArtCraft Team and the CADCraft contributors, licensed under MIT or Apache 2.0. See assets/cadcraft-web-0.22.1 for LICENSE-MIT, LICENSE-APACHE, NOTICE, ATTRIBUTION.md and HOSTING.md. The app's Help menu also opens these notices. This is an independent host for the official editor. It is not an official Android release.

To rebuild on Windows, run build.ps1 with PowerShell 7, a JDK 17, Android Build Tools 35.0.1 and the Android 35 platform JAR. Use -JdkRoot, -BuildTools, -PlatformJar and -OutputFolder to provide their paths. Keep the generated .local-signing folder private and use the same key for future updates. The source bundle excludes signing keys and development tools. The included web application is prebuilt. Its Rust source is available at [tag v0.22.1](https://github.com/storytold/cadcraft/tree/v0.22.1).

### DWG converter

The Android build includes the precompiled converter. To regenerate it, run **dwg/build.ps1** with Python 3.12+, Node.js 22.12+, Rust 1.100.1 with the wasm32-unknown-unknown target, and wasm-bindgen CLI 0.2.130. This fetches pinned sources, compiles the WebAssembly module, collects third-party notices and generates the apartment DWG from CADCraft's sample DXF. The tablet runs each conversion in a dedicated Web Worker. No drawings are sent to a server.

The desktop process launcher is replaced at build time in the [craft-libs conversion layer](https://github.com/storytold/craft-libs/tree/85856141f16244b6487273426b6b72973bc1225c/crates/dwg). The separate [acadrust 0.6.9 library](https://github.com/storytold/acadrust/tree/468b9d8e317755209020d5d3f2f1c8a76210c47f) is unmodified and available under MPL 2.0. See [DWG licenses](assets/tablet/dwg/NOTICES.txt) for the source links and license texts.

