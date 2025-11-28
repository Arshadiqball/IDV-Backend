const mongoose = require("mongoose");

const DressCodeMaster = new mongoose.Schema(
    {
        name: { type: String },
        created_at: { type: Date, default: Date.now },
        updated_at: { type: Date, default: Date.now },
        deleted_at: { type: Date, default: null },
    }, { collection: "dreass_code_master", });

module.exports = mongoose.model("dreass_code_master", DressCodeMaster);
