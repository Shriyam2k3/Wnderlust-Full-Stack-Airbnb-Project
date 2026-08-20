const Listing = require("../models/listing");
const Review = require("../models/review");
const Notification = require("../notification_helper");

module.exports.createReview = async(req,res) =>{
    let listing = await Listing.findById(req.params.id);
    let newReview = new Review(req.body.review);
    newReview.author = req.user._id;
    
    listing.reviews.push(newReview);

    await newReview.save();
    await listing.save();

    if (listing.owner && !listing.owner.equals(req.user._id)) {
        await Notification.createNotification(
            listing.owner,
            `New ${newReview.rating}★ review added to "${listing.title}" by @${req.user.username}.`,
            "new_review",
            `/listings/${listing._id}`
        );
    }

    req.flash("success" ,"New Review Created");
    res.redirect(`/listings/${listing._id}`);
};

module.exports.destroyReview = async(req,res) => {
    let {id,reviewId} = req.params;
    await Listing.findByIdAndUpdate(id,{$pull: {reviews : reviewId}});
    await Review.findByIdAndDelete(reviewId);
    req.flash("success" ,"Review Dleted");
    res.redirect(`/listings/${id}`);
};
