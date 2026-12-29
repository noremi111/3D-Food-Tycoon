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

## v0.5 – Kitchen and city life
Fridge door opens automatically and closes after interaction; ingredients appear in the player's right hand. Grill displays browning patty, steam and a world-space seconds countdown; completed burger is visible and can be collected into the right hand. Both hands have a walking/reaching pose. Mobile city has four moving cars and six animated pedestrians; desktop six and ten respectively. New bank, cinema, supermarket and car rental are decorative facades, not interactive interiors. Sidewalk props include fenced tree beds, benches, hydrants and gutter drains. Static city meshes are instanced. Existing save format is unchanged. Animation and real-device validation pending.

## v0.7 – Town and takeaway visual pass
Warm lighting and coordinated palette, detailed house roofs and windows, storefront trim, four tree crown variations and size variation, instanced paving slabs and curbs, bins/planters/bollards, glazed snack-bar frontage and striped awning, menu boards, pendant lights, detailed counter and extractor, upgraded furniture. Existing footprints, save schema, gameplay and controls retained. Starter restaurant styling changes, not its dimensions. Contact shadows replace costly real-time shadow maps. Browser/runtime and device performance verification pending.

## v0.8 – Service layout and landscape
The counter is freestanding, with a work aisle between it and the kitchen equipment. Up to four guests queue FIFO; orders are taken at the counter. Guests with a reachable seat use the indoor grid route, otherwise they wait at the counter for takeaway. Finished burgers can be placed on or collected from the three-slot rack using Benutzen; preparation no longer requires a pending order. Stored burger count is saved. The queue, exit aisle and new fixtures are reserved against furniture placement; old furniture in conflicting positions is relocated to the nearest free space or its purchase price refunded if no space is available. Additional hills, distant buildings, open tunnel portals and blocked player boundary; cars travel into tunnels. Guest traffic remains simplified (no full crowd avoidance). Runtime and Android validation pending.
