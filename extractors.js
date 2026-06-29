// extractors.js
const fs = require('fs');

/**
 * Parses an ATS JSON blob.
 * @param {string} filePath 
 */
// extractors.js
function extractJson(filePath, sourceName = 'github_api') { 
    try {
        const rawData = fs.readFileSync(filePath, 'utf8');
        const data = JSON.parse(rawData);
        return { ...data, _source: sourceName }; // Use the passed argument
    } catch (error) {
        console.error(`Failed to parse JSON at ${filePath}:`, error.message);
        return null;
    }
}

/**
 * A basic native CSV parser for the Recruiter CSV export.
 * Assumes a standard header row and single candidate per file for this pipeline.
 * @param {string} filePath 
 */
function extractRecruiterCSV(filePath) {
    try {
        const rawData = fs.readFileSync(filePath, 'utf8');
        const lines = rawData.split('\n').filter(line => line.trim() !== '');
        
        if (lines.length < 2) return null;

        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
        const values = lines[1].split(',').map(v => v.trim());

        const record = { _source: 'recruiter_csv' };
        headers.forEach((header, index) => {
            if (values[index]) {
                record[header] = values[index];
            }
        });

        return record;
    } catch (error) {
        console.error(`Failed to parse CSV at ${filePath}:`, error.message);
        return null;
    }
}

module.exports = { extractJson, extractRecruiterCSV };