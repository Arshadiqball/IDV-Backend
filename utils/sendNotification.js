const messages = require('../config/messages');
const NotificationMaster = require('../models/NotificationMaster')
const { sendFirebaseNotification } = require('./notification')

let sendNotification = async (notifiObj, pushNotifi, device_token, message, date = {}) => {
    // console.log("notifiObj=====" + notifiObj);
    const create = await NotificationMaster.create(notifiObj)

    if (notifiObj.notiType === messages.accepted_in_event) {
        await NotificationMaster.create({
            receiver_id: notifiObj.receiver_id,
            event_id: notifiObj.event_id,
            qr_code: notifiObj.qr_code,
            is_status: "accept",
            msg: `We’ve Sent You an Invite`,
            notiType: "Invited",
            invitation_id: create._id
        });
        let unReadCount = await NotificationMaster.countDocuments({ receiver_id: notifiObj.receiver_id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });
        let generalCount = await NotificationMaster.countDocuments({ receiver_id: notifiObj.receiver_id, is_read: 'false', notiType: { $in: ["We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });
        let personalCount = await NotificationMaster.countDocuments({ receiver_id: notifiObj.receiver_id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event", "We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });

        global.io.to(notifiObj.receiver_id.toString()).emit("setNotifiCount", { resData: { unReadCount, generalCount, personalCount } });
        global.io.emit("setNotifiCount", { resData: { unReadCount, generalCount, personalCount } });
    }

    if (pushNotifi) {
        if (device_token && device_token != "") {
            await sendFirebaseNotification(device_token, 'La Dolce Vita Entertainment', message, date)
        }
    }
}

module.exports = sendNotification