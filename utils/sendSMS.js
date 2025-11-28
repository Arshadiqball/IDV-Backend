
const config = require('../config/common.config');
const jwt = require('jsonwebtoken');
const EncryptDecrypt = require('./EncryptDecrypt')


const account_sid = EncryptDecrypt('decrypt', config.twilio.account_sid)
const auth_token = EncryptDecrypt('decrypt', config.twilio.auth_token)
const serviceSID = EncryptDecrypt('decrypt', config.twilio.messagingServiceSid)

const twClient = require('twilio')(account_sid, auth_token);

const sendSMS = async function (msg, phone) {
    twClient.messages.create({
        to: phone,
        // from: config.twilio.from_number,
        messagingServiceSid: serviceSID,
        body: msg
    }, async function (err, message) {
        if (err) {
            console.error("sendOTP twClient.messages.create failure - ", err);
        } else {
            console.log("text message sent successfully.");
        }
    });
};
module.exports = sendSMS;