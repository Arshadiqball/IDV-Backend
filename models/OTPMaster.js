const mongoose = require('mongoose');

let expireTime = new Date()
expireTime.setSeconds(expireTime.getSeconds() + 300); // 300 = 5 Minute

const OTPMaster = new mongoose.Schema({
  user_id: { type: String, default: "" },
  otp_code: { type: Number, required: [true, "Please enter OTP"] },
  email: { type: String },
  created_at: { type: Date, default: Date.now },
  expireAt: { type: Date, default: Date.now, index: { expires: '10m' } },
}, { collection: 'otp_master' });


module.exports = mongoose.model('otp_master', OTPMaster);