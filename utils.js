// =====================================================================
//  utils.js  â€”  small helpers shared by every module (no Cesium code)
// =====================================================================

// Makes property and category names comparable:
// "OST_Walls" -> "walls", "IFCClass_A__x002D__WALL" -> "ifcclassawall",
// "Revit Element ID" -> "revitelementid"
export function normaliseName(name) {
    return String(name)
        .toLowerCase()
        .replace(/^ost_/, "")
        .replace(/_x[0-9a-f]{4}_/g, "")
        .replace(/[^a-z0-9]/g, "");
}

export function isBlank(value) {
    return value === undefined || value === null ||
        (typeof value === "string" && value.trim() === "");
}

// Joins the non-empty parts: joinParts(["Floor", "", "300 THK"], " / ") -> "Floor / 300 THK"
export function joinParts(parts, separator = " ") {
    return parts.filter(p => !isBlank(p)).map(String).join(separator);
}

// 32.4567 -> "32.46 mÂ³". Text that already has a unit is left alone.
export function formatVolume(value) {
    const n = typeof value === "number" ? value : Number(value);
    if (typeof value === "string" && isNaN(n)) return value;
    return `${n.toFixed(2)} mÂ³`;
}

// Turns any property value into display text.
export function displayValue(value) {
    if (isBlank(value)) return "";
    if (typeof value === "object") {
        try { return JSON.stringify(value); } catch (e) { return String(value); }
    }
    return String(value);
}

// Creates an element with an optional class and text.
export function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

// Plain text from KML description HTML.
export function htmlToText(html, maxLength = 1000) {
    if (isBlank(html)) return "";
    const doc = new DOMParser().parseFromString(String(html), "text/html");
    const text = (doc.body.textContent || "").replace(/\s+/g, " ").trim();
    return text.length > maxLength ? text.slice(0, maxLength) + "â€¦" : text;
}
