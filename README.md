# Apex GP

An original 3D open-wheel racing game that runs in your web browser. No install needed: open `index.html` (or the GitHub Pages link) and play.

All teams, drivers, circuits, sponsors and music are made up for this game.

## Controllers

Works with the GameSir X5 Lite and any standard gamepad (Xbox, PlayStation, Switch Pro):

- RT or A: gas · LT or B: brake · left stick or D-pad ←→: steer
- RB: ERS boost · LB: DRS · X: box this lap · Y: camera · D-pad ↑↓: next tyre · Start: pause · Select: sound
- In menus the D-pad or stick moves the yellow highlight, A selects and B goes back
- Rumble on crashes, kerbs and wheelspin (on controllers and browsers that support it)

## Track Builder

- Draw your own circuit: drag corners, tap the road to add one, remove, smooth, resize, undo
- Pick the scenery, start from a shape or roll a random layout
- No length limit: from tiny loops to 50+ km monsters (try the Mega preset and press Bigger)
- Checks for tight corners and crossings; race it in any mode except the championship
- Hosts can race their own tracks online: the layout is sent to everyone in the room
- Delete tracks you no longer want

## Visuals

- Cinematic look on Medium/High: bloom, colour grading, vignette, lens fringe, film grain and speed blur
- Shader sky with sun glow and drifting clouds, ridged mountains with snow caps, layered trees
- Detailed asphalt, mown grass and kerb textures; carbon-fibre parts, lettered tyres and spoked wheels
- Rounded crowd and pit-crew figures with helmets and visors

## Super fast car

- In the Garage press ⚡ Super fast car for the Hyperion X (over 700 km/h), or switch any car to ⚡ HYPER mode

## Pit stops

- 17-person animated pit crew per team: jacks, wheel guns with sparks, tyre carriers, release sign
- Pit camera, live pit stop timer and "fastest stop" award; the crew also shows up in replays
- Faster stops (about 1.6 to 2.2 seconds) and a 100 km/h pit limiter

## Graphics

- Auto, Low, Medium and High graphics settings (Auto picks Low on phones)
- The game lowers its resolution automatically if frames slow down, so it stays smooth

## Play

If GitHub Pages is turned on for this repository, the game is at:
**https://kaibrianandrews-eng.github.io/apex-gp/**

To run it on your own computer, download the files and open `index.html` in a browser. It needs an internet connection the first time, to load the 3D library and fonts.

## What's in it

- **11 circuits:** forest, coast at sunset, city at night, desert, alpine lake, jungle, harbour at dusk, snowy winter pass, blossom park, a long high-speed prairie speedway with a tunnel, and a dead-straight 5 km tunnel sprint
- **Modes:** Grand Prix, Championship, Time trial (with a ghost car), Watch as a fan (grandstands, VIP seats and the 120 m Sky Seat) and a 17-lesson Driving School tutorial
- **Racing:** downforce-based handling, 8-speed gearbox, tyre wear and four compounds, pit stops with crews, DRS, ERS boost, sectors, lap delta and a speed trap
- **Garage:** design your own cars (livery, finish, up to 4 engines, turbos, 6 wheels, extra wings, underglow, engine sound) and keep several of them
- **NPC rivals:** add or delete computer drivers
- **Atmosphere:** race engineer, race control and commentary voices, crowds, flags, rain, a podium ceremony with fireworks, replays and a 30-second highlights reel, and an original synthesised soundtrack

## Controls

| Action | Keys | Phone |
|---|---|---|
| Throttle / brake | ↑ / ↓ or W / S (Space brakes) | GO / BRK buttons |
| Steer | ← → or A / D | ◀ ▶ buttons |
| ERS boost | Q or Shift | ERS |
| DRS | E | DRS |
| Pit this lap | B (1–4 picks the next tyre) | BOX button |
| Camera | C | CAM |
| Sound / music | M / N | |
| Pause | Esc or P | ❚❚ |

## Online multiplayer

Choose **Online multiplayer**, create a room and share the 6-digit code; friends pick **Join** and type it. The host picks the circuit, laps, weather and NPC drivers, then starts the race for everyone.

On GitHub Pages the game connects players directly, peer to peer (via the free PeerJS service), so it works in any modern browser with no sign-in. Some strict school or office networks block peer-to-peer connections.

## Files

- `index.html`: page, menus and HUD
- `game.js`: race logic, physics, AI, radio, replays, garage, multiplayer
- `tracks.js`: circuits, scenery, crowds, sponsors
- `cars.js`: car model
- `particles.js`: smoke, sparks, spray, fireworks
- `music.js`: generative soundtrack

Built with [three.js](https://threejs.org/) r128.
