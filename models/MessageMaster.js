const mongoose = require('mongoose');

const MessageMaster = new mongoose.Schema({
    senderId: { type: mongoose.Schema.Types.ObjectId, index: 1 },
    receiverId: { type: mongoose.Schema.Types.ObjectId, index: 1 },
    message: { type: String },
    type: { type: String },
    userType: { type: String, enum: ["venue", "member", "admin"] },
    seen: { type: String, default: 'false' },
    is_ai_msg: { type: Boolean, default: false },
    is_help_full: { type: Boolean, default: null, required: false },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
}, { collection: 'message_master' });

module.exports = mongoose.model('message_master', MessageMaster);