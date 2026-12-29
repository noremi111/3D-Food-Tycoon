# 3D Food Tycoon

First-person restaurant management game. Start with a tiny takeaway and grow into a large restaurant. The kitchen is already equipped; furnish the guest area, prepare food, serve customers and reinvest profits.

## Development
Unity 6.3 LTS (6000.3.30f1) (Built-in Render Pipeline), C#, no external asset packages. First prototype is intended for desktop keyboard and mouse. Open the repository root in Unity Hub, open `Assets/Scenes/Diner.unity` and press Play. See `docs/GAME_DESIGN.md` for the intended progression and `docs/PLAYTEST.md` for the test checklist.

Prototype in development. No Unity runtime/build validation has been performed by the authoring agent. See commit history for implementation status.

## v0.2 Mobile WebGL
Touch controls and responsive landscape HUD added. Build from Unity via **Food Tycoon > Build Mobile WebGL**. See [Mobile WebGL guide](docs/WEBGL.md). Optional GitHub Actions workflow `Mobile WebGL build` is manually triggered and requires Unity license secrets. No compiled WebGL build or Android runtime test yet.

## v0.3 – Direct browser edition
Separate JavaScript/Three.js prototype in `docs/index.html` and `docs/game.js`. No Unity license or compilation is required for this edition. Enable GitHub Pages from main /docs once; see [browser setup](docs/BROWSER.md). Unity version target updated to 6.3 LTS; actual migration and build are not validated.
