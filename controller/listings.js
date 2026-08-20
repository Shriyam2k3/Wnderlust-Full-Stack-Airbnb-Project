const Listing = require("../models/listing");
const Booking = require("../models/booking");

module.exports.index = async (req, res) => {
    const { category, q, minPrice, maxPrice, guests, minRating } = req.query;
    const filter = {};

    if (category && category.trim().length > 0) {
        filter.category = category;
    }

    if (q && q.trim().length > 0) {
        const escapedQ = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const searchRegex = new RegExp(escapedQ, "i");
        filter.$or = [
            { title: searchRegex },
            { location: searchRegex },
            { country: searchRegex },
            { description: searchRegex }
        ];
    }

    if (minPrice || maxPrice) {
        filter.price = {};
        if (minPrice && !isNaN(minPrice)) filter.price.$gte = Number(minPrice);
        if (maxPrice && !isNaN(maxPrice)) filter.price.$lte = Number(maxPrice);
    }

    if (guests && !isNaN(guests)) {
        filter.maxGuests = { $gte: Number(guests) };
    }

    let allListings = await Listing.find(filter).populate("reviews").populate("owner");

    // Optional rating filter
    if (minRating && !isNaN(minRating)) {
        const reqRating = Number(minRating);
        allListings = allListings.filter(listing => {
            if (!listing.reviews || listing.reviews.length === 0) return false;
            const avg = listing.reviews.reduce((sum, r) => sum + r.rating, 0) / listing.reviews.length;
            return avg >= reqRating;
        });
    }

    res.render("./listings/index.ejs", {
        allListings,
        currCategory: category || "",
        searchQuery: q || "",
        filters: { minPrice: minPrice || "", maxPrice: maxPrice || "", guests: guests || "", minRating: minRating || "" }
    });
};

module.exports.renderNewForm = (req,res) => {
    res.render("listings/new.ejs");
};

module.exports.showListing = async(req,res) => {
    let {id} = req.params;
    const listing = await Listing.findById(id)
    .populate({
        path : "reviews" ,
        populate :{
            path: "author"
        },
    })
    .populate("owner");
    if(!listing) {
        req.flash("error" ,"Listing you requested does not exist");
        return res.redirect("/listings");
    }

    // Fetch confirmed/pending bookings for this listing to calculate unavailable dates
    const activeBookings = await Booking.find({
        listing: id,
        status: { $ne: "cancelled" }
    });

    return res.render("listings/show.ejs" , { listing, activeBookings });
}

module.exports.createListing = async(req, res ,next) => {
    let url = req.file.path;
    let filename = req.file.filename;
        const newListing = new Listing(req.body.listing); 
        newListing.owner =  req.user._id;   
        newListing.image ={url , filename};
        await newListing.save();
        req.flash("success" ,"New Listing Created");
        return res.redirect("/listings/"); 
}

module.exports.renderEditForm = async(req,res) => {
    let {id} = req.params;
    const listing = await Listing.findById(id);
    if(!listing) {
        req.flash("error" ,"Listing you requested does not exist");
        return res.redirect("/listings");;
    }
    let originalImageUrl = listing.image.url;
     originalImageUrl =  originalImageUrl.replace("/upload" , "/upload/w_250");
    return res.render("listings/edit.ejs", {listing ,  originalImageUrl});
};

module.exports.updateListing = async(req,res) => {
   let {id} = req.params;
   let listing = await Listing.findByIdAndUpdate(id,{...req.body.listing});

   if(typeof req.file != "undefined"){
   let url = req.file.path;
   let filename = req.file.filename;
   listing.image ={url , filename};
   await listing.save(); 
   }
    req.flash("success" ,"Listing Updated");
   return res.redirect(`/listings/${id}`);
}

module.exports.destroyListing = async(req,res) => {
    let {id} = req.params;
    let deletedListing  = await Listing.findByIdAndDelete(id);
     req.flash("success" ,"Listing Deleted");
    return res.redirect("/listings");
}

