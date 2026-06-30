// extractors.js
const fs = require('fs');

async function extractGitHubAPI(profileUrl) {
    try {
        const username = profileUrl.split('/').filter(Boolean).pop();
        const response = await fetch(`https://api.github.com/users/${username}`);
        
        if (!response.ok) {
            console.warn(`[Warning] GitHub API failed: ${response.status}`);
            return null;
        }
        const data = await response.json();
        
        // Tag the source
        data._source = 'github_api';
        
        // 1. Standardize IDs and Names
        data.candidate_id = String(data.id);
        data.full_name = data.name || data.login;

        // 2. Map the URL to the links object format
        if (data.html_url) {
            data.links = { github: data.html_url };
        }

        // 3. Handle Location (Convert String to Object)
        if (data.location) {
            const locationParts = data.location.split(',').map(s => s.trim());
            data.location = { 
                city: locationParts[0] || null, 
                region: locationParts[1] || null, 
                // If there is a region (like OR), we can safely default country to US for this demo
                country: locationParts.length > 1 ? "US" : null 
            }; 
        }

        // 4. Handle Experience (Convert Company String to Array)
        if (data.company) {
            data.experience = [
                {
                    // Strip the '@' symbol GitHub users sometimes put before companies
                    company: data.company.replace('@', '').trim(), 
                    title: "Software Engineer", // Default placeholder
                    start: data.created_at.substring(0, 7), // Formats "2011-09-03T..." to "2011-09"
                    end: "Present",
                    summary: data.bio || null
                }
            ];
        }

        return data;

    } catch (error) {
        console.warn("[Warning] Network Error:", error.message);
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

        // NEW: Quote-aware CSV parser function
        const parseCSVLine = (line) => {
            return line
                .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
                .map(value => value.replace(/^"|"$/g, '').trim());
        };

        // Use the new parser instead of standard .split(',')
        const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase());
        const values = parseCSVLine(lines[1]);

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

module.exports = { extractRecruiterCSV, extractGitHubAPI };
