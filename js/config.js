// =====================================================================
//  config.js  â€”  THE ONLY FILE YOU NORMALLY NEED TO EDIT
// ---------------------------------------------------------------------
//  Everything project-specific lives here: the Cesium ion token, the
//  3D tilesets, the KML datasets, the standard category classes and
//  the info box fields. The other modules read these settings and
//  contain no project names or asset IDs.
// =====================================================================

import { joinParts, formatVolume } from "./utils.js";

// ---------------------------------------------------------------------
// 1. CESIUM ION TOKEN
// ---------------------------------------------------------------------
// This token is visible to anyone who opens the page. In your Cesium ion
// account (Access Tokens), limit it to the assets below and to the
// URL(s) where this viewer is hosted.
export const CESIUM_ION_TOKEN =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJub25jZSI6ImIwdWROWW1EN2FhWEs1em4iLCJqdGkiOiJiMzE5MjQ2MC02OTkxLTRlOTctOTU2OS0wYTE3ZDQ2Y2E1YTQiLCJpZCI6MTg1MzUyLCJzdWIiOiJTaGFzaGFuay1JcHBhZ3VudGEiLCJpc3MiOiJodHRwczovL2FwaS5jZXNpdW0uY29tIiwiYXVkIjoiQWNjZXNzIHRva2VuIiwiaWF0IjoxNzk2OTEzMjg3fQ.ZAwUUkGZJwM517vEkCipBwTr9F6mYxuleXA5JVakno8";

// ---------------------------------------------------------------------
// 2. BASE MAP
// ---------------------------------------------------------------------
// "world" = Cesium World Imagery (needs the ion token)
// "osm"   = OpenStreetMap tiles
export const BASEMAP = "world";

// ---------------------------------------------------------------------
// 3. 3D TILESETS  â€”  add one line per model
// ---------------------------------------------------------------------
// Required:
//   name              Label in the "Navigate To" list and the info box.
//   assetId  OR url   Cesium ion asset ID, or a URL to a tileset.json.
// Optional:
//   colourByCategory  false = keep the model's own materials (default true).
//   targetHeight      Moves the model so its origin sits at this height (m).
//   classProperty     Name of the property holding the category, if
//                     auto-detection picks the wrong one.
//   sourceSystem      Shown in the info box, e.g. "Category: Floors and
//                     Slabs (Revit: Floors)". Default "Revit".
//   maximumScreenSpaceError   Detail vs speed (default in PERFORMANCE).
export const TILESETS = [
    { name: "Saadiyat", assetId: 6246644 },
    { name: "Fountain", assetId: 6246535 },
    { name: "Diriyah",  assetId: 6216139, targetHeight: -18 },
    { name: "NISI",     assetId: 6247704 }
];

// ---------------------------------------------------------------------
// 4. KML DATASETS  â€”  add one line per KML / KMZ
// ---------------------------------------------------------------------
// Required:
//   name              Label in the "Navigate To" list and the legend.
//   assetId  OR url   Cesium ion asset ID, or a URL to a .kml / .kmz file.
// Optional:
//   clampToGround     true = drape polygons/lines on the terrain.
//   styleLabels       Rename legend rows. Keys are the style keys printed
//                     in the browser console ("[KML legend] ..."), e.g.
//                     { "Polygon fill #ff000080 outline none": "Plot boundary" }
export const KML_DATASETS = [
    { name: "Oxagon", assetId: 6195061, styleLabels: {} },
    { name: "Saadiyat", assetId: 6262313, styleLabels:{}}
];

// ---------------------------------------------------------------------
// 5. STANDARD CATEGORY CLASSES (3D colouring)
// ---------------------------------------------------------------------
// Each source category (e.g. "OST_Walls", "IfcWallStandardCase") is put
// in the first class whose keyword appears in its name. Order matters.
export const STANDARD_CLASSES = [
    { name: "Walls",              color: "red",     keywords: ["wall"] },
    { name: "Floors and Slabs",   color: "orange",  keywords: ["floor", "flor", "slab"] },
    { name: "Columns",            color: "cyan",    keywords: ["column", "cols"] },
    { name: "Structural Framing", color: "blue",    keywords: ["framing", "beam", "girder", "brace", "truss"] },
    { name: "Topography",         color: "green",   keywords: ["topo", "terrain"] },
    { name: "Stairs",             color: "yellow",  keywords: ["stair", "strs"] },
    { name: "Ramps",              color: "magenta", keywords: ["ramp"] }
];

