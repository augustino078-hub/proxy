const https = require("https");

/**
 * Fetches JSON from an HTTPS URL.
 * Returns a promise that resolves with the parsed JSON body.
 */
function fetchJson(url, options = {}) {
    const headers = { Accept: "application/json", ...options.headers };

    return new Promise((resolve, reject) => {
        https
            .get(url, { ...options, headers }, (response) => {
                let data = "";

                response.on("data", (chunk) => {
                    data += chunk;
                });

                response.on("end", () => {
                    try {
                        resolve(JSON.parse(data));
                    } catch {
                        reject({ status: 500, body: { error: "Failed to parse response", raw: data } });
                    }
                });
            })
            .on("error", (err) => {
                reject({ status: 500, body: { error: err.message } });
            });
    });
}

module.exports = fetchJson;
