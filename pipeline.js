// pipeline.js
const { extractJson, extractRecruiterCSV } = require('./extractors');
const { mergeProfiles } = require('./core/merger');
const { applyConfig } = require('./core/projector');

function runPipeline(csvPath, jsonPath, config) {
    // 1. EXTRACT
    const csvData = extractRecruiterCSV(csvPath);
    const jsonData = extractJson(jsonPath,'github_api');
    
    // Filter out any nulls if a file was missing or garbage
    const rawSources = [csvData, jsonData].filter(Boolean); 

    // 2. MERGE
    // Combine the sources and calculate confidence scores
    const internalProfile = mergeProfiles(rawSources);

    // 3. PROJECT TO OUTPUT
    // Apply the runtime configuration rules (The "Twist")
    const finalJSON = applyConfig(internalProfile, config);

    return finalJSON;
}

// Export the function so index.js can find it
module.exports = { runPipeline };