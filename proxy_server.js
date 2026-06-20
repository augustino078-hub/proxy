const express = require("express");
const playtimeRoutes = require("./routes/playtime");

const app = express();
const PORT = process.env.PORT || 3000;

app.use("/playtime", playtimeRoutes);

app.listen(PORT, () => {
    console.log(`Proxy running on port ${PORT}`);
});
