// =====================================================================
//  navigation.js  â€”  "Navigate To" dropdown
// ---------------------------------------------------------------------
//  Lists every loaded tileset and KML automatically. Picking one flies
//  the camera there and switches the legend:
//    3D tileset -> category legend,  KML -> that KML's style legend.
// =====================================================================

import { el } from "./utils.js";

export function createNavigation(viewer, adapters, kmlLayers, legend) {
    const select = el("select", "cv-control cv-nav");
    const targets = {};

    select.add(new Option("Navigate To...", ""));

    if (adapters.length) {
        const group = el("optgroup");
        group.label = "3D models";
        adapters.forEach((adapter, i) => {
            const value = `tileset:${i}`;
            targets[value] = { item: adapter.tileset, onSelect: () => legend.showCategories() };
            group.append(new Option(adapter.name, value));
        });
        select.append(group);
    }

    if (kmlLayers.length) {
        const group = el("optgroup");
        group.label = "KML";
        kmlLayers.forEach((layer, i) => {
            const value = `kml:${i}`;
            targets[value] = { item: layer.dataSource, onSelect: () => legend.showKml(layer) };
            group.append(new Option(layer.name, value));
        });
        select.append(group);
    }

    select.addEventListener("change", () => {
        const target = targets[select.value];
        if (!target) return;
        target.onSelect();
        viewer.flyTo(target.item, { duration: 2.0 });
    });

    viewer.container.append(select);
}
