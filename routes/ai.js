const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const aiController = require("../controller/ai");

router.post("/recommend", wrapAsync(aiController.getRecommendations));

module.exports = router;
