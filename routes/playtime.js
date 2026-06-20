const express = require("express");
const fetchJson = require("../utils/fetchJson");

const router = express.Router();

router.get("/:userId", async (req, res) => {
    const { userId } = req.params;
    const url = `https://userstatistics.roblox.com/v1/users/${userId}/stats`;

    try {
        const data = await fetchJson(url);
        res.json(data);
    } catch (err) {
        res.status(err.status || 500).json(err.body || { error: "Unknown error" });
    }
});

module.exports = router;
