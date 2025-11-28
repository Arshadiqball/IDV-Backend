const mongoose = require("mongoose");

const VersionMaster = new mongoose.Schema(
    {
        version_code: { type: String },
        device_type: { type: String },
        created_at: { type: Date, default: new Date() }
    }, { collection: "version_master", });

module.exports = mongoose.model("version_master", VersionMaster);
