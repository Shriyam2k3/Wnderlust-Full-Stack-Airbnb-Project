const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn } = require("../middleware");
const hostController = require("../controller/host");

router.get("/analytics", isLoggedIn, wrapAsync(hostController.renderHostAnalytics));

module.exports = router;
