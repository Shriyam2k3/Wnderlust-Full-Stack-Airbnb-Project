const Booking = require("../models/booking");
const Listing = require("../models/listing");
const Notification = require("../notification_helper");

// Helper to calculate nights between dates
function getNightCount(checkInDate, checkOutDate) {
    const start = new Date(checkInDate);
    const end = new Date(checkOutDate);
    const timeDiff = end.getTime() - start.getTime();
    const days = Math.ceil(timeDiff / (1000 * 3600 * 24));
    return days;
}

// Check availability endpoint (JSON)
module.exports.checkAvailability = async (req, res) => {
    try {
        const { listingId, checkIn, checkOut, guests } = req.body;

        if (!listingId || !checkIn || !checkOut) {
            return res.status(400).json({ success: false, message: "Missing required fields." });
        }

        const requestedIn = new Date(checkIn);
        const requestedOut = new Date(checkOut);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (isNaN(requestedIn.getTime()) || isNaN(requestedOut.getTime())) {
            return res.status(400).json({ success: false, message: "Invalid date format." });
        }

        if (requestedIn < today) {
            return res.status(400).json({ success: false, message: "Check-in date cannot be in the past." });
        }

        if (requestedOut <= requestedIn) {
            return res.status(400).json({ success: false, message: "Check-out date must be after check-in date." });
        }

        const listing = await Listing.findById(listingId);
        if (!listing) {
            return res.status(404).json({ success: false, message: "Listing not found." });
        }

        const guestCount = parseInt(guests) || 1;
        if (listing.maxGuests && guestCount > listing.maxGuests) {
            return res.status(400).json({ 
                success: false, 
                message: `This property allows a maximum of ${listing.maxGuests} guests.` 
            });
        }

        // Date overlap check: Existing checkIn < Requested checkOut AND Existing checkOut > Requested checkIn
        const overlappingBooking = await Booking.findOne({
            listing: listingId,
            status: { $ne: "cancelled" },
            checkIn: { $lt: requestedOut },
            checkOut: { $gt: requestedIn },
        });

        if (overlappingBooking) {
            return res.json({
                success: false,
                available: false,
                message: "This property is unavailable for the selected dates.",
            });
        }

        const nights = getNightCount(requestedIn, requestedOut);
        const pricePerNight = listing.price || 0;
        const subtotal = nights * pricePerNight;
        const gst = Math.round(subtotal * 0.18);
        const totalPrice = subtotal + gst;

        return res.json({
            success: true,
            available: true,
            message: "Available ✓",
            nights,
            pricePerNight,
            subtotal,
            gst,
            totalPrice,
        });
    } catch (err) {
        console.error("Availability Check Error:", err);
        return res.status(500).json({ success: false, message: "Server error checking availability." });
    }
};

// Create booking
module.exports.createBooking = async (req, res) => {
    const { listingId, checkIn, checkOut, guests } = req.body;

    const requestedIn = new Date(checkIn);
    const requestedOut = new Date(checkOut);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(requestedIn.getTime()) || isNaN(requestedOut.getTime())) {
        req.flash("error", "Invalid check-in or check-out date.");
        return res.redirect(`/listings/${listingId}`);
    }

    if (requestedIn < today) {
        req.flash("error", "Check-in date cannot be in the past.");
        return res.redirect(`/listings/${listingId}`);
    }

    if (requestedOut <= requestedIn) {
        req.flash("error", "Check-out date must be after check-in date.");
        return res.redirect(`/listings/${listingId}`);
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
        req.flash("error", "Listing not found.");
        return res.redirect("/listings");
    }

    const guestCount = parseInt(guests) || 1;
    if (listing.maxGuests && guestCount > listing.maxGuests) {
        req.flash("error", `Maximum ${listing.maxGuests} guests allowed.`);
        return res.redirect(`/listings/${listingId}`);
    }

    // Overlap check
    const overlappingBooking = await Booking.findOne({
        listing: listingId,
        status: { $ne: "cancelled" },
        checkIn: { $lt: requestedOut },
        checkOut: { $gt: requestedIn },
    });

    if (overlappingBooking) {
        req.flash("error", "This property is unavailable for the selected dates.");
        return res.redirect(`/listings/${listingId}`);
    }

    const nights = getNightCount(requestedIn, requestedOut);
    const pricePerNight = listing.price || 0;
    const subtotal = nights * pricePerNight;
    const gst = Math.round(subtotal * 0.18);
    const totalPrice = subtotal + gst;

    const newBooking = new Booking({
        user: req.user._id,
        listing: listingId,
        checkIn: requestedIn,
        checkOut: requestedOut,
        guests: guestCount,
        nights,
        pricePerNight,
        subtotal,
        gst,
        totalPrice,
        status: "confirmed",
        paymentStatus: "paid",
    });

    await newBooking.save();

    // Create notifications
    await Notification.createNotification(
        req.user._id,
        `Your booking for "${listing.title}" is confirmed!`,
        "booking_created",
        "/bookings/my"
    );

    if (listing.owner && !listing.owner.equals(req.user._id)) {
        await Notification.createNotification(
            listing.owner,
            `New booking received for "${listing.title}" from ${req.user.username}.`,
            "booking_created",
            "/host/analytics"
        );
    }

    req.flash("success", "Booking confirmed successfully!");
    return res.redirect("/bookings/my");
};

// Render User's Bookings ("My Bookings")
module.exports.renderMyBookings = async (req, res) => {
    const bookings = await Booking.find({ user: req.user._id })
        .populate("listing")
        .sort({ createdAt: -1 });

    res.render("bookings/index.ejs", { bookings });
};

// Cancel Booking
module.exports.cancelBooking = async (req, res) => {
    const { id } = req.params;
    const booking = await Booking.findById(id).populate("listing");

    if (!booking) {
        req.flash("error", "Booking not found.");
        return res.redirect("/bookings/my");
    }

    const isBookingUser = booking.user && booking.user.equals(req.user._id);
    const isListingOwner = booking.listing && booking.listing.owner && booking.listing.owner.equals(req.user._id);
    const isAdminUser = req.user && req.user.role === "admin";

    if (!isBookingUser && !isListingOwner && !isAdminUser) {
        req.flash("error", "You do not have permission to cancel this booking.");
        return res.redirect("/bookings/my");
    }

    booking.status = "cancelled";
    booking.paymentStatus = "refunded";
    await booking.save();

    await Notification.createNotification(
        booking.user,
        `Your booking for "${booking.listing.title}" has been cancelled.`,
        "booking_cancelled",
        "/bookings/my"
    );

    if (booking.listing.owner && !booking.listing.owner.equals(booking.user)) {
        await Notification.createNotification(
            booking.listing.owner,
            `Booking for "${booking.listing.title}" was cancelled.`,
            "booking_cancelled",
            "/host/analytics"
        );
    }

    req.flash("success", "Booking cancelled successfully.");
    return res.redirect("/bookings/my");
};
