# DGX Agent Orbs

A browser component for showing what an agent is doing. When an agent needs a person to approve its work, the moving strands settle into an amber pause symbol. Approval can then advance the same figure into motion again.

[Open the interactive demo](https://htmlpreview.github.io/?https://github.com/dam1rgt3/dgx-agent-orbs/blob/97340b95d10b33791fc87dcd93d28bbefca13e48/DGX%20Agent%20Orbs.html). Select any of the seven states or click **Run sponsor demo**. The example finds a fictional flying club, drafts an introduction, and waits for **Approve campaign**. Delivery is simulated. For offline use, [download the project ZIP](https://github.com/dam1rgt3/dgx-agent-orbs/archive/refs/heads/main.zip), extract it, and open **DGX Agent Orbs.html**.

## Add an orb

Copy `dgx-orb.js` to your project. Load it once and place the custom element wherever you show agent status.

```html
<script src="./dgx-orb.js" defer></script>
<dgx-orb id="research" state="searching"></dgx-orb>
```

```js
const orb = document.querySelector("#research");
orb.state = "awaiting-approval";
// In your application's approval handler
orb.state = "sending";
```

| State | Shape and motion |
| --- | --- |
| `idle` | A slowly turning woven sphere |
| `searching` | A rotating scan ring around a moving shell |
| `drafting` | A ribbon winds into place |
| `awaiting-approval` | Two amber bars in a stationary ring |
| `sending` | Blue strands stream toward a point |
| `complete` | A green check inside a ring |
| `error` | A coral cross and an interrupted ring |

Each state change starts from the figure currently on screen, so a second event can interrupt an unfinished transition. The library uses Canvas 2D, has no runtime dependencies, and works with plain HTML. All visible, moving orbs share one animation loop. Settled approval, completion, and error states stop drawing. Offscreen orbs and background tabs suspend rendering.

Set the element's CSS width and height to change its size. The default is 3rem. The colors are designed for a dark background. Set `paused` for a still illustration or set the `paused` JavaScript property to a boolean. The component honors the browser's reduced-motion preference.

The orb exposes its state as an accessible image label. When a visible label already announces that status, add `aria-hidden="true"` to the element. The host application controls event announcements and the actual approval or delivery logic.

## Portable studio

```sh
python build_standalone.py
```

Open the resulting **DGX Agent Orbs.html** or share that single file. The clip-and-paste embed still expects the component file in the receiving project.

The particle geometry and animation code were written for DGX Agent Orbs. Released under the [MIT license](LICENSE).

## Run the browser checks

```sh
python -m pip install playwright
python -m playwright install chromium
python -m unittest discover -s tests
```

The tests cover the human approval step, distinguishable states, reduced motion, accessible labels, and the single-file build. Set `ORB_BROWSER` to use an existing Chromium executable.
