const mongoose = require('mongoose')

const InviteVIPMemberMaster = new mongoose.Schema({
    venue_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
    event_id: { type: mongoose.Schema.Types.ObjectId, ref: 'event_master', index: 1 },
    ccode: { type: String, default: null },
    phone: { type: String, default: null },
    email: { type: String, default: null },
    guest_name: { type: String, default: null },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
}, { collection: 'invite_vip_member_master' })

module.exports = mongoose.model('invite_vip_member_master', InviteVIPMemberMaster)