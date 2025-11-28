const mongoose = require("mongoose");

const CategoryMaster = new mongoose.Schema(
    {
        name: { type: String },
        img: { type: String },
        created_at: { type: Date, default: Date.now },
        updated_at: { type: Date, default: Date.now },
        deleted_at: { type: Date, default: null },
    }, { collection: "category_master", });

module.exports = mongoose.model("category_master", CategoryMaster);
