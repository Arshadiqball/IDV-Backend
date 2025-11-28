const mongoose = require('mongoose')

const GuestMaster = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
    VIP_guest_email: { type: String, default: null },
    VIP_guest_name: { type: String, default: null },
    event_id: { type: mongoose.Schema.Types.ObjectId, ref: 'event_master', index: 1 },
    venue_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
    guest: [{
        name: { type: String },
        instagram_handler: { type: String },
        followers: { type: String }
    }],
    qr_code: { type: String, default: null },
    status: { type: String, default: 'pending', enum: ['pending', 'accepted', 'attended', 'rejected', 'unattended'] },
    // type: { type: String, default: '', enum: ['late', 'left_early', ''] },
    approved_by: { type: String, enum: ['LDV', 'venue', ""], default: "" },
    score_status: { type: Array, default: '' },
    is_mark: { type: Boolean, default: false },
    is_last: { type: String, default: "true" },
    is_seen: { type: Boolean, default: true },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
    deleted_at: { type: Date, default: null },
}, { collection: 'guest_master' })

module.exports = mongoose.model('guest_master', GuestMaster)