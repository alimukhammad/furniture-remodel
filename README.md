# Kitchen planner

A web app for planning a kitchen with real measurements, in 3D and from above. It runs entirely in the browser: no account, server or build step.

![The demo kitchen in 3D, with the panel for adding units on the right](docs/planner.png)

## What it does

- **Demo and your own room.** Try the demo kitchen, then enter your wall lengths and ceiling height to start with an empty room of that size.
- **3D and plan view.** Turn, zoom, slide, jump to set views or walk around inside at eye level.
- **Units.** Ten categories of kitchen units and a living room category. Change size, fronts, number of drawers and doors, handles and colour.
- **Appliance questions.** Enter the real sizes of your fridge, cooker, sink and more.
- **Marks.** Water, drain, gas, power, sockets, switches, vents, windows and doors, plus kitchen and living room zones.
- **Fit check.** Warns about overlaps, walls, the ceiling beam, covered windows and blocked space by the fridge.
- **Prices.** Prices per unit and your own costs, with sums, percentages and formulas.
- **Saved designs.** Keep several versions, and download a design file to back one up or move it to another device.

It can be installed from the browser menu and works offline after the first visit.

## Run it

```sh
npm start
```

Then open http://localhost:8080. Any static file server works too. Opening `index.html` directly also works, but without offline support.

## Put it online with GitHub Pages

1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Choose `main` and `/ (root)`, then **Save**.

The site will be public. For a private repository, GitHub Pages needs a paid plan.

## Starting a room

The planner opens with a demo kitchen that can be tried and changed freely. **Create your own room** opens a short form, and once every required measurement is filled in it shows an empty room of that size.

There are three room shapes: straight walls, one step or column, and several steps. Steps always start from the left wall, so a room with its step on the right has to be entered mirrored. Shapes are listed in `SHAPES` in `js/data.js`. The demo kitchen is built by `layout` in the same file.

A new room can also be started with **Start new room** at the top, and **Undo** brings the previous design back.

## Files

| File                                                                  | Contents                                           |
| --------------------------------------------------------------------- | -------------------------------------------------- |
| `js/platform.js`                                                      | Saved designs and downloads, using browser storage |
| `js/data.js`                                                          | Unit catalogue, room, marks, starting layout, undo |
| `js/geometry.js`                                                      | Fit checks, snapping, finding a free place         |
| `js/scene.js`                                                         | 3D models and drawing                              |
| `js/camera.js`                                                        | 3D movement, touch, mouse and keyboard             |
| `js/plan.js`                                                          | Plan view                                          |
| `js/panel.js`, `prices.js`, `marks.js`, `appliances.js`, `designs.js` | One file for each part of the side panel           |
| `js/setup.js`                                                         | Room measurements at the start                     |
| `js/app.js`                                                           | Buttons, fields and start-up                       |
| `sw.js`                                                               | Offline support                                    |

The scripts are plain files that share one scope, so their order in `index.html` matters. A new file also needs a line in `sw.js`.

## Test

```sh
npm install
npx playwright install chromium
npm test
```

## Good to know

Designs are stored in one browser on one device. Clearing the browser's data removes them, so download a design file as a backup.

Measure everything again before you order cabinets.

## Included libraries

[three.js](https://threejs.org) (MIT) and the [Onest](https://fonts.google.com/specimen/Onest) typeface (SIL Open Font License). Their licences are in `vendor/`.
