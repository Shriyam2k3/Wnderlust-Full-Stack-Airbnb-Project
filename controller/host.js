const Listing = require("../models/listing");
const Booking = require("../models/booking");
const Review = require("../models/review");

module.exports.renderHostAnalytics = async (req, res) => {
    const hostListings = await Listing.find({ owner: req.user._id }).populate("reviews");
    const listingIds = hostListings.map(l => l._id);

    const bookings = await Booking.find({
        listing: { $in: listingIds },
        status: { $ne: "cancelled" }
    }).populate("listing").populate("user");

    const totalListings = hostListings.length;
    const totalBookings = bookings.length;
    const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);

    // Calculate Average Rating across listings
    let totalReviewCount = 0;
    let sumRating = 0;
    hostListings.forEach(listing => {
        if (listing.reviews && listing.reviews.length > 0) {
            listing.reviews.forEach(r => {
                sumRating += (r.rating || 0);
                totalReviewCount++;
            });
        }
    });
    const avgRating = totalReviewCount > 0 ? (sumRating / totalReviewCount).toFixed(1) : "N/A";

    // Occupancy estimation (booked nights vs available days per listing over 30 days)
    const totalBookedNights = bookings.reduce((sum, b) => sum + (b.nights || 1), 0);
    const totalCapacityNights = Math.max(1, totalListings * 30);
    const occupancyRate = Math.min(100, Math.round((totalBookedNights / totalCapacityNights) * 100));

    // Monthly breakdown data for Chart.js
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const currentYear = new Date().getFullYear();
    const monthlyRevenue = new Array(12).fill(0);
    const monthlyBookings = new Array(12).fill(0);

    bookings.forEach(b => {
        if (b.createdAt) {
            const date = new Date(b.createdAt);
            if (date.getFullYear() === currentYear) {
                const month = date.getMonth();
                monthlyRevenue[month] += (b.totalPrice || 0);
                monthlyBookings[month] += 1;
            }
        }
    });

    res.render("host/analytics.ejs", {
        hostListings,
        bookings,
        stats: {
            totalListings,
            totalBookings,
            totalRevenue,
            avgRating,
            occupancyRate,
        },
        chartData: {
            months: monthNames,
            revenue: monthlyRevenue,
            bookings: monthlyBookings,
        }
    });
};
