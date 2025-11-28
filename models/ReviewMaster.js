const mongoose = require('mongoose')

const ReviewMaster = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
    event_id: { type: mongoose.Schema.Types.ObjectId, ref: 'event_master', index: 1 },
    description: { type: String, default: null },
    status: { type: String, default: "Pending", enum: ["Pending", "Forgot", "Done"] },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
}, { collection: 'review_master' })


module.exports = mongoose.model('review_master', ReviewMaster)