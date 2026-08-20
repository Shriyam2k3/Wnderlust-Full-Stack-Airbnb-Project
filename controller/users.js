const User = require("../models/user");

module.exports.renderSignupForm = (req,res) => {
    res.render("users/signup.ejs");
};

module.exports.signup = async(req,res) => {
    try{
        let {username ,email , password} = req.body;
        const newUser = new User({email,username});
        const registeredUser = await User.register(newUser,password);
        console.log(registeredUser);
        req.login(registeredUser , (err) =>{
            if(err) {
           return next(err);
           }  
           req.flash("success" , "Welcome to Wanderlust");
           res.redirect("/listings");     
        });
    }   catch(e){
        req.flash("error" ,e.message);
        res.redirect("/signup");
    }
};

module.exports.renderLoginForm = (req,res) => {
    res.render("users/login.ejs");
};

module.exports.login = async(req,res) => {
        req.flash("success","Welcome  back to Wnderlust!");
        let redirectUrl = res.locals.redirectUrl || "/listings";
        res.redirect(redirectUrl);
};

module.exports.logout = (req, res ,next) => {
    req.logout((err) => {
        if(err) {
           return next(err);
        } 
        req.flash("success" ,"you are logout now!" );
        res.redirect("/listings");
    });
};

module.exports.renderDashboard = async (req, res) => {
    const Listing = require("../models/listing");
    const Booking = require("../models/booking");
    const Review = require("../models/review");

    const user = await User.findById(req.user._id).populate("wishlist");
    const myListings = await Listing.find({ owner: req.user._id });
    const myBookings = await Booking.find({ user: req.user._id }).populate("listing").sort({ createdAt: -1 });
    const myReviews = await Review.find({ author: req.user._id });

    res.render("users/dashboard.ejs", {
        user,
        myListings,
        myBookings,
        myWishlist: user.wishlist || [],
        myReviews,
        activeTab: req.query.tab || "profile",
    });
};