// =====================================================================
//  kml.js  â€”  loads KML/KMZ datasets, builds their style legend,
//             highlights and describes clicked KML objects
// ---------------------------------------------------------------------
//  Cesium does not keep the KML <Style> names after loading, so objects
//  are grouped by how they look (geometry type + colours / icon). Each
//  group is one legend row. Rows are named, in order of preference, by:
//    1. styleLabels in config.js (keys are printed in the console)
//    2. the KML folder most of the group's objects sit in
//    3. "Polygon style 1", "Line style 2", ...
// =====================================================================

import { KML_DATASETS, COLOURING } from "./config.js";
import { htmlToText, isBlank } from "./utils.js";

const now = () => Cesium.JulianDate.now();

function propValue(property, time) {
    if (property === undefined || property === null) return undefined;
    return typeof property.getValue === "function" ? property.getValue(time) : property;
}

function materialColor(material, time) {
    if (!material) return undefined;
    if (material.color !== undefined) return propValue(material.color, time);
    const value = propValue(material, time);
    return value && value.color;
}

function hex(color) {
    return color ? color.toCssHexString() : "none";
}

function imageUrl(image) {
    if (typeof image === "string") return image;
    if (image && typeof image.url === "string") return image.url;
    return "";
}

// ---- Loading ---------------------------------------------------------

// Loads every KML in config.js. Returns one "layer" per dataset:
// { name, config, dataSource, groups, groupOfEntity, originalShow }
export async function loadKmlDatasets(viewer) {
    const results = await Promise.allSettled(KML_DATASETS.map(async config => {
        const source = config.url ? config.url : await Cesium.IonResource.fromAssetId(config.assetId);
        const dataSource = await Cesium.KmlDataSource.load(source, {
            camera: viewer.scene.camera,
            canvas: viewer.scene.canvas,
            clampToGround: !!config.clampToGround
        });
        await viewer.dataSources.add(dataSource);
        return buildLayer(config, dataSource);
    }));

    const layers = [];
    results.forEach((result, i) => {
        if (result.status === "rejected") {
            console.error(`[KML] "${KML_DATASETS[i].name}" failed to load`, result.reason);
        } else {
            layers.push(result.value);
            reportLegend(result.value);
        }
    });
    return layers;
}

// ---- Style groups (legend rows) --------------------------------------

// Describes how an entity looks. Folders and label-only entities return
// undefined and are left out of the legend.
function appearanceOf(entity, time) {
    if (entity.polygon) {
        const p = entity.polygon;
        const fill = propValue(p.fill, time) !== false ? materialColor(p.material, time) : undefined;
        const outline = propValue(p.outline, time) ? propValue(p.outlineColor, time) : undefined;
        return { kind: "Polygon", color: fill || outline, key: `Polygon fill ${hex(fill)} outline ${hex(outline)}` };
    }
    if (entity.polyline) {
        const c = materialColor(entity.polyline.material, time);
        return { kind: "Line", color: c, key: `Line ${hex(c)}` };
    }
    if (entity.billboard) {
        const url = imageUrl(propValue(entity.billboard.image, time));
        const file = url.startsWith("blob:") ? url : url.split("/").pop();
        const tint = propValue(entity.billboard.color, time);
        const tintKey = tint && !tint.equals(Cesium.Color.WHITE) ? ` ${hex(tint)}` : "";
        return { kind: "Icon", image: url, color: tint, key: `Icon ${file}${tintKey}` };
    }
    if (entity.point) {
        const c = propValue(entity.point.color, time);
        return { kind: "Point", color: c, key: `Point ${hex(c)}` };
    }
    if (entity.model) {
        return { kind: "Model", key: "Model" };
    }
    return undefined;
}

function mostCommon(values) {
    const counts = {};
    let best, bestCount = 0;
    values.forEach(v => {
        if (isBlank(v)) return;
        counts[v] = (counts[v] || 0) + 1;
        if (counts[v] > bestCount) { best = v; bestCount = counts[v]; }
    });
    return best;
}

