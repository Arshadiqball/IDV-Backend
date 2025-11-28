const OfferMaster = require('../../models/OfferMaster');
const ResponseFormatter = require('../../utils/response-formatter');
const formatter = new ResponseFormatter();
const mongoose = require('mongoose');
const fs = require('fs');
const publicPath = global.APP_URL + "/public/";
const message = require('../../config/messages')
const offerController = {};

// Create Offer
offerController.createOffer = async (req, res) => {
    const { brand_name, offer_pr, offer_code, offer_description } = req.body;

    try {
        // Check for unique brand_name and offer_code
        let existingOffer = await OfferMaster.findOne({ brand_name: brand_name });
        if (existingOffer) {
            return res.send(formatter.formatResponse({}, 0, message.unique_brand_name, false));
        }
        existingOffer = await OfferMaster.findOne({ offer_code: offer_code });
        if (existingOffer) {
            return res.send(formatter.formatResponse({}, 0, message.unique_offer_code, false));
        }


        let image = ""
        if (req.file) {
            image = req.file.filename
        }

        let newOffer = await OfferMaster.create({
            image,
            brand_name,
            offer_pr,
            offer_code,
            offer_description
        });

        return res.send(formatter.formatResponse(newOffer, 1, message.offer_created_success, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Update Offer
offerController.updateOffer = async (req, res) => {
    const { offer_id, brand_name, offer_pr, offer_description } = req.body;

    try {
        let offerExist = await OfferMaster.findOne({ brand_name: brand_name, _id: { $ne: offer_id } })

        if (offerExist) {
            return res.send(formatter.formatResponse({}, 0, message.unique_brand_name, false));
        }

        let image;
        if (req.file) {
            image = req.file.filename
        }

        let updatedOffer = await OfferMaster.findByIdAndUpdate(
            offer_id,
            { image, brand_name, offer_pr, offer_description },
            { new: true }
        );

        if (updatedOffer) {
            return res.send(formatter.formatResponse(updatedOffer, 1, message.offer_updated_success, true));
        } else {
            return res.send(formatter.formatResponse({}, 0, message.offer_not_found, false));
        }
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Delete Offer
offerController.deleteOffer = async (req, res) => {
    const { offer_id } = req.body;

    try {
        let offer = await OfferMaster.findById(offer_id);
        if (!offer) {
            return res.send(formatter.formatResponse({}, 0, message.offer_not_found, false));
        }
        if (offer && offer.image) {
            let filePath = publicPath + 'offer_image/' + offer.image;
            fs.unlink(filePath, (err) => {
                if (err) console.error("Error deleting image:", err);
            });
        }

        await OfferMaster.findByIdAndDelete(offer_id);
        return res.send(formatter.formatResponse({}, 1, message.offer_deleted_success, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Get All Offers
offerController.getAllOffer = async (req, res) => {
    const { page = 1, limit = 10, search = '' } = req.body;
    let skip = (page - 1) * limit;

    try {
        // Define search criteria
        function escapeRegex(string) {
            return string.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
        }
        let sanitizedSearch = escapeRegex(search);
        let searchCriteria = {
            $or: [
                { brand_name: { $regex: sanitizedSearch, $options: 'i' } },
                { offer_code: { $regex: sanitizedSearch, $options: 'i' } },
                { offer_description: { $regex: sanitizedSearch, $options: 'i' } }
            ]
        };

        // Fetch offers based on search, pagination, and sorting
        let offers = await OfferMaster.find(searchCriteria)
            .sort({ created_at: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        // Get total count of documents matching the search criteria
        let totalRecords = await OfferMaster.countDocuments(searchCriteria);

        return res.send(formatter.formatResponse({ offers, totalRecords }, 1, message.offers_fetched_success, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


module.exports = offerController;
