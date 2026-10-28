# Player Feature (`src/features/player`)

## Purpose
Provides the 10-foot TV video playback experience with multi-engine switching (HLS.js, mpegts.js, and native HTML5), fast remote zapping, app-level direct number entry (shared shell host), OSD overlays, and nerd stats.

## Components
- `PlayerView`: Main player screen supporting Up/Down channel zapping, direct digit entry, and error recovery.
- `PlayerControlsOverlay`: OSD for play/pause, aspect ratio, audio/subtitle tracks, PiP, and fullscreen. Also carries the wall clock (12/24-hour from Settings → Appearance, ADR 039) in the overscan-safe top-right corner; it exists only while this overlay is visible, so it never shows over a playing channel.
- `NowNextBanner`: Auto-hiding info banner with current/next program schedule and progress indicator.
- `MiniChannelOverlay`: Slide-in drawer for browsing channels during playback without leaving the video.
- `NerdStatsOverlay`: Technical diagnostics (bitrate, resolution, buffer length, dropped frames).
