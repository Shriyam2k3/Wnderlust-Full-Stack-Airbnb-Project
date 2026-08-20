const User = require("../models/user");
const Listing = require("../models/listing");

// Render My Wishlist page
module.exports.renderWishlist = async (req, res) => {
    const user = await User.findById(req.user._id).populate({
        path: "wishlist",
        populate: { path: "owner" }
    });
    const wishlistListings = user.wishlist || [];
    res.render("wishlist/index.ejs", { wishlistListings });
};

// Toggle wishlist (Add / Remove)
module.exports.toggleWishlist = async (req, res) => {
    const { listingId } = req.params;
    const user = await User.findById(req.user._id);

    if (!user) {
        if (req.xhr || req.headers.accept.indexOf('json') > -1) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        req.flash("error", "You must be logged in to add to wishlist");
        return res.redirect("/login");
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
        if (req.xhr || req.headers.accept.indexOf('json') > -1) {
            return res.status(404).json({ success: false, message: "Listing not found" });
        }
        req.flash("error", "Listing not found");
        return res.redirect("/listings");
    }

    const index = user.wishlist.findIndex(id => id.toString() === listingId.toString());
    let added = false;
    if (index === -1) {
        user.wishlist.push(listingId);
        added = true;
    } else {
        user.wishlist.splice(index, 1);
        added = false;
    }

    await user.save();

    if (req.xhr || req.headers.accept.indexOf('json') > -1) {
        return res.json({ success: true, added, message: added ? "Added to Wishlist ❤️" : "Removed from Wishlist 🤍" });
    }

    req.flash("success", added ? "Added to Wishlist" : "Removed from Wishlist");
    const backUrl = req.header("Referer") || "/listings";
    return res.redirect(backUrl);
};

// Remove specifically via DELETE
module.exports.removeFromWishlist = async (req, res) => {
    const { listingId } = req.params;
    const user = await User.findById(req.user._id);

    if (user) {
        user.wishlist = user.wishlist.filter(id => !id.equals(listingId));
        await user.save();
    }

    if (req.xhr || req.headers.accept.indexOf('json') > -1) {
        return res.json({ success: true, added: false, message: "Removed from Wishlist" });
    }

    req.flash("success", "Removed from Wishlist");
    return res.redirect("/wishlist");
};
