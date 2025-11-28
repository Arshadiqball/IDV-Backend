const mongoose = require('mongoose');

const UserMaster = new mongoose.Schema({
  profile: { type: String, default: "" },
  user_name: { type: String, required: [true, "Please enter Name"] },
  last_name: { type: String, default: null },
  company_name: { type: String, default: null },
  email: { type: String, required: [true, "Please enter Email"] },
  country_code: { type: String, default: null },
  ccode: { type: String, default: null },
  phone: { type: String, default: null },
  dob: { type: String, default: null },
  country: { type: String, required: [true, "Please enter country"] },
  nationality: { type: String, default: null },
  instagram_handler: { type: String, default: null },
  followers: { type: String, default: null },
  referral_code: { type: String, default: null },
  used_referral_code: { type: String, default: null }, // referral j use karyo hase a other user no
  number_of_venues: { type: String, default: null },
  venue_location: { type: String, default: null },
  occupation: { type: mongoose.Schema.Types.ObjectId, ref: 'occupation_master', default: null },
  main_occupation: { type: mongoose.Schema.Types.ObjectId, ref: 'occupation_master', default: null },
  is_instagram_access: { type: Boolean, default: false },
  event_open_for_Registration: { type: String, default: null },
  auto_select_member: { type: String, default: null },
  google_review_link: { type: String, default: null },
  location: {
    coordinates: {
      type: [Number],
      index: "2dsphere",
    },
  },
  website: { type: String, default: null },
  what_we_offer: { type: Array, default: null },
  description: { type: String, default: null },
  create_event: { type: Boolean, default: false },
  approve_member: { type: String, default: "LDV", enum: ['LDV', 'venue & LDV', 'both'] },
  password: { type: String, required: [true, "Please enter Password"] },
  origional_password: { type: String, default: "" },
  user_type: { type: String, default: "member", enum: ["member", "venue", "subVenue"] },
  super_venue_id: { type: mongoose.Schema.Types.ObjectId, index: 1, default: null },
  // super_venue_id: [{
  //   _id: { type: mongoose.Schema.Types.ObjectId, index: 1, default: null },
  //   deleted_at: { type: Date, default: null }
  // }],
  is_admin_approved: { type: String, default: "pending", enum: ["pending", "approved", "decline", "need_changes"] },
  freeze: { type: Boolean, default: false },
  is_profile_score_update: { type: Boolean, default: false },
  is_favourite: { type: Boolean, default: false },
  is_on_chat: { type: String, default: null },
  ucode: { type: String, default: null },
  token: { type: String, default: '' },
  device_type: { type: String, enum: ['iOS', 'android', ''], default: "android" },
  device_token: { type: String, default: null },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
  deleted_at: { type: Date, default: null },
  deleted_by: { type: String, enum: ['admin', 'user', '', null], default: '' },
  freeze_at: { type: Date, default: null },
  is_social_type: { type: String, default: '', enum: ['is_google', 'is_apple', ''] },
  is_google: { type: String, default: 0 },
  google_id: { type: String, default: "" },
  is_apple: { type: String, default: 0 },
  apple_id: { type: String, default: "" },
  reason: { type: String, default: null },
  freeze_reason: { type: String, default: "" },
  reject_reason: { type: String, default: null },
  order: { type: Number, default: null },
  is_consider_new: { type: Boolean, default: false },
  is_admin_chat_enable: { type: Boolean, default: false },
  admin_chat_enabled_at: { type: Date, default: null },
  is_on_chat_admin: { type: Boolean, default: false },
  level: { type: String, enum: ['Platinum', "Gold", 'Silver', 'Bronze'], default: 'Bronze' },
  is_online: { type: Boolean, default: false },
  is_general_alert: { type: Boolean, default: true },
  is_dashboard_access: { type: Boolean, default: false },
  is_dashboard_data_export: { type: Boolean, default: false },
  AI_response_count: { type: Number, default: 0 },
}, { collection: 'user_master' });

// UserMaster.pre('find', function () {
//   if (this.options.ignorePreHooks) {
//     this.where({ deleted_at: null });
//     return;
//   }
//   this.where({ deleted_at: null, freeze: 'false' });
// });

// UserMaster.pre('findOne', function () {
// if (this.options.ignorePreHooks) {
//   this.where({ deleted_at: null });
//   return;
// }
// this.where({ deleted_at: null, freeze: 'false' });
// });

// UserMaster.pre('findById', function () {
//   if (this.options.ignorePreHooks) {
//     this.where({ deleted_at: null });
//     return;
//   }
//   this.where({ deleted_at: null, freeze: 'false' });
// });

// UserMaster.pre('findByIdAndUpdate', function () {
//   if (this.options.ignorePreHooks) {
//     this.where({ deleted_at: null });
//     return;
//   }
//   this.where({ deleted_at: null, freeze: 'false' });
// });

// UserMaster.pre('findOneAndUpdate', function () {
//   if (this.options.ignorePreHooks) {
//     this.where({ deleted_at: null });
//     return;
//   }
//   this.where({ deleted_at: null, freeze: 'false' });
// });

UserMaster.statics = {
  /**
  * Single data
  * @param {*} filter 
  * @returns 
  */
  async get(id) {
    return this.findById(id).exec();
  },

  /**
  * list data
  * @param {*} filter 
  * @returns 
  */
  async list(filter = {}) {
    return this.find(filter).exec();
  },

}

const publicPath = APP_URL + "/public/";

UserMaster.methods.toJSON = function () {
  var obj = this.toObject();
  let objKeys = Object.keys(obj);
  objKeys.forEach(function (key) {
    if (obj[key] == null) {
      obj[key] = "";
    }
  });

  // delete obj.created_at;
  // delete obj.deleted_at;
  delete obj.device_token;
  delete obj.reason;
  // delete obj.password;
  delete obj.__v;

  if (obj.profile && obj.profile != "") {
    obj.profile = publicPath + 'profile/' + obj.profile;
  }

  return obj;
}

module.exports = mongoose.model('user_master', UserMaster);