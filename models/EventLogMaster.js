const { required } = require('joi');
const mongoose = require('mongoose');


const EventLogMaster = new mongoose.Schema({
    event_id: { type: mongoose.Schema.Types.ObjectId, ref: 'event_master', index: 1 },
    admin_id: { type: mongoose.Schema.Types.ObjectId, ref: 'admin_master', index: 1, default: null, required: false },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1, default: null, required: false },
    status: { type: String, enum: ['Closed Event', 'Accept Guest', 'Re-opened Event', 'Cancelled Event'] },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
    deleted_at: { type: Date, default: null },
}, { collection: 'event_log_master' });


module.exports = mongoose.model('event_log_master', EventLogMaster); 