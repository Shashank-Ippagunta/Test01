// =====================================================================
//  legend.js  â€”  the legend panel and the filter dropdown
// ---------------------------------------------------------------------
//  Two modes, switched from navigation.js:
//    "3d"  â€” standard category classes across all tilesets
//    "kml" â€” style groups of the KML picked in "Navigate To"
//  The filter dropdown always matches the legend that is showing.
// =====================================================================

import { state, onRefresh } from "./state.js";
import { classesInUse, otherClass } from "./categories.js";
import { refreshStyles } from "./tilesets.js";
import { applyKmlFilter } from "./kml.js";
import { el } from "./utils.js";

export function createLegend(viewer, adapters) {
    const filter = el("select", "cv-control cv-filter");
    const panel = el("div", "cv-panel cv-legend");
    viewer.container.append(filter, panel);

    filter.addEventListener("change", () => {
        if (state.legendMode === "kml") {
            state.selectedKmlGroup = filter.value;
            applyKmlFilter(state.activeKml, filter.value);
        } else {
            state.selectedClass = filter.value;
            refreshStyles(adapters);
        }
        render();
    });

    function setOptions(options, value) {
        filter.replaceChildren(...options.map(([text, v]) => new Option(text, v)));
        filter.value = value;
        if (filter.value !== value) filter.value = "ALL";
    }

    function addRow(swatch, label) {
        const row = el("div", "cv-legend-row");
        row.append(swatch, el("span", "cv-legend-label", label));
        panel.append(row);
    }

    function colourSwatch(color, kind) {
        const s = el("span", "cv-swatch" + (kind === "Line" ? " cv-swatch-line" : ""));
        s.style.background = color ? color.withAlpha(1.0).toCssColorString() : "transparent";
        return s;
    }

    function render3d() {
        panel.append(el("div", "cv-legend-title", "Category Legend"));
        const entries = classesInUse(adapters);
        if (entries.length === 0) panel.append(el("div", "cv-muted", "No categories found yet"));
        entries.forEach(({ cls, count }) => {
            if (state.selectedClass !== "ALL" && cls.name !== state.selectedClass) return;
            addRow(colourSwatch(cls.color),
                cls === otherClass ? `Other categories (${count})` : cls.name);
        });
        setOptions(
            [["All Categories", "ALL"], ...entries.map(e => [e.cls.name, e.cls.name])],
            state.selectedClass);
    }

    function renderKml(layer) {
        panel.append(el("div", "cv-legend-title", `KML Legend â€“ ${layer.name}`));
        if (layer.groups.length === 0) panel.append(el("div", "cv-muted", "No styled objects"));
        layer.groups.forEach(group => {
            if (state.selectedKmlGroup !== "ALL" && group.key !== state.selectedKmlGroup) return;
            let swatch;
            if (group.image) {
                swatch = el("img", "cv-swatch cv-swatch-icon");
                swatch.src = group.image;
                swatch.alt = "";
            } else {
                swatch = colourSwatch(group.color, group.kind);
            }
            addRow(swatch, `${group.label} (${group.entities.length})`);
        });
        setOptions(
            [["All Styles", "ALL"], ...layer.groups.map(g => [g.label, g.key])],
            state.selectedKmlGroup);
    }

    function render() {
        panel.replaceChildren();
        if (state.legendMode === "kml" && state.activeKml) renderKml(state.activeKml);
        else render3d();
    }

    // Leaving a KML legend shows all of that KML again, so nothing stays
    // hidden without a filter to bring it back.
    function resetKmlFilter() {
        if (state.activeKml) applyKmlFilter(state.activeKml, "ALL");
        state.selectedKmlGroup = "ALL";
    }

    function showCategories() {
        resetKmlFilter();
        state.legendMode = "3d";
        state.activeKml = null;
        render();
    }

    function showKml(layer) {
        if (state.activeKml !== layer) resetKmlFilter();
        state.legendMode = "kml";
        state.activeKml = layer;
        render();
    }

    onRefresh(render);
    render();
    return { render, showCategories, showKml };
}