export const OTHER_CLASS = { name: "Other", color: "lightgrey" };

// Force a source category into a class, per tileset, when the keyword
// rule gets it wrong:
//   { "Saadiyat": { "OST_GenericModel": "Walls" } }
export const CATEGORY_OVERRIDES = {};

// Property names that may hold the category, tried in this order when a
// tileset has no classProperty set. Matching ignores case, spaces,
// underscores and symbols.
export const CLASS_PROPERTY_CANDIDATES = [
    "category", "categoryname", "revitcategory", "builtincategory",
    "ifcclass", "ifcclassname", "ifctype", "ifcentity",
    "class", "classname", "objecttype", "type", "layer"
];

// ---------------------------------------------------------------------
// 6. COLOURS AND PERFORMANCE
// ---------------------------------------------------------------------
export const COLOURING = {
    alpha: 1.0,              // opacity of category colours
    shadeFaces: true,        // darken vertical faces slightly for depth
    selectedColor: "white"   // colour of the selected object (3D and KML)
};

export const PERFORMANCE = {
    maximumScreenSpaceError: 32, // higher = faster, less detail
    maxDetectionTries: 500       // objects checked before giving up on category detection
};

// ---------------------------------------------------------------------
// 7. INFO BOX (3D objects)
// ---------------------------------------------------------------------
// The info box shows the sections below in order, then shared parameters,
// then every remaining property in a collapsible "All properties" list.
//
// Each field has a label and EITHER:
//   properties: [...]  property names to try, first non-empty one wins
//                      (matching ignores case, spaces and underscores)
//   value: ctx => ...  a function for combined or computed values
// Optional: format: v => text,  mono: true (monospace, for GUIDs)
// A field with no value on the selected object is hidden.
//
// Inside value(ctx) you can use:
//   ctx.get([...names])  first non-empty property from the list
//   ctx.tilesetName, ctx.assetId, ctx.modelName
//   ctx.className (standard class), ctx.sourceName (source category)
//   ctx.sourceSystem ("Revit", "IFC", ...)
export const INFO_PANEL = {
    // Heading of the info box.
    title: ctx =>
        ctx.get(["Family", "Family Name"]) || ctx.sourceName || ctx.className,

    sections: [
        [
            {
                label: "Model",
                value: ctx => {
                    const name = joinParts([ctx.tilesetName, ctx.modelName], " / ");
                    return ctx.assetId ? `${name} (ion asset ${ctx.assetId})` : name;
                }
            },
            {
                label: "Family / Type",
                value: ctx =>
                    joinParts([
                        ctx.get(["Family", "Family Name"]),
                        ctx.get(["Type", "Type Name", "Family and Type"])
                    ], " / ")
            },
            { label: "Material", properties: ["Material", "Structural Material", "Material Name"] }
        ],
        [
            {
                label: "Category",
                value: ctx => ctx.sourceName
                    ? `${ctx.className} (${ctx.sourceSystem}: ${String(ctx.sourceName).replace(/^OST_/i, "")})`
                    : ctx.className
            },
            { label: "Revit Element ID", properties: ["Revit Element ID", "ElementId", "Element ID", "Element_ID", "Id"] },
            { label: "IfcGUID", properties: ["IfcGUID", "IFC GUID", "IfcGlobalId", "GlobalId", "GUID"], mono: true },
            { label: "Level name", properties: ["Level", "Level Name", "Reference Level", "Base Constraint", "Base Level"] },
            { label: "Schedule level", properties: ["Schedule Level", "ScheduleLevel"] }
        ],
        [
            // 4D fields: shown when the model carries them as properties.
            // When the schedule is linked later, replace "properties" with
            // value: ctx => lookupSchedule(ctx.get(["IfcGUID"]))...
            { label: "4D status", properties: ["4D Status", "4DStatus", "Construction Status"] },
            { label: "Volume", properties: ["Volume"], format: formatVolume },
            { label: "Counted in volume", properties: ["Counted in volume", "CountedInVolume", "Count in Volume"] }
        ],
        [
            { label: "Member mark", properties: ["Member Mark", "MemberMark", "Membermark", "Mark"] }
        ]
    ],

    // Your Revit shared parameters, exactly as named in the model. Each
    // one found on the selected object gets its own line.
    sharedParameters: [
        // "Pour Number",
        // "Zone",
        // "Package"
    ],

    showAllProperties: true, // the collapsible list of remaining properties
    maxAllProperties: 60
};
