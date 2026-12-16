# Cesium Projects Viewer — structure and editing guide

## Files

```
index.html          Page shell: loads Cesium, viewer.css and js/main.js
css/viewer.css      Look of the dropdowns, legend and info box
js/config.js        ★ ALL project settings — the file you normally edit
js/main.js          Starts the viewer and wires the modules together
js/state.js         Shared selection/filter state + debounced refresh
js/utils.js         Small helpers (name matching, formatting)
js/categories.js    Works out each 3D object's standard class
js/tilesets.js      Loads 3D tilesets, colouring shader and style
js/kml.js           Loads KML/KMZ, style legend groups, KML highlight/info
js/legend.js        Legend panel + filter dropdown (3D or KML mode)
js/navigation.js    "Navigate To" dropdown
js/inspector.js     Click selection and the info box
```

How the modules connect:

```
config.js ──► tilesets.js ──► categories.js
          ──► kml.js
main.js ──► loads tilesets + KML in parallel
        ──► legend.js     (category legend ⇄ KML legend)
        ──► navigation.js (switches the legend)
        ──► inspector.js  (info box for 3D and KML)
state.js is shared by all of them.
```

The files are ES modules, so the page must be served over http(s), as it
is now. Opening index.html directly from disk will not work.

## Common edits (all in js/config.js)

**Add a 3D tileset:** add a line to `TILESETS`:

```js
{ name: "New Project", assetId: 1234567 },
{ name: "Sunk Model",  assetId: 2345678, targetHeight: -12 },
{ name: "Keep Materials", assetId: 3456789, colourByCategory: false },
```

It appears in "Navigate To", the colours and the legend automatically.

**Add a KML / KMZ:** add a line to `KML_DATASETS`:

```js
{ name: "Masterplan", assetId: 7654321 },
{ name: "Site boundary", url: "data/boundary.kml", clampToGround: true },
```

**Rename KML legend rows:** open the browser console (F12). Each KML
prints its style keys, e.g.

```
[KML legend] Oxagon
    "Polygon fill #ff000080 outline none"  ->  Plots (42)
```

Copy a key into `styleLabels`:

```js
{ name: "Oxagon", assetId: 6195061,
  styleLabels: { "Polygon fill #ff000080 outline none": "Residential plots" } }
```

KML legend rows are built from how objects look (geometry type and colour
or icon), because Cesium does not keep KML style names after loading.
Unlabelled rows take the name of the KML folder most of their objects are
in. For KMZ files with packaged icons, the icon keys change on every load,
so name those groups with KML folders rather than `styleLabels`.

**Change category colours or rules:** edit `STANDARD_CLASSES`. A source
category goes into the first class whose keyword appears in its name.
For a one-off fix use `CATEGORY_OVERRIDES`:

```js
export const CATEGORY_OVERRIDES = {
    "Saadiyat": { "OST_GenericModel": "Walls" }
};
```

The console prints `[Colour mapping]` for each tileset, showing which
source categories went into which class.

**Change the info box (3D):** edit `INFO_PANEL`.
- Each section is a group of lines, separated by a divider.
- A field lists `properties` to try (case, spaces and underscores ignored),
  or uses `value: ctx => ...` to combine values.
- Fields with no value on the clicked object are hidden.
- Add your Revit shared parameters to `sharedParameters` by name.
- Everything not already shown appears under "All properties".

Example: add a "Pour" line to the second section:

```js
{ label: "Pour", properties: ["Pour Number", "Pour_No"] },
```

**Info box (KML):** shows Dataset, Legend row, Folder path, then the
placemark's ExtendedData. If a placemark has no ExtendedData, its
description is shown as plain text instead.

## Behaviour

- Selecting a 3D model in "Navigate To" shows the category legend.
  Selecting a KML shows that KML's style legend. The filter dropdown
  follows the legend that is showing.
- Leaving a KML legend shows all of that KML's objects again.
- Clicking an object highlights it in white and fills the info box. The
  × button clears the selection.
- If one tileset or KML fails to load, the console names it and the
  others still load.

## Hooks for the 4D dashboard

`4D status` and `Schedule level` are read from model properties for now.
When the schedule is linked, change those fields to `value` functions that
look up the schedule by `ctx.get(["IfcGUID"])` or Revit Element ID. No
other file needs to change.
