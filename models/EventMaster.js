const mongoose = require('mongoose');

const APP_URL = process.env.APP_URL || 'http://localhost:4023';

const EventMaster = new mongoose.Schema({
    venue_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
    event_name: { type: String, required: [true, "Please enter event name"] },
    category: { type: String, default: null },
    event_date: { type: Date, default: null },
    start_time: { type: Date, default: null },
    end_time: { type: Date, default: null },
    event_location: { type: String, default: null },
    location: {
        coordinates: {
            type: [Number],
            index: "2dsphere",
        },
    },
    reoccurrence: { type: String, default: 'None', enum: ['None', 'Daily', 'Weekly', 'Monthly'] },
    interval: { type: String, default: null },
    on_days: { type: String, default: null },
    until: { type: Date, default: null },
    week: { type: String, default: null },     // 1,2,3,4
    day_of_week: { type: String, default: null },
    date_of_month: { type: String, default: null },
    is_selected_date: { type: String }, // if true : date set else false : day of week & week set
    month_date: { type: String },
    is_last: { type: Boolean, default: false },
    reason: { type: String, default: null },
    description: { type: String, default: null },
    offering: { type: Array, default: null },
    number_of_guest: { type: Number, default: null },
    approve_member: { type: String, default: "venue & LDV", enum: ['LDV', 'venue & LDV', 'open'] },
    event_open_for_Registration: { type: Number, default: null },
    start_registration_date: { type: Date, default: null },
    auto_select_member: { type: Boolean, default: false },
    special_instructions: { type: String, default: null },
    event_status: { type: String, default: "", enum: ['Closed', ''] },
    special_event: { type: String, default: "1", enum: ["0", "1"] },
    is_full: { type: Boolean, default: false },
    status: { type: String, default: "", enum: ["publish", "save_draft"] },
    dress_code: [{ type: String, default: null }],
    category_img: { type: String, default: null },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
    deleted_at: { type: Date, default: null },
    freeze_at: { type: Date, default: null }
}, { collection: 'event_master' });

const publicPath = APP_URL + "/public/";

EventMaster.methods.toJSON = function () {
    var obj = this.toObject();
    let objKeys = Object.keys(obj);
    objKeys.forEach(function (key) {
        if (obj[key] == null) {
            obj[key] = "";
        }
    });

    delete obj.created_at;
    delete obj.updated_at;
    delete obj.deleted_at;
    delete obj.freeze_at;
    delete obj.__v;

    return obj;
}

module.exports = mongoose.model('event_master', EventMaster);