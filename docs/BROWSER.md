# Browser edition
This is a separate native JavaScript/Three.js WebGL prototype, not a Unity export. The Unity C# project remains in the repository and now targets Unity 6.3 (6000.3.30f1); migration/build has not been run.
## Publish
In GitHub Settings > Pages, choose Deploy from a branch, main, /docs, Save. The expected URL is https://noremi111.github.io/3D-Food-Tycoon/ . Pages must be enabled once by a repository administrator. Subsequent commits to docs update the website. Three.js 0.160.1 is loaded from jsDelivr; a network connection and WebGL support are required.
## Controls
Android landscape: left joystick, swipe right side to turn/look, furniture buttons, Benutzen/Platzieren and Ausbau. Desktop: click scene to capture mouse, WASD, E, 1–3, U, Esc.
## Loop
Aim at floor and place table and nearby chair. Take guest order, collect ingredients for 5 euros at fridge, grill for 5 seconds, collect burger and serve for 35 euros. Decorations speed arrivals. Four expansion stages. Save cash, furniture, tier and served count locally (not transient orders). Reset clears local progress. Guest models/pathing are simplified; assets are procedural.
## Validation
JavaScript syntax parsed without executing. Browser smoke workflow checks startup and UI selection in headless Chromium; Android device testing still required.
