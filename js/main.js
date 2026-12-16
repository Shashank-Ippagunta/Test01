// =====================================================================
//  main.js  â€”  starts the viewer and wires the modules together
// ---------------------------------------------------------------------
//  You should not need to edit this file to add data: use config.js.
// =====================================================================

import { CESIUM_ION_TOKEN, BASEMAP } from "./config.js";
import { onRefresh } from "./state.js";
import { reportMapping } from "./categories.js";
import { loadTilesets } from "./tilesets.js";
import { loadKmlDatasets } from "./kml.js";
import { createLegend } from "./legend.js";
import { createNavigation } from "./navigation.js";
import { createInspector } from "./inspector.js";

Cesium.Ion.defaultAccessToken = CESIUM_ION_TOKEN;

const baseLayer = BASEMAP === "osm"
    ? new Cesium.ImageryLayer(new Cesium.OpenStreetMapImageryProvider({ url: "https://tile.openstreetmap.org/" }))
    : Cesium.ImageryLayer.fromWorldImagery();

const viewer = new Cesium.Viewer("cesiumContainer", {
    animation: false,
    timeline: false,
    infoBox: false,            // replaced by inspector.js
    selectionIndicator: false,
    baseLayerPicker: false,
    geocoder: false,
    baseLayer
});

try {
    // Tilesets and KML load in parallel.
    const [adapters, kmlLayers] = await Promise.all([
        loadTilesets(viewer),
        loadKmlDatasets(viewer)
    ]);

    const legend = createLegend(viewer, adapters);
    createNavigation(viewer, adapters, kmlLayers, legend);
    createInspector(viewer, adapters, kmlLayers);

    onRefresh(() => reportMapping(adapters));
    reportMapping(adapters);
} catch (error) {
    console.error(error);
}
