const mongoose = require('mongoose')

const InviteMsgMaster = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
    venue_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
    event_id: { type: mongoose.Schema.Types.ObjectId, ref: 'event_master', index: 1 },
    invite_id: { type: mongoose.Schema.Types.ObjectId, ref: 'guest_master', index: 1 },
    message: { type: String, default: null },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
}, { collection: 'invite_msg_master' })

module.exports = mongoose.model('invite_msg_master', InviteMsgMaster)