const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn } = require("../middleware");
const bookingController = require("../controller/bookings");

router.post("/check-availability", wrapAsync(bookingController.checkAvailability));
router.post("/", isLoggedIn, wrapAsync(bookingController.createBooking));
router.get("/my", isLoggedIn, wrapAsync(bookingController.renderMyBookings));
router.post("/:id/cancel", isLoggedIn, wrapAsync(bookingController.cancelBooking));

module.exports = router;
