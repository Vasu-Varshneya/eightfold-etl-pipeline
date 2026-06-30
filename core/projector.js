// core/projector.js

/**
 * Safely fetches a nested value from an object using a string path (e.g., "emails[0]")
 */
function getValueFromPath(obj, path) {
    if (!path) return undefined;
    // Converts "emails[0]" to ["emails", "0"] for traversal
    const keys = path.replace(/\[(\w+)\]/g, '.$1').split('.');
    return keys.reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
}

/**
 * Applies the runtime configuration to the canonical internal profile
 */
function applyConfig(internalProfile, config) {
    const finalOutput = {};
    const provenanceRecord = [];

    for (const fieldDef of config.fields) {
        const targetPath = fieldDef.path;
        // If 'from' is provided, use it. Otherwise, assume the internal key matches 'path'.
        const sourcePath = fieldDef.from || fieldDef.path;

        let rawValue = getValueFromPath(internalProfile, sourcePath);

        // Handle Missing Values
        if (rawValue === undefined || rawValue === null) {
            if (config.on_missing === "error" && fieldDef.required) {
                throw new Error(`Required field missing: ${targetPath}`);
            } else if (config.on_missing === "omit") {
                continue; // Skip adding to finalOutput
            } else {
                rawValue = null; // Default to null
            }
        }


        // Apply Normalization if requested
        if (rawValue && fieldDef.normalize === "E164") {
            if (Array.isArray(rawValue)) {
                // If it's an array, loop through and clean each phone number
                rawValue = rawValue.map(item => typeof item === 'string' ? item.replace(/[^\d+]/g, '') : item);
            } else if (typeof rawValue === 'string') {
                // If it's a single string, just clean the string
                rawValue = rawValue.replace(/[^\d+]/g, '');
            }
        } else if (rawValue && fieldDef.normalize === "canonical") {
            // Canonical normalization for skills (lowercase and trim)
            if (Array.isArray(rawValue)) {
                rawValue = rawValue.map(item => typeof item === 'string' ? item.toLowerCase().trim() : item);
            } else if (typeof rawValue === 'string') {
                rawValue = rawValue.toLowerCase().trim();
            }
        }
        finalOutput[targetPath] = rawValue;

        // Track Provenance (if enabled in config)
        if (config.include_provenance && internalProfile._metadata && internalProfile._metadata[sourcePath]) {
            provenanceRecord.push({
                field: targetPath,
                source: internalProfile._metadata[sourcePath].source,
                method: internalProfile._metadata[sourcePath].method // Updated to match schema!
            });
        }
    }

    // 1. Attach provenance if toggled ON
    if (config.include_provenance) {
        finalOutput.provenance = provenanceRecord;
    }

    // 2. Strip confidence if toggled OFF
    if (config.include_confidence === false) {
        delete finalOutput.overall_confidence;

        // If skills exist, strip the confidence out of them too
        if (finalOutput.skills && Array.isArray(finalOutput.skills)) {
            // Basic implementation: if skills were objects, you'd map them here to remove confidence.
            // Since we implemented skills as simple strings earlier, this just protects the logic.
        }
    }

    return finalOutput;
}

module.exports = { applyConfig };