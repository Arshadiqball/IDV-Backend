const mongoose = require('mongoose')

const OfferMaster = new mongoose.Schema({
    image: { type: String, default: null },
    brand_name: { type: String, required: [true, "Please enter offer name"] },
    offer_pr: { type: String, required: [true, "Please enter offer"] },
    offer_code: { type: String, required: [true, "Please enter offer code"] },
    offer_description: { type: String, required: [true, "Please enter offer description"] },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
}, { collection: 'offer_master' })

const publicPath = APP_URL + "/public/";
OfferMaster.methods.toJSON = function () {
    var obj = this.toObject();
    let objKeys = Object.keys(obj);
    objKeys.forEach(function (key) {
      if (obj[key] == null) {
        obj[key] = "";
      }
    });
    delete obj.created_at;
    delete obj.deleted_at;
    delete obj.updated_at;
    delete obj.__v;
    if (obj.image && obj.image != "") {
      obj.image = publicPath + 'offer_image/' + obj.image;
    }
  
    return obj;
  }

module.exports = mongoose.model('offer_master', OfferMaster)
