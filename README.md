# CAD Lite for Android phones and tablets

Version 0.4.1 · Electrical and instrumentation drafting

![CAD Lite home screen](play/CAD-Lite-welcome.png)

[Download the Android APK](https://github.com/Bhadru017/SlateCAD/releases/download/v0.4.1/CAD-Lite-0.4.1.apk) · [Release notes and checksum](https://github.com/Bhadru017/SlateCAD/releases/tag/v0.4.1)

Open DWG and DXF drawings for offline editing and export DWG copies. The landscape workspace supports touch, stylus and mouse input, including pen drafting on the Xiaomi Pad 8 Pro.

## Install and open

1. Save open drawings. Open **CAD-Lite-0.4.1.apk** on your Android device and choose Install or Update. In BlueStacks use **Install APK** and select the same file. Keep the previous app installed to retain pending copies.
2. Launch CAD Lite in either landscape direction. The editor is packaged locally and does not need an account or an internet connection.
3. Choose **New drawing** for a blank metric sheet or **Open DWG / DXF** for your own file. **Fit** frames the drawing.

Select **Start** in the file menu or tap the editor’s Start tab to reopen the PLC welcome screen. **Resume drawing** returns to the active drawing with unsaved work intact. Closing the last drawing returns to the welcome screen.

## Electrical and instrumentation examples

The welcome screen and file menu each have two editable PLC drawings. Select **System architecture** to explore the operator station, communications, controller, remote I/O and field instrumentation. **Panel general arrangement** shows the front elevation, mounting layout and assembly index.

Each opens a fresh DXF working copy with named layers. Save your edits under a new name. These examples illustrate drawing layouts only. They do not specify installation dimensions or wiring. The original apartment DWG and DXF remain available in the file menu.

## Landscape and display

- CAD Lite uses the available window, leaving room for cutouts and the keyboard. Swipe from an edge to reveal the Android system bars. In a forced portrait window the editor turns sideways to stay in landscape.
- On phones and smaller windows the editor panels start collapsed. Tap the top left logo and select **Show editor panels** to access the full layout. The menu also includes file and export commands hidden from a narrow toolbar.
- CAD Lite requests the highest advertised refresh rate at the active resolution. Android, WebView, power settings and emulator limits can affect the delivered frame rate. **Help** shows the display resolution, reported refresh rate, requested rate and drawing surface size. The rates describe the display, not measured rendering performance.
- The canvas uses display density up to the graphics limit. Larger canvases are scaled to fit. On BlueStacks and other devices reporting a 4096-pixel texture limit, the editor now requests 4096 instead of 8192. If startup still fails, use **Try another graphics mode** and check Android System WebView and WebGL 2 availability.

## Edit a DWG

1. Select **Open DWG / DXF** in CAD Lite and choose a DWG from the Android file picker. Conversion takes place on the device. If any records are reported missing, review the details before opening the copy.
2. The editor shows a working copy with a **.dxf** name. Select and edit the supported drawing objects using the normal drawing tools. The input file stays intact.
3. Use **Save DWG** on the top toolbar or **CAD Lite → Save DWG copy**. Choose 2018, 2013 or 2010, then **Create copy**. Review any conversion notes. Choose a destination in Android and wait for confirmation. The suggested name ends in **-edited.dwg**.
4. **Save DXF** also saves an editable backup. The embedded editor's own Save command writes the working DXF. A DWG export does not clear the working drawing's unsaved marker.

DWG conversion can change or omit custom objects, external references, 3D solids, dynamic blocks, layouts, text or dimensions. Some losses may go unreported. Keep the original and review the copy in your usual CAD software. The app accepts DWG files up to 32 MiB and a working DXF up to 128 MiB. Highly compressed or complex drawings may exceed the available memory even below those limits. A conversion can be cancelled and times out after two minutes.

## Draft with touch or a stylus

- Touch drawing is available by default. The first recognized stylus tap on the editor enables **Pen** mode unless you have already chosen a mode. Pick points, select objects and operate the editor's menus with the stylus. Drag a finger to pan. Spread or pinch two fingers to zoom. Single finger taps are ignored inside the editor in Pen mode.
- If the stylus behaves like a finger, turn **Pen** off to enable touch drawing. **Pan** switches the pen to navigation until you tap Pan again. A connected mouse and keyboard can also be used.
- Swipe the bottom strip to see drawing and editing tools. Tap **…** for more. **Enter** finishes a command and **Esc** cancels it. The original editor also has layers, snaps, properties, dimensions and a command line.
- For a 100 mm horizontal line in a new metric drawing, choose **Line**, tap **Input**, enter `0,0` and tap **Enter** on the keypad. Tap **Input** again, enter `@100,0`, and tap the keypad's **Enter**. Tap **Enter** on the lower toolbar to finish. Tap **Fit**. Use **ABC** to type text or commands.

## Save and transfer

Tap **Save DXF**, choose the folder and name in Android, then wait for the save confirmation. Saving creates a copy. The name shown inside the editor can differ from the final Android file name. If you cancel or Android cannot finish writing, tap **Pending** and choose the copy to save again. Pending files are private to the app and are removed if you uninstall it or clear its storage. Unsaved drawing changes are held in memory. Save before closing or switching away.

Tap the upper left **CAD Lite** menu to export a PDF, PNG or SVG. For DWG output, always use the CAD Lite toolbar or menu. The embedded desktop-style editor does not provide its own DWG export.

## Compatibility

This locally signed build requires Android 9 or later with an up-to-date Android System WebView and WebGL 2. The Android package ID remains `com.slatedraft.tablet` for updates from SlateCAD. Both PLC examples and the welcome screen were checked in desktop Chromium. This build still needs confirmation in BlueStacks and on physical devices, including pen input, rotation and refresh rates. Xiaomi pen-specific squeeze and rotation gestures are not integrated. The main Open shortcut accepts files up to 128 MiB each. Large or complex drawings may exceed available memory.

## Release files

Use the APK for direct installation. The signed Android App Bundle targets API 36. The [play folder](play) contains a draft listing, a 512 × 512 icon, a 1024 × 500 feature graphic and three 1280 × 800 browser previews. Review these against the installed app before submitting to Google Play.

## Credits and licenses

The **Credits** option contains the creator credit and copyright notice for the original app design, branding and Android integration. The bundled editor, converter and original apartment drawings retain their respective notices.

## Project files

The Android shell embeds the [CADCraft web release](https://github.com/storytold/cadcraft/releases/tag/v0.22.1) in a local WebView. The original vendor files stay intact in the source tree. During packaging, [prepare-editor.mjs](scripts/prepare-editor.mjs) applies fixed-width display label changes to a separate copy of the pinned module. The app routes the Start tab and About menu to the host. It preserves format identifiers, built-in font and plotter keys, and the original license texts. On devices with lower limits, [editor.js](assets/tablet/editor.js) adjusts the [egui graphics device request](https://github.com/storytold/egui/blob/c81dc5608eb54a4c3ab3894ac1bc4401a1c1befe/crates/egui-wgpu/src/setup.rs) in memory before the editor starts. The build checks the original module against its SHA-256 digest. Revisit the adapter and digest when updating the engine.

The [sample plan](https://github.com/storytold/cadcraft/blob/v0.22.1/examples/apartment.dxf) is included under the project's dual license. CADCraft is copyright 2026 ArtCraft Team and the CADCraft contributors, licensed under MIT or Apache 2.0. See assets/cadcraft-web-0.22.1 for LICENSE-MIT, LICENSE-APACHE, NOTICE, ATTRIBUTION.md and HOSTING.md. Use **Help → Save legal notices** to save the notices in one text file. CAD Lite is an independent Android project.

To rebuild on Windows, run `build.ps1` with PowerShell 7, Node.js 22 or later, JDK 17, Android Build Tools 35.0.1 and the Android 36 platform JAR. Use `-JdkRoot`, `-BuildTools`, `-PlatformJar` and `-OutputFolder` to provide their paths. For a signed Android App Bundle, add `-Bundle` and point `-BundleTool` at the [official bundletool-all-1.18.3.jar](https://github.com/google/bundletool/releases/tag/1.18.3). The script verifies its digest, signs both packages and validates the bundle.

Keep the generated `.local-signing` folder private and use the same key for future updates. The source archive excludes signing keys and development tools. The included web application is prebuilt. Its Rust source is available at [tag v0.22.1](https://github.com/storytold/cadcraft/tree/v0.22.1).

### DWG converter

The Android build includes the precompiled converter. To regenerate it, run **dwg/build.ps1** with Python 3.12+, Node.js 22.12+, Rust 1.100.1 with the wasm32-unknown-unknown target, and wasm-bindgen CLI 0.2.130. This fetches pinned sources, compiles the WebAssembly module, collects third-party notices and generates the apartment DWG from CADCraft's sample DXF. The device runs each conversion in a dedicated Web Worker. No drawings are sent to a server.

The desktop process launcher is replaced at build time in the [craft-libs conversion layer](https://github.com/storytold/craft-libs/tree/85856141f16244b6487273426b6b72973bc1225c/crates/dwg). The separate [acadrust 0.6.9 library](https://github.com/storytold/acadrust/tree/468b9d8e317755209020d5d3f2f1c8a76210c47f) is unmodified and available under MPL 2.0. See [DWG licenses](assets/tablet/dwg/NOTICES.txt) for the source links and license texts.

