const mongoose = require('mongoose')

const HistoryMaster = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
    status: { type: String },
    type: { type: String, default: null },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
}, { collection: 'history_master' })

module.exports = mongoose.model('history_master', HistoryMaster)