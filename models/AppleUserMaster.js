const mongoose = require('mongoose');

const AppleUserMaster = new mongoose.Schema({
  name: { type: String, default: null },
  apple_id: { type: String, required: [true, "Please enter Apple id"] },
  email: { type: String, default: null },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
  deleted_at: { type: Date, default: null },
}, { collection: 'apple_user_master' });


AppleUserMaster.methods.toJSON = function () {
  var obj = this.toObject();
  let objKeys = Object.keys(obj);
  objKeys.forEach(function (key) {
    if (obj[key] == null) {
      obj[key] = "";
    }
  });

  delete obj.created_at;
  return obj;
}

module.exports = mongoose.model('apple_user_master', AppleUserMaster);