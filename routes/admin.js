const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn, isAdmin } = require("../middleware");
const adminController = require("../controller/admin");

router.get("/dashboard", isLoggedIn, isAdmin, wrapAsync(adminController.renderDashboard));
router.delete("/users/:id", isLoggedIn, isAdmin, wrapAsync(adminController.deleteUser));
router.delete("/listings/:id", isLoggedIn, isAdmin, wrapAsync(adminController.deleteListing));

module.exports = router;