function buildLayer(config, dataSource) {
    const time = now();
    const byKey = new Map();
    const groupOfEntity = new Map();
    const originalShow = new Map();

    dataSource.entities.values.forEach(entity => {
        const look = appearanceOf(entity, time);
        if (!look) return;
        let group = byKey.get(look.key);
        if (!group) {
            group = { ...look, entities: [] };
            byKey.set(look.key, group);
        }
        group.entities.push(entity);
        groupOfEntity.set(entity, group);
        originalShow.set(entity, entity.show);
    });

    const labels = config.styleLabels || {};
    const used = new Set();
    const kindCount = {};
    const groups = [...byKey.values()];
    groups.forEach(group => {
        kindCount[group.kind] = (kindCount[group.kind] || 0) + 1;
        let label = labels[group.key] ||
            mostCommon(group.entities.map(e => e.parent && e.parent.name)) ||
            `${group.kind} style ${kindCount[group.kind]}`;
        if (used.has(label)) label = `${label} (${group.kind}, ${hex(group.color)})`;
        used.add(label);
        group.label = label;
    });
    groups.sort((a, b) => a.label.localeCompare(b.label));

    return { name: config.name, config, dataSource, groups, groupOfEntity, originalShow };
}

// Prints the style keys so they can be copied into styleLabels.
function reportLegend(layer) {
    const lines = layer.groups.map(g =>
        `    "${g.key}"  ->  ${g.label} (${g.entities.length})`);
    console.log(`[KML legend] ${layer.name}\n` + lines.join("\n"));
}

// ---- Filter -----------------------------------------------------------

// Shows only the objects of one style group ("ALL" = everything).
export function applyKmlFilter(layer, groupKey) {
    if (!layer) return;
    layer.groups.forEach(group => {
        const visible = groupKey === "ALL" || group.key === groupKey;
        group.entities.forEach(entity => {
            entity.show = layer.originalShow.get(entity) !== false && visible;
        });
    });
}

// ---- Picking and highlight -------------------------------------------

// Which KML layer does a clicked entity belong to?
export function findKmlLayer(layers, entity) {
    return layers.find(layer => layer.dataSource.entities.contains(entity));
}

let highlighted = null;

export function highlightKmlEntity(entity) {
    clearKmlHighlight();
    const c = Cesium.Color.fromCssColorString(COLOURING.selectedColor);
    const saved = {};
    if (entity.polygon) {
        saved.polygonMaterial = entity.polygon.material;
        entity.polygon.material = new Cesium.ColorMaterialProperty(c.withAlpha(0.85));
    }
    if (entity.polyline) {
        saved.polylineMaterial = entity.polyline.material;
        entity.polyline.material = new Cesium.ColorMaterialProperty(c);
    }
    if (entity.point) {
        saved.pointColor = entity.point.color;
        entity.point.color = new Cesium.ConstantProperty(c);
    }
    if (entity.billboard) {
        saved.billboardScale = entity.billboard.scale;
        const scale = propValue(saved.billboardScale, now()) ?? 1.0;
        entity.billboard.scale = new Cesium.ConstantProperty(scale * 1.4);
    }
    highlighted = { entity, saved };
}

export function clearKmlHighlight() {
    if (!highlighted) return;
    const { entity, saved } = highlighted;
    if ("polygonMaterial" in saved) entity.polygon.material = saved.polygonMaterial;
    if ("polylineMaterial" in saved) entity.polyline.material = saved.polylineMaterial;
    if ("pointColor" in saved) entity.point.color = saved.pointColor;
    if ("billboardScale" in saved) entity.billboard.scale = saved.billboardScale;
    highlighted = null;
}

// ---- Info box content --------------------------------------------------

// Returns { title, rows: [[label, value]], dataRows: [[label, value]] }
// dataRows = the placemark's ExtendedData, or its description as text
// when it has no ExtendedData.
export function describeKmlEntity(layer, entity) {
    const time = now();
    const group = layer.groupOfEntity.get(entity);

    const folders = [];
    for (let p = entity.parent; p; p = p.parent) {
        if (!isBlank(p.name)) folders.unshift(p.name);
    }

    const rows = [
        ["Dataset", layer.name],
        ["Legend", group ? group.label : ""],
        ["Folder", folders.join(" â€º ")]
    ];

    const dataRows = [];
    const extended = entity.kml && entity.kml.extendedData;
    if (extended && Object.keys(extended).length > 0) {
        Object.entries(extended).forEach(([key, item]) => {
            dataRows.push([(item && item.displayName) || key, item ? item.value : ""]);
        });
    } else {
        const text = htmlToText(propValue(entity.description, time));
        if (text) dataRows.push(["Description", text]);
    }

    return { title: entity.name || "KML object", rows, dataRows };
}
