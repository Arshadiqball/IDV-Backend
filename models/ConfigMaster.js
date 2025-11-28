const mongoose = require("mongoose");

const ConfigMaster = new mongoose.Schema(
    {
        event_open_registration_date: { type: Number, default: 0 },
        auto_select_member: { type: Boolean, default: false },
        auto_approve_day: { type: Number, default: 2 },
        created_at: { type: Date, default: new Date() }
    }, { collection: "config_master", });

module.exports = mongoose.model("config_master", ConfigMaster);
