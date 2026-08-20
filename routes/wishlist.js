const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn } = require("../middleware");
const wishlistController = require("../controller/wishlist");

router.get("/", isLoggedIn, wrapAsync(wishlistController.renderWishlist));
router.post("/:listingId", isLoggedIn, wrapAsync(wishlistController.toggleWishlist));
router.delete("/:listingId", isLoggedIn, wrapAsync(wishlistController.removeFromWishlist));

module.exports = router;
