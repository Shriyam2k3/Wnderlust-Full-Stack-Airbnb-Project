const Joi = require('joi');
const Listing = require('./models/listing');

module.exports.listingSchema = Joi.object({
    listing : Joi.object({
        title : Joi.string().required(),
        description: Joi.string().required(),
        price: Joi.number().required().min(0),
        country: Joi.string().required(),
        location: Joi.string().required(),
        category: Joi.string().allow("", null),
        maxGuests: Joi.number().min(1).allow(null),
        image: Joi.object({
        url: Joi.string().allow("", null),
        filename: Joi.string().allow("", null)
        }).allow(null),
    }).required()
});

module.exports.reviewSchema = Joi.object({
    review: Joi.object({
        rating: Joi.number().min(1).max(5).required(),
        comment: Joi.string().min(1).required()
    }).required()
});