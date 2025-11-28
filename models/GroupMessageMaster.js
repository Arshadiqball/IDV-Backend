const mongoose = require('mongoose');

const GroupMessageMaster = new mongoose.Schema({
    event_id: { type: mongoose.Schema.Types.ObjectId, ref: "event_master", index: 1 },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "user_master", index: 1 },
    message: { type: String },
    type: { type: String, default: 'text' },
    read_by: [{ type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 }], // read receipts
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
    deleted_at: { type: Date, default: null },

}, { collection: 'group_message_master' });

module.exports = mongoose.model('group_message_master', GroupMessageMaster);