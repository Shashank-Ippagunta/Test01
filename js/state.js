// =====================================================================
//  state.js  â€”  what the user has currently chosen, shared by all modules
// =====================================================================

export const state = {
    legendMode: "3d",        // "3d" = category legend, "kml" = KML style legend
    activeKml: null,         // the KML layer whose legend is shown
    selectedClass: "ALL",    // 3D category filter
    selectedKmlGroup: "ALL", // KML style filter (style key)
    selectedFeature: null,   // clicked 3D object
    selectedEntity: null     // clicked KML object
};

// New categories appear while tiles stream in. Modules call
// requestRefresh(); listeners (legend, console report) run once,
// 300 ms later, however many requests came in.
const listeners = [];
let timer;

export function onRefresh(listener) {
    listeners.push(listener);
}

export function requestRefresh() {
    if (timer !== undefined) return;
    timer = setTimeout(() => {
        timer = undefined;
        listeners.forEach(fn => fn());
    }, 300);
}
