const User = require("../models/user");
const Listing = require("../models/listing");
const Booking = require("../models/booking");
const Review = require("../models/review");

module.exports.renderDashboard = async (req, res) => {
    const users = await User.find().sort({ _id: -1 });
    const listings = await Listing.find().populate("owner").sort({ _id: -1 });
    const bookings = await Booking.find().populate("user").populate("listing").sort({ createdAt: -1 });
    const reviews = await Review.find().populate("author").sort({ createdAt: -1 });

    const totalUsers = users.length;
    const totalListings = listings.length;
    const totalBookings = bookings.length;
    const totalRevenue = bookings.reduce((sum, b) => (b.status !== "cancelled" ? sum + (b.totalPrice || 0) : sum), 0);

    res.render("admin/dashboard.ejs", {
        stats: {
            totalUsers,
            totalListings,
            totalBookings,
            totalRevenue,
        },
        users,
        listings,
        bookings,
        reviews,
        activeTab: req.query.tab || "overview",
    });
};

module.exports.deleteUser = async (req, res) => {
    const { id } = req.params;
    await User.findByIdAndDelete(id);
    req.flash("success", "User deleted successfully");
    res.redirect("/admin/dashboard?tab=users");
};

module.exports.deleteListing = async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash("success", "Listing deleted successfully");
    res.redirect("/admin/dashboard?tab=listings");
};
