// core/merger.js

// 1. Define Conflict Resolution Policy
// Higher number = higher trust.
const SOURCE_CONFIDENCE = {
    "github_api": 0.95, // Highly structured, developer-maintained
    "ats_json": 0.80,   // System generated, fairly reliable
    "recruiter_csv": 0.50, // Human-entered, prone to typos
    "recruiter_notes": 0.30 // Unstructured text, lowest confidence
};

/**
 * Merges multiple extracted source objects into one canonical internal profile.
 * @param {Array<Object>} sources - Array of data objects from extractors
 */
function mergeProfiles(sources) {
    const internalProfile = {
        emails: [],
        phones: [],
        skills: [],
        _metadata: {} // Tracks provenance
    };

    // Helper function to resolve conflicts for single-value fields (like name)
    function resolveField(canonicalKey, value, sourceName) {
        if (!value) return;

        const newConfidence = SOURCE_CONFIDENCE[sourceName] || 0.1;
        const currentConfidence = internalProfile._metadata[canonicalKey]?.confidence || 0;

        // Overwrite if this new source is more trustworthy
        if (newConfidence >= currentConfidence) {
            internalProfile[canonicalKey] = value;
            internalProfile._metadata[canonicalKey] = {
                source: sourceName,
                confidence: newConfidence,
                method: "source_weighting"
            };
        }
    }
    // Helper to deduplicate and merge arrays (like emails, skills)
    function mergeArray(canonicalKey, value, sourceName) {
        if (!value) return;

        // Ensure we are working with an array of items
        const items = Array.isArray(value) ? value : [value];
        const newConfidence = SOURCE_CONFIDENCE[sourceName] || 0.1;

        // NEW: Track provenance for the entire array itself
        // If this source is higher or equal confidence, tag the top-level array
        const currentConfidence = internalProfile._metadata[canonicalKey]?.confidence || 0;
        if (newConfidence >= currentConfidence) {
            internalProfile._metadata[canonicalKey] = {
                source: sourceName,
                confidence: newConfidence,
                method: "array_append_dedupe"
            };
        }

        items.forEach(item => {
            const cleanItem = item.trim().toLowerCase();
            if (!internalProfile[canonicalKey].includes(cleanItem)) {
                internalProfile[canonicalKey].push(cleanItem);

                // Track provenance for the specific index in the array
                const index = internalProfile[canonicalKey].length - 1;
                internalProfile._metadata[`${canonicalKey}[${index}]`] = {
                    source: sourceName,
                    confidence: newConfidence,
                    method: "array_append_dedupe"
                };
            }
        });
    }

    // 2. Iterate and Map Fields
    for (const record of sources) {
        if (!record) continue; // Skip failed extractions

        const source = record._source;

        // Map Names (Handling different possible keys from different sources)
        const name = record.name || record.full_name || record.candidate_name;
        resolveField("full_name", name, source);

        // Map Emails
        const email = record.email || record.primary_email;
        mergeArray("emails", email, source);

        // Map Phones
        const phone = record.phone || record.contact_number;
        mergeArray("phones", phone, source);

        // Map Skills (Assuming ATS or Github might pass an array or comma string)
        let skills = record.skills || record.languages;
        if (typeof skills === 'string') {
            skills = skills.split(',').map(s => s.trim());
        }
        mergeArray("skills", skills, source);
        // Map Single-Value Fields
        resolveField("candidate_id", record.id || record.candidate_id || "UNKNOWN", source);
        resolveField("headline", record.headline || record.title || record.current_title, source);

        // Map Years of Experience (Convert string to number)
        const exp = record.years_experience || record.experience_years;
        if (exp) resolveField("years_experience", Number(exp), source);

        // Map Complex Objects
        // For objects and arrays of objects, we rely on the highest-confidence source
        // to provide the clean object structure (e.g., the ATS JSON).
        if (record.location) resolveField("location", record.location, source);
        if (record.links) resolveField("links", record.links, source);
        if (record.experience) resolveField("experience", record.experience, source);
        if (record.education) resolveField("education", record.education, source);

        // Calculate a dummy overall_confidence (average of all collected confidences)
        // This is a simple implementation to satisfy the schema requirement.

    }
    const allScores = Object.values(internalProfile._metadata).map(m => m.confidence);
    if (allScores.length > 0) {
        const avg = allScores.reduce((a, b) => a + b, 0) / allScores.length;
        internalProfile.overall_confidence = parseFloat(avg.toFixed(2));
    }
    return internalProfile;
}

module.exports = { mergeProfiles };