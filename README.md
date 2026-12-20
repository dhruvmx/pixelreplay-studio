# PixelReplay
[Open the live studio](https://dhruvmx.github.io/pixelreplay-studio/) · Script Wars 2026 · Task 02

Paint with a pointer or focus the grid and use the arrow keys and space. Load the rocket for a 16-stroke demonstration. Try changing speed during replay, stopping early, or undoing several rows and painting a different ending.

| Completed sample | Mid-replay |
|---|---|
| ![Rocket on the 16 by 16 grid](before.jpg) | ![Rocket partially rendered with edits locked](after.jpg) |

## What does a five-cell drag store?

One array goes onto undoStack. Each entry is [cell index, original colour, final colour]. Dragging right from the top left and back with the default red pen on white produces

    [[0,"#ffffff","#fa624a"], [1,"#ffffff","#fa624a"],
     [2,"#ffffff","#fa624a"], [3,"#ffffff","#fa624a"],
     [4,"#ffffff","#fa624a"]]

paint checks stroke.has(i) before inserting into the Map. A second visit keeps the first original colour. finish filters unchanged cells, saves the whole array and resets redoStack only if something changed. move restores column 1 on undo and column 2 on redo. Pointer capture and lostpointercapture handle releases outside the grid. Fill uses four neighbours with no row wrapping.

## What changes during playback?

The active undoStack is the timeline. The redo branch stays out of the animation. Replay starts with a white frame array. schedule reads one stroke at a time, waiting 360, 180 or 90 ms. A speed change cancels the pending timeout and schedules the next stroke at the new rate without resetting index. Clear is disabled and batch also guards against playback. Stop cancels the timer and restores the live board. Reload restores both history stacks and the actual drawing.

## Checks and credits

Run node tests.cjs with Node 24 for a lightweight simulated DOM and timer test. Refresh the live page after loading the sample to verify persistence. No dependencies or build step. OpenAI Codex implemented and tested the studio and drafted this documentation. The rocket is an original row pattern. The browser stores the drawing locally and reports storage limits.
