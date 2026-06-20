const express = require("express");
const https = require("https");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 3000;

// Security headers
app.use(helmet());

// CORS — restrict to specific origins via env, default to same-origin only
const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",")
    : [];
app.use(cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : false,
}));

// Rate limiting — 60 requests per minute per IP
const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(limiter);

app.get("/playtime/:userId", (req, res) => {
    const userId = req.params.userId;

    if (!/^\d+$/.test(userId)) {
        return res.status(400).json({ error: "Invalid userId: must be a numeric value" });
    }

    const url = `https://userstatistics.roblox.com/v1/users/${userId}/stats`;

    https.get(url, { headers: { "Accept": "application/json" } }, (response) => {
        let data = "";

        response.on("data", (chunk) => { data += chunk; });

        response.on("end", () => {
            try {
                const parsed = JSON.parse(data);
                res.json(parsed);
            } catch (e) {
                res.status(502).json({ error: "Upstream response could not be parsed" });
            }
        });

    }).on("error", () => {
        res.status(502).json({ error: "Failed to reach upstream service" });
    });
});

app.listen(PORT, () => {
    console.log(`Proxy running on port ${PORT}`);
});
