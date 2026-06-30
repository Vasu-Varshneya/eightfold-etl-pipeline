// index.js
const fs = require('fs');
const { runPipeline } = require('./pipeline.js');

// Grab arguments passed in the terminal
const args = process.argv.slice(2);

// Require 3 arguments: CSV path, JSON path, and Config path
if (args.length < 3) {
    console.error("Usage: node index.js <path_to_csv> <path_to_json> <path_to_config>");
    process.exit(1);
}
// index.js (Replace everything below the variable declarations)

const [csvPath, githubInput, configPath] = args;

// Wrap in an async Immediately Invoked Function Expression (IIFE)
(async () => {
    try {
        // Load the runtime configuration
        const rawConfig = fs.readFileSync(configPath, 'utf8');
        const config = JSON.parse(rawConfig);

        // Run the async pipeline engine
        const finalProfile = await runPipeline(csvPath, githubInput, config);

        // Print the final, validated JSON output
        console.log("\n--- Final Canonical Profile ---");
        console.log(JSON.stringify(finalProfile, null, 2));

    } catch (error) {
        console.error("Pipeline Failed:", error.message);
    }
})();