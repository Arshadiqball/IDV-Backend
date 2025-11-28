const {Schema,model} = require('mongoose');

const AdminMaster = new Schema({
  name: { type: Schema.Types.String, required: [true, "Please enter name"] },
  email: { type: Schema.Types.String, trim: true,toLowercase: true, default: "" },
  is_sub: { type: Schema.Types.Boolean, default: false },
  is_trusted: { type: Schema.Types.Boolean, default: false },
  ccode: { type: Schema.Types.String, default: null },
  phone: { type: Schema.Types.String, default: null },
  password: { type: Schema.Types.String, required: [true, "Please enter Password"] },
  otp: { type: Schema.Types.String, default: null },
  token: { type: Schema.Types.String, default: '' },
}, { collection: 'admin_master' });

AdminMaster.methods.toJSON = function () {
  var obj = this.toObject();
  let objKeys = Object.keys(obj);
  objKeys.forEach(function (key) {
    if (obj[key] == null) {
      obj[key] = "";
    }
  });
  delete obj.password;
  delete obj.__v;

  return obj;
}

// Unique index for email
AdminMaster.index({ email: 1 }, { unique: true });

module.exports = model('admin_master', AdminMaster);