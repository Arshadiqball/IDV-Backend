const mongoose = require('mongoose')

const EventImageMaster = new mongoose.Schema({
    event_id: { type: mongoose.Schema.Types.ObjectId, ref: 'event_master', index: 1 },
    image: { type: String, default: null },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
}, { collection: 'event_image_master' })

const publicPath = APP_URL + "/public/";

EventImageMaster.methods.toJSON = function () {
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

    if (obj.image && obj.image != "") {
        obj.image = publicPath + 'eventImage/' + obj.image;
    }

    return obj;
}

module.exports = mongoose.model('event_image_master', EventImageMaster)