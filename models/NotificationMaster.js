const mongoose = require('mongoose')

const NotificationMaster = new mongoose.Schema({
    receiver_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', default: null, index: 1 },
    sender_id: { type: mongoose.Schema.Types.ObjectId, ref: 'user_master', default: null, index: 1 },
    event_id: { type: mongoose.Schema.Types.ObjectId, ref: 'event_master', default: null, index: 1 },
    qr_code: { type: String, default: null },
    msg: { type: String, default: null },
    title: { type: String, default: null },
    notiType: { type: String, default: null },
    is_status: { type: String, default: "pending", enum: ['pending', 'accept'] },
    is_read: { type: String, default: 'false' },
    is_opened: { type: String, default: 'false' },
    sugest_event: [{ type: mongoose.Schema.Types.ObjectId, ref: 'event_master', default: null }],
    invitation_id: { type: mongoose.Schema.Types.ObjectId, ref: 'notification_master', default: null, index: 1 },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
}, { collection: 'notification_master' })

const publicPath = global.APP_URL + "/public/";

NotificationMaster.methods.toJSON = function () {
    var obj = this.toObject();
    let objKeys = Object.keys(obj);
    objKeys.forEach(function (key) {
        if (obj[key] == null) {
            obj[key] = "";
        }
    });

    // delete obj.created_at;
    delete obj.updated_at;
    delete obj.__v;
    if (obj.sender_id.profile && obj.sender_id.profile != "") {
        obj.sender_id.profile = publicPath + 'profile/' + obj.sender_id.profile;
    }

    return obj;
}

module.exports = new mongoose.model('notification_master', NotificationMaster);
