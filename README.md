# SlateCAD for Xiaomi Pad 8 Pro

Android tablet preview 0.1 · Based on CADCraft 0.22.1

[Download the Android APK](https://github.com/Bhadru017/SlateCAD/releases/download/v0.1.0/SlateCAD-Tablet-0.1.apk) · [Release notes and checksum](https://github.com/Bhadru017/SlateCAD/releases/tag/v0.1.0)

The APK is an offline preview for stylus drafting with DXF files. It has not yet been run on an Android device. The desktop DWG reader and writer are unavailable in this build.

## Install and open

1. Copy SlateCAD-Tablet-0.1.apk to the tablet. Open the file in the tablet's file manager and choose Install. If prompted, allow installation from that file manager for this installation.
2. Pair your stylus, turn the tablet to landscape and launch SlateCAD. The editor is packaged locally and does not need an account or an internet connection.
3. Choose **Sample plan** to explore a furnished apartment. **Fit** frames the drawing. Choose **New drawing** for a blank metric drawing, or **Open DXF** for your own file.

## Draft with the stylus

- **Pen** starts on. Pick points, select objects and operate the editor's menus with the stylus. Drag a finger to pan. Spread or pinch two fingers to zoom. Single finger taps are ignored inside the editor in Pen mode.
- If the stylus behaves like a finger, turn **Pen** off to enable touch drawing. **Pan** switches the pen to navigation until you tap Pan again. A connected mouse and keyboard can also be used.
- Swipe the bottom strip to see drawing and editing tools. Tap **…** for more. **Enter** finishes a command and **Esc** cancels it. The original editor also has layers, snaps, properties, dimensions and a command line.
- For a 100 mm horizontal line in a new metric drawing, choose **Line**, tap **Input**, enter `0,0` and tap **Enter** on the keypad. Tap **Input** again, enter `@100,0`, and tap the keypad's **Enter**. Tap **Enter** on the lower toolbar to finish. Tap **Fit**. Use **ABC** to type text or commands.

## Save and transfer

Tap **Save DXF**, choose the folder and name in Android, then wait for the save confirmation. Saving creates a copy. The name shown inside the editor can differ from the final Android file name. If you cancel or Android cannot finish writing, tap **Pending** and choose the copy to save again. Pending files are private to the app and are removed if you uninstall it or clear its storage. Unsaved drawing changes are held in memory. Save before closing or switching away.

Tap the upper left **SlateCAD** menu to export a PDF, PNG or SVG. To edit a DWG from your computer, use **Save As** in the desktop app to make a separate DXF first. The supplied web editor cannot open or write DWG even where the original desktop menus still show it. Check the exported drawing on your computer before replacing an original.

## Compatibility

This is a locally signed prototype. It has been built for Android 9 or later with an up-to-date Android System WebView and WebGL 2. It has not been run on a physical tablet or emulator. The actual pen, touch, drawing exchange, performance and graphics support still need device confirmation. Xiaomi pen-specific squeeze and rotation gestures are not integrated. The main Open shortcut accepts files up to 128 MiB each. Large or complex drawings may need more memory than the editor can use. If startup fails, use **Try another graphics mode** or update Android System WebView.

## Project files and licenses

The Android shell and tablet controls load the official unmodified [CADCraft web release](https://github.com/storytold/cadcraft/releases/tag/v0.22.1) in a local WebView. It uses the supported same-origin embedding interface. Its [sample plan](https://github.com/storytold/cadcraft/blob/v0.22.1/examples/apartment.dxf) is included under the project's dual license. CADCraft is copyright 2026 ArtCraft Team and the CADCraft contributors, licensed under MIT or Apache 2.0. See assets/cadcraft-web-0.22.1 for LICENSE-MIT, LICENSE-APACHE, NOTICE, ATTRIBUTION.md and HOSTING.md. The app's Help menu also opens these notices. This is an independent host for the official editor. It is not an official Android release.

To rebuild on Windows, run build.ps1 with PowerShell 7, a JDK 17, Android Build Tools 35.0.1 and the Android 35 platform JAR. Use -JdkRoot, -BuildTools, -PlatformJar and -OutputFolder to provide their paths. Keep the generated .local-signing folder private and use the same key for future updates. The source bundle excludes signing keys and development tools. The included web application is prebuilt. Its Rust source is available at [tag v0.22.1](https://github.com/storytold/cadcraft/tree/v0.22.1).

