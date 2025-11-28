const mongoose = require("mongoose");

const EventDescriptionMaster = new mongoose.Schema(
    {
        description: { type: String },
        created_at: { type: Date, default: Date.now },
        updated_at: { type: Date, default: Date.now },
        deleted_at: { type: Date, default: null },
    }, { collection: "event_description_master", });

module.exports = mongoose.model("event_description_master", EventDescriptionMaster);
