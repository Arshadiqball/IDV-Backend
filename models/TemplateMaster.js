const mongoose = require("mongoose");

const TemplateMaster = new mongoose.Schema(
    {
        type: { type: String, default: "" },
        title: { type: String, default: "" },
        description: { type: String, default: "" },
        created_at: { type: Date, default: new Date() },
        updated_at: { type: Date, default: new Date() }
    }, { collection: "template_master", });

TemplateMaster.methods.toJSON = function () {
    var obj = this.toObject();
    delete obj.__v;

    return obj;
}

module.exports = mongoose.model("template_master", TemplateMaster);
