const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn } = require("../middleware");
const notificationController = require("../controller/notifications");

router.get("/", isLoggedIn, wrapAsync(notificationController.renderNotifications));
router.post("/:id/read", isLoggedIn, wrapAsync(notificationController.markAsRead));
router.post("/read-all", isLoggedIn, wrapAsync(notificationController.markAllAsRead));

module.exports = router;
