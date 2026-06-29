# Multi-Source Candidate Data Transformer
**Eightfold Engineering Intern (Jul-Dec 2026) - Stage 2 Assignment**

A configurable ETL pipeline built in Node.js that ingests, canonicalizes, and merges candidate profiles from structured (CSV) and unstructured (JSON) sources into a single trustworthy profile.

## Prerequisites
* Node.js installed on your machine.
* No external npm libraries required (uses native `fs` and `process` modules).

## How to Run
1. Clone this repository and navigate to the root directory.
2. Run the pipeline by passing the CSV, JSON, and runtime configuration files as arguments:

\`\`\`bash
node index.js sample_data/recruiter.csv sample_data/github.json sample_data/runtime_config.json
\`\`\`

## Architecture & Design Highlights
* **Deterministic Conflict Resolution:** Implements a Source Weighting Policy. Data from highly structured sources (e.g., GitHub API) is assigned a higher confidence score and deterministically overwrites data from error-prone human sources (e.g., manual CSVs).
* **Configurable Projection Layer:** The pipeline satisfies the "configurable output" requirement by separating the internal canonical schema from the final output. The `projector.js` module dynamically reshapes the JSON based on the `runtime_config.json` rules without requiring any code changes.
* **Robustness & Graceful Degradation:** If an input file is missing, corrupted, or contains garbage data, the extractors safely catch the error and filter out the null results, allowing the pipeline to proceed with the surviving data rather than crashing.