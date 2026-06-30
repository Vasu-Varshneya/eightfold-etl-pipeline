# Multi-Source Candidate Data Transformer

A configurable ETL pipeline built in Node.js that ingests, canonicalizes, and merges candidate profiles from structured files (CSV) and live asynchronous APIs (GitHub REST) into a single trustworthy profile.

## Prerequisites
* Node.js v18.0 or higher (Required for native `fetch` API support).
* No external npm libraries required (built entirely with native modules to demonstrate bare-metal JavaScript proficiency).

## How to Run
1. Clone this repository and navigate to the root directory.
2. Run the pipeline by passing the local CSV file, a live GitHub profile URL, and the runtime configuration file as arguments:

\`\`\`
node index.js sample_data/recruiter.csv https://github.com/torvalds sample_data/runtime_config.json
\`\`\`

## Architecture & Design Highlights

* **Asynchronous Network Resilience:** Integrates live REST API data using native `fetch`. Network requests are wrapped in strict error boundaries so that if a URL is malformed or the API rate-limits the machine, the promise gracefully resolves to null, allowing the pipeline to proceed with surviving local data without crashing.
* **Deterministic Conflict Resolution:** Implements a strict Source Weighting Policy. Data from highly structured sources (e.g., live GitHub API) is assigned a higher confidence score and deterministically overwrites data from error-prone human sources (e.g., manual CSVs). Metadata explicitly tracks the provenance and confidence of every merged array and field.
* **Configurable Projection Layer:** Satisfies the "configurable output" requirement by strictly separating the internal canonical schema from the final output format. The `projector.js` module dynamically reshapes the JSON, handles type-safe normalization (e.g., E.164 phone formatting), and applies strict fallbacks based on the `runtime_config.json` rules without requiring core logic changes.
* **Advanced Data Parsing:** Implements a robust, quote-aware Regular Expression engine for CSV ingestion, bypassing naive string-splitting to safely handle comma-separated values nested within data fields.
