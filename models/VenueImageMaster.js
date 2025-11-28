const mongoose = require('mongoose')

const VenueImageMaster = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', index: 1 },
    image: { type: String, default: null },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
}, { collection: 'venue_image_master' })

const publicPath = APP_URL + "/public/";

VenueImageMaster.methods.toJSON = function () {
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

module.exports = mongoose.model('venue_image_master', VenueImageMaster)