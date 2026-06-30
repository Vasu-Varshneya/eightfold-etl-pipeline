// pipeline.js
const { extractGitHubAPI, extractRecruiterCSV } = require('./extractors');
const { mergeProfiles } = require('./core/merger');
const { applyConfig } = require('./core/projector');

async function runPipeline(csvPath, githubUrl, config) {
    // 1. EXTRACT
    const csvData = extractRecruiterCSV(csvPath); // Still synchronous (reads local drive)
    const githubData = await extractGitHubAPI(githubUrl); // ASYNC: Waits for the internet
    
    // Filter out any nulls if a file was missing or the network crashed
    const rawSources = [csvData, githubData].filter(Boolean); 

    // 2. MERGE
    const internalProfile = mergeProfiles(rawSources);

    // 3. PROJECT TO OUTPUT
    const finalJSON = applyConfig(internalProfile, config);

    return finalJSON;
}

// Export the function so index.js can find it
module.exports = { runPipeline };