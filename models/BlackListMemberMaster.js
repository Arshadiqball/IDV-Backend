const mongoose = require('mongoose');

const BlackListMemberMaster = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
    venue_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
    deleted_at: { type: Date, default: null },
}, { collection: 'black_list_member_master' });


module.exports = mongoose.model('black_list_member_master', BlackListMemberMaster);