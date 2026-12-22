# AP1000 plant simulator
Unit 1, Labrador, Pangasinan (concept site)

Open `index.html` in Chrome, Edge, Safari or Firefox. No server, install or internet connection is needed.

## Files
| Path | What it holds |
|---|---|
| `js/model.js` | Physics engine, controls, protection logic, alarms, faults |
| `js/data.js` | Equipment register, live values, exercises, glossary, sources |
| `js/pid.js` | Live P&ID and DCS drawing |
| `js/scene.js` | 3D plant (three.js) |
| `js/realism.js` | Weathered surfaces, reflections, turbine hall and containment interior |
| `js/operator.js` | People: walking, rounds, orders, ten shift tasks, speech clouds, drive mode |
| `js/hazard.js` | Earthquake, tsunami, typhoon, fire and external blast drills |
| `js/world.js` | Terrain, trees, sky and water |
| `js/site.js` | Roads, shore and hazard effects |
| `js/guards.js` | Security guards |
| `js/raid.js` | Opening raid scene: 26 intruders in two red pickups and a helicopter against the six guards. For show only, it never changes the plant model |
| `js/sound.js` | All sound, made in the browser from the live plant values. No audio files |
| `js/info.js` | Info popups and the tour |
| `js/control.js` | 3D control room with live screens and working controls |
| `js/detail.js`, `js/equip.js` | Pipe joints, valves, conduit, machine fittings; PPE, firefighting gear, comfort rooms |
| `js/game.js` | Shift game: events, decisions, salaries, overtime, levels |
| `js/narrator.js` | Camera moves, outlines and captions that show what a change did; steam jets |
| `js/yard.js` | 500 kV switchyard, nameplates, geometry batching |
| `js/ui.js`, `css/` | Views, layout (`style.css`) and look (`theme.css`) |
| `tests/` | `node tests/model.test.js` (about 3 minutes), `node tests/exercises.test.js` |

## People
Names, roles, lines and monthly salaries are in `SHIFT`, `js/operator.js`. The site name is in `SITE`, `js/data.js`.
- Click anyone in the 3D view, or their name tag, to talk to them. The card lets you walk them around: W A S D or arrows, Shift to run, click the floor to walk there, E to act, V for first person.
- **Shift tasks** are done by the person you have selected.
- **Play shift** starts the timed game. Pay and events are in `js/game.js`.

## Sea water
The Turbine page sets the sea water temperature. It moves condenser pressure, MW and efficiency. The Labrador default (30 °C, assumed) and the condenser values are in `SEA`, `js/model.js`.

## World and security
`js/world.js` makes the terrain, fields, trees, sky and water. `js/guards.js` holds the six guards, their patrols and their lines. Everyone in the plant is about 1.8 m tall.

## Info mode
With a mouse, rest on any button. On a phone, press Info, then tap any control. Each popup has the engineering answer and an "Explain like I'm 15" version. The text is in `js/info.js`.

## Limits
Training model only. Not for safety analysis, licensing, design or real operation. See the Model basis view for sources and simplifications. Not affiliated with Westinghouse. three.js is included under the MIT licence, IBM Plex fonts under the SIL Open Font License.

## Developer
Developed by Engr. Franz Xyrlo Tobias, PEE

## Phones and tablets
`css/mobile.css` holds the iPhone, Android and iPad layouts. One finger turns the view, two fingers zoom and move it.
