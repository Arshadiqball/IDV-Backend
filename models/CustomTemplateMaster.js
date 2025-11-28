const mongoose = require("mongoose");

const CustomTemplateMaster = new mongoose.Schema(
    {
        venue_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
        type: { type: String, default: "" },
        title: { type: String, default: "" },
        description: { type: String, default: "" },
        created_at: { type: Date, default: new Date() },
        updated_at: { type: Date, default: new Date() }
    }, { collection: "custom_template_master", });

CustomTemplateMaster.methods.toJSON = function () {
    var obj = this.toObject();
    delete obj.__v;

    return obj;
}

module.exports = mongoose.model("custom_template_master", CustomTemplateMaster);
