const mongoose = require('mongoose');

const ProfileScoreMaster = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: true },
    appearance: { score: { type: Number, default: 0 }, date: { type: Date, default: new Date() } },
    followers: { score: { type: Number, default: 0 }, date: { type: Date, default: new Date() } },
    engagement: { score: { type: Number, default: 0 }, date: { type: Date, default: new Date() } },
    created_at: { type: Date, default: new Date() },
    updated_at: { type: Date, default: new Date() },
}, { collection: 'profile_score_master' });

module.exports = mongoose.model('profile_score_master', ProfileScoreMaster);