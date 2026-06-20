const express = require("express");
const https = require("https");
const app = express();
const PORT = process.env.PORT || 3000;

app.get("/playtime/:userId", (req, res) => {
    const userId = req.params.userId;

    if (!/^\d+$/.test(userId)) {
        return res.status(400).json({ error: "Invalid userId: must be a numeric value" });
    }

    const url = `https://userstatistics.roblox.com/v1/users/${userId}/stats`;

    https.get(url, { headers: { "Accept": "application/json" } }, (response) => {
        let data = "";

        response.on("data", (chunk) => { data += chunk; });

        response.on("error", (err) => {
            res.status(502).json({ error: "Error reading upstream response", details: err.message });
        });

        response.on("end", () => {
            if (response.statusCode < 200 || response.statusCode >= 300) {
                return res.status(response.statusCode).json({
                    error: `Upstream API returned ${response.statusCode}`,
                    body: data,
                });
            }

            try {
                const parsed = JSON.parse(data);
                res.json(parsed);
            } catch (e) {
                res.status(502).json({
                    error: "Failed to parse upstream response as JSON",
                    details: e.message,
                    raw: data,
                });
            }
        });

    }).on("error", (err) => {
        res.status(502).json({ error: "Failed to reach upstream API", details: err.message });
    });
});

app.use((err, req, res, _next) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ error: "Internal server error" });
});

const server = app.listen(PORT, () => {
    console.log(`Proxy running on port ${PORT}`);
});

server.on("error", (err) => {
    console.error(`Failed to start server: ${err.message}`);
    process.exit(1);
});

process.on("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason);
});

process.on("uncaughtException", (err) => {
    console.error("Uncaught exception:", err);
    process.exit(1);
});
