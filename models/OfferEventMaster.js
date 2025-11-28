const mongoose = require('mongoose')

const OfferEventMaster = new mongoose.Schema({
    offer_name: { type: String, required: [true, "Please enter offer name"] },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
}, { collection: 'offer_event_master' })

module.exports = mongoose.model('offer_event_master', OfferEventMaster)
