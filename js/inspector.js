// =====================================================================
//  inspector.js  â€”  click to select; the info box
// ---------------------------------------------------------------------
//  3D objects: fields from INFO_PANEL in config.js, then shared
//  parameters, then all remaining properties (collapsible).
//  KML objects: dataset, legend row, folder, then ExtendedData (or the
//  description as text).
// =====================================================================

import { INFO_PANEL } from "./config.js";
import { state } from "./state.js";
import { sourceNameOf, classify } from "./categories.js";
import { refreshStyles } from "./tilesets.js";
import { findKmlLayer, highlightKmlEntity, clearKmlHighlight, describeKmlEntity } from "./kml.js";
import { el, normaliseName, isBlank, displayValue } from "./utils.js";

export function createInspector(viewer, adapters, kmlLayers) {
    const adapterByTileset = new Map(adapters.map(a => [a.tileset, a]));

    // ---- Panel ---------------------------------------------------------
    const panel = el("div", "cv-panel cv-info");
    const header = el("div", "cv-info-header");
    const title = el("span", "cv-info-title", "Select an object");
    const close = el("button", "cv-info-close", "Ã—");
    close.title = "Clear selection";
    const body = el("div", "cv-info-body");
    header.append(title, close);
    panel.append(header, body);
    viewer.container.append(panel);

    function showMessage(text) {
        title.textContent = text;
        body.replaceChildren();
    }

    function addRow(container, label, value, mono) {
        const row = el("div", "cv-row");
        row.append(
            el("div", "cv-label", label),
            el("div", "cv-value" + (mono ? " cv-mono" : ""), displayValue(value)));
        container.append(row);
    }

    function addSection(rows) {
        if (rows.length === 0) return;
        const section = el("div", "cv-section");
        rows.forEach(([label, value, mono]) => addRow(section, label, value, mono));
        body.append(section);
    }

    // ---- Selection -----------------------------------------------------
    function clearSelection() {
        const previous = state.selectedFeature;
        state.selectedFeature = null;
        if (previous) refreshStyles(adapters, [previous.tileset]);
        if (state.selectedEntity) {
            clearKmlHighlight();
            state.selectedEntity = null;
        }
    }

    close.addEventListener("click", () => {
        clearSelection();
        showMessage("Select an object");
    });

    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction(movement => {
        const picked = viewer.scene.pick(movement.position);
        clearSelection();

        if (picked && picked.tileset && typeof picked.getProperty === "function") {
            select3d(picked);
        } else if (picked && picked.id instanceof Cesium.Entity) {
            selectKml(picked.id);
        } else {
            showMessage("No object selected");
        }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // ---- 3D object -----------------------------------------------------
    function select3d(feature) {
        const adapter = adapterByTileset.get(feature.tileset);
        if (!adapter) {
            showMessage("No metadata");
            return;
        }
        state.selectedFeature = feature;
        refreshStyles(adapters, [feature.tileset]);

        const ctx = buildContext(adapter, feature);
        title.textContent = displayValue(INFO_PANEL.title(ctx)) || "Object";
        body.replaceChildren();

        INFO_PANEL.sections.forEach(fields => {
            const rows = [];
            fields.forEach(field => {
                let value = field.value ? field.value(ctx) : ctx.get(field.properties);
                if (isBlank(value)) return;
                if (field.format) value = field.format(value);
                rows.push([field.label, value, field.mono]);
            });
            addSection(rows);
        });

        const shared = [];
        (INFO_PANEL.sharedParameters || []).forEach(name => {
            const value = ctx.get([name]);
            if (!isBlank(value)) shared.push([name, value]);
        });
        if (shared.length) {
            body.append(el("div", "cv-subtitle", "Shared parameters"));
            addSection(shared);
        }

        if (INFO_PANEL.showAllProperties) addAllProperties(ctx);
    }

    // Everything the field definitions need about one object.
    function buildContext(adapter, feature) {
        let ids = [];
        try { ids = feature.getPropertyIds() || []; } catch (e) { ids = []; }
        const byNormalised = new Map(ids.map(id => [normaliseName(id), id]));
        const used = new Set();

        // Property value, with ids turned into names where a list exists.
        function raw(id) {
            let value;
            try { value = feature.getProperty(id); } catch (e) { return undefined; }
            const lookup = adapter.idLookups[id];
            if (lookup && lookup[String(value)] !== undefined) value = lookup[String(value)];
            return value;
        }

        function get(names) {
            for (const name of [].concat(names || [])) {
                const id = byNormalised.get(normaliseName(name));
                if (id === undefined) continue;
                const value = raw(id);
                if (!isBlank(value)) {
                    used.add(id);
                    return value;
                }
            }
            return undefined;
        }

        const sourceName = sourceNameOf(adapter, feature);
        if (adapter.classProperty) used.add(adapter.classProperty);

        return {
            feature, adapter, ids, used, raw, get,
            tilesetName: adapter.name,
            assetId: adapter.config.assetId,
            sourceSystem: adapter.sourceSystem,
            sourceName,
            className: classify(adapter, sourceName).name,
            get modelName() {
                return get(["model", "Model Name", "Document", "File Name", "Source File"]);
            }
        };
    }

    function addAllProperties(ctx) {
        const remaining = ctx.ids.filter(id => !ctx.used.has(id));
        if (remaining.length === 0) return;
        const details = el("details", "cv-details");
        details.append(el("summary", null, `All properties (${remaining.length})`));
        remaining.slice(0, INFO_PANEL.maxAllProperties).forEach(id => {
            addRow(details, id, ctx.raw(id));
        });
        if (remaining.length > INFO_PANEL.maxAllProperties) {
            addRow(details, "More", `${remaining.length - INFO_PANEL.maxAllProperties} properties not shown`);
        }
        body.append(details);
    }

    // ---- KML object ----------------------------------------------------
    function selectKml(entity) {
        const layer = findKmlLayer(kmlLayers, entity);
        if (!layer) {
            showMessage("No metadata");
            return;
        }
        state.selectedEntity = entity;
        highlightKmlEntity(entity);

        const info = describeKmlEntity(layer, entity);
        title.textContent = info.title;
        body.replaceChildren();
        addSection(info.rows.filter(([, v]) => !isBlank(v)));
        if (info.dataRows.length) {
            body.append(el("div", "cv-subtitle", "KML data"));
            addSection(info.dataRows);
        }
    }
}
