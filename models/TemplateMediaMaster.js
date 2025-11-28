const mongoose = require('mongoose')

const TemplateMediaMaster = new mongoose.Schema({
    template_id: { type: mongoose.Schema.Types.ObjectId, ref: 'template_master', default: null, index: 1 },
    custom_template_id: { type: mongoose.Schema.Types.ObjectId, ref: 'custom_template_master', default: null, index: 1 },
    image: { type: String, default: null },
    type: { type: String, default: null },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
}, { collection: 'template_media_master' })

const publicPath = APP_URL + "/public/";

TemplateMediaMaster.methods.toJSON = function () {
    var obj = this.toObject();
    let objKeys = Object.keys(obj);
    objKeys.forEach(function (key) {
        if (obj[key] == null) {
            obj[key] = "";
        }
    });

    delete obj.created_at;
    delete obj.updated_at;
    delete obj.__v;

    return obj;
}

module.exports = mongoose.model('template_media_master', TemplateMediaMaster)