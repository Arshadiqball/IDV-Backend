require('dotenv').config()
// require('dotenv').config({ path: "/var/env/envVars" });

const express = require("express");
const app = express();
const cors = require("cors");
const fs = require("fs");

const server = require('https');
const https = server;
const moment = require('moment');
const openai = require("./utils/openaiClient");
const loadSystemPrompt = require("./utils/loadSystemPrompt");
const path = require("path");
//For Live stage

const httpsServer = server.createServer({
    cert: fs.readFileSync(path.join(__dirname, 'fullchain.pem')),
    key : fs.readFileSync(path.join(__dirname, 'privkey.pem')),
    ca  : fs.readFileSync(path.join(__dirname, 'chain.pem')), // optional
    requestCert: false,
    rejectUnauthorized: false
}, app);

//For Live production
// const httpsServer = server.createServer({
//     key: fs.readFileSync('./privkey.pem', 'utf8'),
//     cert: fs.readFileSync('./fullchain.pem', 'utf8'),
//     ca: fs.readFileSync('./chain.pem', 'utf8'),
//     requestCert: true,
//     rejectUnauthorized: false
// }, app);

//For Localhost
// const httpsServer = require('http').createServer(app) //For Localhost

//For Live stage
const io = require('socket.io')(httpsServer, {
    cors: {
        origin: ['http://13.214.20.111','*','https://stage.ladolcevitaentertainment.com', "localhost:*", "http://192.168.0.110:5173/", "https://stage.api.ladolcevitaentertainment.com"], // Allowed origins
        methods: ['GET', 'POST'],
        allowedHeaders: ['Content-Type'],
        credentials: true, // Enable set cookies
    }
});

//For Live production
// const io = require('socket.io')(httpsServer, {
//     cors: {
//         origin: ['https://admin.ladolcevitaentertainment.com', "localhost:*"], // Allowed origins
//         methods: ['GET', 'POST'],
//         allowedHeaders: ['Content-Type'],
//         credentials: true, // Enable set cookies
//     }
// });
const bodyParser = require("body-parser");


global.basedir = __dirname;
global.APP_NAME = process.env.APPNAME || "La Dolce Vita Entertainment";
global.MAIL_URL = process.env.MAILURLL || "La Dolce Vita Entertainment";
global.APP_URL = process.env.APPURL || "http://localhost:4023";
global.io = io;

//For Live stage
var corsOptions = {
    origin: [global.APP_URL, "localhost:*", "https://stage.api.ladolcevitaentertainment.com", "https://stage.api.ladolcevitaentertainment.com/api", "https://stage.ladolcevitaentertainment.com", "https://stage.ladolcevitaentertainment.com/api", "http://localhost:5173", "http://192.168.0.110:5173"]
};

//For Live production
// const corsOptions = {
//     origin: [global.APP_URL, "localhost:*", "https://admin.ladolcevitaentertainment.com", "https://api.ladolcevitaentertainment.com", "https://api.ladolcevitaentertainment.com:4023"]
// };

app.use(cors(corsOptions));
// parse requests of content-type - application/json
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json())
app.use('/public', express.static(`${__dirname}/public`));


// simple route
app.get("/", (req, res) => {
    res.json({ message: "Welcome to La Dolce Vita Entertainment api." });
});

require('./config/db.config');
require("./routes")(app);


// set port, listen for requests
const PORT = process.env.PORT || 3030;
const HOST = process.env.HOST || '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log(`🚀 Server listening on http://${HOST}:${PORT}`);
});

const PLACES_APIKEY = process.env.PLACES_APIKEY;
const MessageMaster = require('./models/MessageMaster')
const { ObjectId } = require('mongodb');
const AdminMaster = require('./models/AdminMaster');
const commonConfig = require('./config/common.config');
const UserMaster = require('./models/UserMaster');
const EventMaster = require('./models/EventMaster');
const adminCtrl = require('./controllers/admin/admin.controller');
const { sendFirebaseNotification } = require('./utils/notification');
const NotificationMaster = require('./models/NotificationMaster');
const AdminNotificationMaster = require('./models/AdminNotificationMaster');
const GuestMaster = require('./models/GuestMaster');
const GroupMessageMaster = require('./models/GroupMessageMaster');
const { mongoose } = require('mongoose');

//Socket Connect and Code
io.on("connection", (socket) => {
    socket.emit("userConnect", socket.id);

    socket.on("socketJoin", (userId) => {
        if (!socket.rooms.has(userId.toString())) {
            console.log("roomJoin-->>>", userId);
            socket.join(userId.toString());
        }
    });

    socket.on("socketLeave", (userId) => {

        if (socket.rooms.has(userId.toString())) {
            console.log("roomLeave-->>>", userId);
            socket.leave(userId.toString());
        }
    });

    socket.on("userOnline", async (userId) => {
        await UserMaster.updateOne({ _id: userId }, { $set: { is_online: true } });
    });

    socket.on("userOffline", async (userId) => {
        await UserMaster.updateOne({ _id: userId }, { $set: { is_online: false } });
    });

    socket.on('fetchPlaces', (address) => {
        const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${address}&key=${PLACES_APIKEY}`;
        https.get(url, (response) => {
            let data = '';
            response.on('data', (chunk) => {
                data += chunk;
            });
            response.on('end', () => {
                try {
                    const parsedData = JSON.parse(data);
                    socket.emit('placesResponse', parsedData);
                } catch (error) {
                    console.error('Error parsing response:', error);
                    socket.emit('placesError', 'Failed to parse response data');
                }
            });
        }).on('error', (error) => {
            console.error('Error fetching places:', error);
            socket.emit('placesError', 'Error fetching places data');
        });
    });

    socket.on('getLatLong', (place_id) => {
        const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place_id}&key=${PLACES_APIKEY}`;
        https.get(url, (response) => {
            let data = '';
            response.on('data', (chunk) => {
                data += chunk;
            });
            response.on('end', () => {
                try {
                    const parsedData = JSON.parse(data);
                    socket.emit('setLatLong', parsedData);
                } catch (error) {
                    console.error('Error parsing response:', error);
                    socket.emit('setLatLong', 'Failed to parse response data');
                }
            });
        }).on('error', (error) => {
            console.error('Error fetching places:', error);
            socket.emit('setLatLong', 'Error fetching places data');
        });
    });

    socket.on('getCountData', async () => {
        let result = await adminCtrl.countData()
        socket.to(commonConfig.admin_id.toString()).emit("setCountData", { resData: result });
        socket.emit("setCountData", { resData: result });
    })

    socket.on('openChat', async (login_id, receiver_id) => {
        await UserMaster.findOneAndUpdate({ _id: login_id }, { is_on_chat: receiver_id }, { new: true })
    });

    socket.on('openAdminChat', async (user_id) => {
        await UserMaster.updateMany({ is_on_chat_admin: true }, { is_on_chat_admin: false }, { new: true })
        await UserMaster.findOneAndUpdate({ _id: user_id }, { is_on_chat_admin: true }, { new: true })
    })

    socket.on('closeAdminChat', async () => {
        await UserMaster.updateMany({ is_on_chat_admin: true }, { is_on_chat_admin: false }, { new: true })
        // await UserMaster.findOneAndUpdate({ _id: user_id }, { is_on_chat_admin: false }, { new: true })
    })


    socket.on('closeChat', async (login_id) => {
        await UserMaster.findOneAndUpdate({ _id: login_id }, { is_on_chat: null }, { new: true })
    });

    socket.on('unReadChatCount', async (login_id) => {
        let unReadCount = await MessageMaster.find({ receiverId: login_id, senderId: commonConfig.admin_id, seen: 'false' });
        socket.emit("ChatCount", { resData: unReadCount.length });
    });

    socket.on('ReadChat', async (login_id) => {
        await MessageMaster.updateMany({ receiverId: login_id, senderId: commonConfig.admin_id, seen: 'false' }, { seen: 'true' }, { new: true });
    });

    socket.on('unReadNotifiCount', async (login_id) => {
        if (login_id) {

            let unReadCount = await NotificationMaster.countDocuments({ receiver_id: login_id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });
            let generalCount = await NotificationMaster.countDocuments({ receiver_id: login_id, is_read: 'false', notiType: { $in: ["We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });
            let personalCount = await NotificationMaster.countDocuments({ receiver_id: login_id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event", "We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });

            socket.to(login_id.toString()).emit("setNotifiCount", { resData: { unReadCount, generalCount, personalCount } });
            socket.emit("setNotifiCount", { resData: { unReadCount, generalCount, personalCount } });
        }
    });
    socket.on('unReadNotifiCountArr', async (login_id_array, is_send_all, event_id) => {
        if (login_id_array.length > 0) {
            for (ids of login_id_array) {
                let unReadCount = await NotificationMaster.countDocuments({ receiver_id: ids, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });
                let generalCount = await NotificationMaster.countDocuments({ receiver_id: ids, is_read: 'false', notiType: { $in: ["We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });
                let personalCount = await NotificationMaster.countDocuments({ receiver_id: ids, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event", "We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });

                socket.to(ids.toString()).emit("setNotifiCount", { resData: { unReadCount, generalCount, personalCount } });
            }
        }

        if (is_send_all) {
            // Fetch all active members from UserMaster (Selecting only necessary fields)
            let userList = await UserMaster.find(
                {
                    deleted_at: null,
                    freeze: false,
                    freeze_at: null,
                    is_admin_approved: 'approved',
                    user_type: "member"
                },
                { _id: 1, device_token: 1, is_general_alert: 1 } // Fetch only necessary fields
            );


            // Fetch all guests who are already part of the event (Directly using $nin in query)
            let eventGuestUserIds = await GuestMaster.distinct("user_id", {
                event_id: event_id,
                status: { $nin: ["accepted", "pending", "attended", "unattended"] }
            });


            // Convert guest IDs into a Set for faster lookup
            let eventGuestUserSet = new Set(eventGuestUserIds.map(id => id.toString()));

            // Filter out users who are already part of the event
            let eligibleUsers = userList.filter(user => !eventGuestUserSet.has(user._id.toString()) && user?.is_general_alert).map(user => user._id);

            for (ids of eligibleUsers) {
                let unReadCount = await NotificationMaster.countDocuments({ receiver_id: ids, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });
                let generalCount = await NotificationMaster.countDocuments({ receiver_id: ids, is_read: 'false', notiType: { $in: ["We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });
                let personalCount = await NotificationMaster.countDocuments({ receiver_id: ids, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event", "We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });

                socket.to(ids.toString()).emit("setNotifiCount", { resData: { unReadCount, generalCount, personalCount } });
            }
        }
    });

    socket.on('ReadNotifi', async (login_id, type) => {
        // await NotificationMaster.updateMany({ receiver_id: login_id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } }, { is_read: 'true' }, { new: true });
        if (type == "general") {
            await NotificationMaster.updateMany({ receiver_id: login_id, is_read: 'false', notiType: { $in: ["We Still Have Spaces", "New Venue", "Custom Template", "Other Options!"] } }, { is_read: 'true' }, { new: true });
        }

        if (type == "personal") {
            await NotificationMaster.updateMany({ receiver_id: login_id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event", "We Still Have Spaces", "New Venue", "Custom Template", "Other Options!"] } }, { is_read: 'true' }, { new: true });
        }

    });

    socket.on('unReadInviteCount', async (login_id_array) => {
        for (receiverid of login_id_array) {
            let unReadInviteCount = await NotificationMaster.find({ receiver_id: receiverid, is_read: 'false', notiType: { $in: ["Invited In Event", "Accepted In Event"] } });
            await socket.to(receiverid.toString()).emit("setInviteCount", { resInviteData: unReadInviteCount.length });
            await socket.emit("setInviteCount", { resInviteData: unReadInviteCount.length });
        }
    });
    socket.on('unReadInviteCountAPP', async (login_id) => {
        let unReadInviteCount = await NotificationMaster.find({ receiver_id: login_id, is_read: 'false', notiType: { $in: ["Invited In Event", "Accepted In Event"] } });
        socket.to(login_id.toString()).emit("setInviteCount", { resInviteData: unReadInviteCount.length });
        socket.emit("setInviteCount", { resInviteData: unReadInviteCount.length });
    });

    socket.on('unReadAdminNotifi', async (login_id) => {
        let unReadNotifi = await AdminNotificationMaster.find({ receiver_id: login_id, is_read: 'false' });
        socket.to(login_id.toString()).emit("setAdminNotifi", { resAdminNotifiData: unReadNotifi.length });
        socket.emit("setAdminNotifi", { resAdminNotifiData: unReadNotifi.length });
    });

    socket.on('newEventStatus', async (login_id) => {
        socket.broadcast.emit("setNewEventStatus", { eventResData: true });

        // socket.to(login_id.toString()).emit("setNewEventStatus", { eventResData: true });
        // socket.emit("setNewEventStatus", { eventResData: true });
    });

    // socket.on('newEventRefresh', async () => {
    //     socket.broadcast.emit("setNewEventRefresh", { eventResData: true });
    // });
    // socket.on('ReadInvite', async (login_id) => {
    //     await NotificationMaster.updateMany({ receiver_id: login_id, is_read: 'false', notiType: { $in: ["Invited In Event", "Accepted In Event"] } }, { is_read: 'true' }, { new: true });
    // });

    socket.on("sendMessageToSelected", async (senderId, receiverIds, message, type, userType) => {
        try {

            let sender_id = senderId;
            // let mainAdminData = await AdminMaster.findOne({ is_sub: false })
            // sender_id = mainAdminData?._id || commonConfig.admin_id;

            if (userType == "admin" && (!senderId || senderId == "" || senderId == null)) {
                let mainAdminData = await AdminMaster.findOne({ is_sub: false })
                sender_id = mainAdminData?._id || commonConfig.admin_id
            }

            let receiverAllID = [];
            if (receiverIds) {
                receiverAllID = receiverIds.split(",")
            } else {
                let allUser = await UserMaster.find({ user_type: userType, deleted_at: null, freeze: false }).select("_id")
                receiverAllID = allUser.map(item => item._id.toString());
            }

            if (receiverAllID && receiverAllID.length > 0) {
                for (let receiverId of receiverAllID) {

                    let messageCreate = await MessageMaster.create({
                        senderId: sender_id,
                        receiverId: receiverId,
                        message: message,
                        type: type,
                        userType: "admin",
                        is_help_full: null
                    });

                    let msgObj = {
                        _id: messageCreate?._id,
                        senderId: messageCreate?.senderId,
                        receiverId: messageCreate?.receiverId,
                        message: messageCreate?.type == "image" ? `${global.APP_URL}/public/chat_img/${messageCreate?.message}` : messageCreate?.message,
                        type: messageCreate?.type,
                        userType: "admin",
                        created_at: messageCreate?.created_at,
                        is_help_full: null
                    };

                    // let senderUserDetails = await UserMaster.findOne({ _id: senderId });
                    let receiverUserDetails = await UserMaster.findOne({ _id: receiverId });

                    await UserMaster.findOneAndUpdate({ _id: receiverId }, { $set: { is_admin_chat_enable: true, admin_chat_enabled_at: new Date() } });

                    if (receiverUserDetails && receiverUserDetails.device_token) {
                        await sendFirebaseNotification(
                            receiverUserDetails.device_token,
                            "La Dolce Vita Entertainment",
                            'Sent You a Message'
                        );
                    }

                    // Emit to each receiver
                    socket.to(receiverId.toString()).emit("setNewToSelectedMessage", {
                        resData: msgObj,
                    });

                    let unReadCount = await MessageMaster.find({ receiverId: receiverId, senderId: commonConfig.admin_id, seen: 'false' });
                    if (unReadCount && unReadCount.length > 0) {
                        socket.to(receiverId.toString()).emit("ChatCount", { unreadNotifi: unReadCount.length });
                    }
                }
            }

        } catch (error) {
            let errorMsg = error.message ?? "Somethig went wrong";
            socket.emit("error", errorMsg);
        }
    });

    socket.on("sendMessage", async (senderId, receiverId, message, type, userType) => {
        try {
            let sender_id = senderId;
            if (userType == "admin" && (!senderId || senderId == "" || senderId == null)) {
                let mainAdminData = await AdminMaster.findOne({ is_sub: false })
                sender_id = mainAdminData?._id || commonConfig.admin_id
            }


            const senderUserDetails = await UserMaster.findOne({ _id: senderId })
            const receiverUserDetails = await UserMaster.findOne({ _id: receiverId })

            let seenStatus = "true";

            if (userType !== "admin") {
                const now = new Date();

                const checkIsAdminChatEnabled = await UserMaster.findOne({
                    _id: senderId,
                    is_admin_chat_enable: true,
                    admin_chat_enabled_at: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
                });
                if (checkIsAdminChatEnabled) {
                    seenStatus = "false";
                }

                if (checkIsAdminChatEnabled?.is_on_chat_admin) {
                    seenStatus = "true";
                }
            }

            if (userType == "admin") {
                const now = new Date();

                const checkIsAdminChatEnabled = await UserMaster.findOne({
                    _id: receiverId,
                    is_admin_chat_enable: true,
                    admin_chat_enabled_at: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
                });

                if (!checkIsAdminChatEnabled) {
                    await UserMaster.findOneAndUpdate({ _id: receiverId }, { $set: { is_admin_chat_enable: true, admin_chat_enabled_at: new Date() } });
                }
            }

            let messageCreate = await MessageMaster.create({
                senderId: sender_id,
                receiverId: receiverId,
                message: message,
                type: type,
                userType: userType,
                seen: userType === "admin" ? "false" : seenStatus,
                is_help_full: null

                // seen: receiverUserDetails.is_on_chat != senderId ? true : false
            });

            let userDtl = await UserMaster.aggregate([
                {
                    $match: { _id: ObjectId(senderId) }
                },
                {
                    $project: {
                        user_name: 1,
                        company_name: 1,
                        profile: {
                            $concat: [global.APP_URL, '/public/profile/', '$profile']
                        }
                    }
                }
            ]);

            let msgObj = {
                _id: messageCreate?._id,
                senderId: messageCreate?.senderId,
                receiverId: messageCreate?.receiverId,
                message: messageCreate?.type == "image" ? `${global.APP_URL}/public/chat_img / ${messageCreate?.message}` : messageCreate?.message,
                type: messageCreate?.type,
                userType: messageCreate?.userType,
                created_at: messageCreate?.created_at,
                user_data: userDtl.length > 0 ? userDtl[0] : {},
                seen: messageCreate?.seen,
                is_help_full: null
            };



            if (receiverUserDetails && receiverUserDetails.device_token != "" && receiverUserDetails.is_on_chat != senderId) {
                await sendFirebaseNotification(receiverUserDetails.device_token, "La Dolce Vita Entertainment", msgObj?.message);
            }

            let getSenderdata;

            if (userType == "admin") {
                getSenderdata = await UserMaster.findOne({ _id: receiverId });
            } else {
                getSenderdata = await UserMaster.findOne({ _id: senderId });
            }

            socket.to(receiverId.toString()).emit("setNewMessage", {
                resData: msgObj,
                adminSessionOn: getSenderdata?.is_admin_chat_enable ? true : false
            });

            if (userType !== "admin") {

                const now = new Date();

                const checkIsAdminChatEnabled = await UserMaster.findOne({
                    _id: senderId,
                    is_admin_chat_enable: true,
                    admin_chat_enabled_at: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
                });
                const senderData = await UserMaster.findOne({
                    _id: senderId,
                });

                if (!checkIsAdminChatEnabled && senderData?.AI_response_count < 3) {

                    const userData = await UserMaster.findOne({ _id: senderId });
                    const response = await openai.chat.completions.create({
                        model: "gpt-3.5-turbo",
                        messages: [
                            { role: "system", content: loadSystemPrompt(userData.user_name) },
                            { role: "user", content: message },
                        ],
                        temperature: 0.7,
                        max_tokens: 1000,
                        presence_penalty: 0.6,
                        frequency_penalty: 0.3
                    });

                    const reply = response?.choices[0]?.message?.content;

                    let messageCreate = await MessageMaster.create({
                        senderId: receiverId,
                        receiverId: senderId,
                        message: reply,
                        type: "text",
                        userType: 'admin',
                        seen: "true",
                        is_ai_msg: true,
                        is_help_full: null

                    });

                    let msgObj = {
                        _id: messageCreate?._id,
                        senderId: messageCreate?.senderId,
                        receiverId: messageCreate?.receiverId,
                        message: reply,
                        type: "text",
                        userType: 'admin',
                        created_at: messageCreate?.created_at,
                        user_data: {},
                        seen: messageCreate?.seen,
                        is_ai_msg: true,
                        is_help_full: null

                    };

                    const getSenderdata = await UserMaster.findOne({ _id: senderId });

                    await UserMaster.findOneAndUpdate({ _id: senderId }, { $inc: { AI_response_count: 1 } });

                    socket.emit("setNewMessage", { resData: msgObj, adminSessionOn: getSenderdata?.is_admin_chat_enable ? true : false });
                    socket.to(messageCreate?.senderId.toString()).emit("setNewMessageFroAI", { resData: msgObj, adminSessionOn: getSenderdata?.is_admin_chat_enable ? true : false });

                }

                if (!checkIsAdminChatEnabled && senderData?.AI_response_count >= 3) {
                    let messageCreate = await MessageMaster.create({
                        senderId: receiverId,
                        receiverId: senderId,
                        message: "Your query has been received and is important to us. One of our team members will get in touch with you within the next 24 hours.",
                        type: "text",
                        userType: 'admin',
                        seen: "true",
                        is_ai_msg: true,
                        is_help_full: true
                    });

                    let msgObj = {
                        _id: messageCreate?._id,
                        senderId: messageCreate?.senderId,
                        receiverId: messageCreate?.receiverId,
                        message: "Your query has been received and is important to us. One of our team members will get in touch with you within the next 24 hours.",
                        type: "text",
                        userType: 'admin',
                        created_at: messageCreate?.created_at,
                        user_data: {},
                        seen: messageCreate?.seen,
                        is_ai_msg: true,
                        is_help_full: true
                    };

                    await UserMaster.findOneAndUpdate({ _id: senderId }, { is_admin_chat_enable: true, admin_chat_enabled_at: new Date() });

                    socket.emit("setNewMessage", { resData: msgObj, adminSessionOn: true });
                    socket.to(messageCreate?.senderId.toString()).emit("setNewMessageFroAI", { resData: msgObj, adminSessionOn: true });
                }
            }

            let unReadCount = await MessageMaster.find({ receiverId: receiverId, senderId: commonConfig.admin_id, seen: 'false' });
            if (unReadCount && unReadCount.length > 0) {
                socket.to(receiverId.toString()).emit("ChatCount", { unreadNotifi: unReadCount.length });
            }

        } catch (error) {
            let errorMsg = error.message ?? "Somethig went wrong";
            socket.emit("error", errorMsg);
        }
    });

    socket.on("onAdminSession", async (userId, adminId, messageId, is_help_full) => {
        try {

            let sender_id = adminId;
            if (!sender_id) {
                const mainAdminData = await AdminMaster.findOne({ is_sub: false }).lean();

                sender_id = mainAdminData?._id || commonConfig.admin_id;
            }

            await MessageMaster.findOneAndUpdate({ _id: messageId }, { is_help_full: is_help_full }, { new: true });

            if (!is_help_full) {
                const botMessage = await MessageMaster.create({
                    senderId: sender_id,
                    receiverId: userId,
                    message: "We apologize for any inconvenience. Your request has been escalated, and our support team will contact you within 24 hours.",
                    type: "text",
                    userType: "admin",
                    seen: "true",
                    is_ai_msg: true,
                    is_help_full: true
                });
                const botMsgObj = {
                    _id: botMessage?._id,
                    senderId: botMessage.senderId,
                    receiverId: botMessage.receiverId,
                    message: "We apologize for any inconvenience. Your request has been escalated, and our support team will contact you within 24 hours.",
                    type: "text",
                    userType: "admin",
                    created_at: botMessage.created_at,
                    user_data: {},
                    seen: botMessage.seen,
                    is_ai_msg: true,
                    is_help_full: true
                };

                const userObjectId = new ObjectId(userId);
                await UserMaster.findOneAndUpdate({ _id: userObjectId }, { is_admin_chat_enable: true, admin_chat_enabled_at: new Date() }, { new: true }).lean();

                const getSenderdata = await UserMaster.findOne({ _id: userId });

                socket.emit("setNewMessage", { resData: botMsgObj, adminSessionOn: getSenderdata?.is_admin_chat_enable ? true : false });

                socket.in(adminId.toString()).emit("setNewMessageFroAI", { resData: botMsgObj, adminSessionOn: getSenderdata?.is_admin_chat_enable ? true : false });

            } else {
                const botMessage = await MessageMaster.create({
                    senderId: sender_id,
                    receiverId: userId,
                    message: "We're glad the response was helpful. If you have any more questions, feel free to ask.",
                    type: "text",
                    userType: "admin",
                    seen: "false",
                    is_ai_msg: true,
                    is_help_full: true
                });
                const botMsgObj = {
                    _id: botMessage?._id,
                    senderId: botMessage.senderId,
                    receiverId: botMessage.receiverId,
                    message: "We're glad the response was helpful. If you have any more questions, feel free to ask.",
                    type: "text",
                    userType: "admin",
                    created_at: botMessage.created_at,
                    user_data: {},
                    seen: botMessage.seen,
                    is_ai_msg: true,
                    is_help_full: true
                };

                const getSenderdata = await UserMaster.findOne({ _id: userId });

                socket.emit("setNewMessage", { resData: botMsgObj, adminSessionOn: getSenderdata?.is_admin_chat_enable ? true : false });

                socket.in(adminId.toString()).emit("setNewMessageFroAI", { resData: botMsgObj, adminSessionOn: getSenderdata?.is_admin_chat_enable ? true : false });
            }
        } catch (error) {
            socket.emit("error", error?.message || "Something went wrong");
        }
    })


    socket.on("getChatUserList", async (senderId, user_type, type, search, page, limit) => {
        try {
            let loginUserId = senderId;
            if (!loginUserId) {
                const mainAdminData = await AdminMaster.findOne({ is_sub: false }).lean();
                loginUserId = mainAdminData?._id || commonConfig.admin_id;
            }

            loginUserId = loginUserId.toString();
            if (!socket.rooms[loginUserId]) {
                socket.join(loginUserId);
            }

            const loginUserObjectId = new ObjectId(loginUserId);

            const searchMatch = search
                ? { "userData.user_name": { $regex: search, $options: 'i' } }
                : { "userData.user_type": user_type };

            const messageListPage = parseInt(page) || 1;
            const messageListLimit = parseInt(limit) || 10;
            const skip = (messageListPage - 1) * messageListLimit;

            // Get unread counts grouped by user_type
            const unreadCounts = await MessageMaster.aggregate([
                { $match: { receiverId: loginUserObjectId, seen: 'false' } },
                {
                    $lookup: {
                        from: "user_master",
                        localField: "senderId",
                        foreignField: "_id",
                        as: "userData"
                    }
                },
                { $unwind: "$userData" },
                {
                    $group: {
                        _id: "$userData.user_type",
                        users: { $addToSet: "$senderId" }
                    }
                },
                {
                    $project: {
                        user_type: "$_id",
                        count: { $size: "$users" }
                    }
                }
            ]);

            let venueCount = 0;
            let memberCount = 0;
            unreadCounts.forEach((entry) => {
                if (entry.user_type === "venue") venueCount = entry.count;
                if (entry.user_type === "member") memberCount = entry.count;
            });

            const messageMatch = (type === 'unread')
                ? { receiverId: loginUserObjectId, seen: 'false' }
                : {
                    $or: [
                        { senderId: loginUserObjectId },
                        { receiverId: loginUserObjectId }
                    ]
                };

            const basePipeline = [
                { $match: messageMatch },
                { $sort: { _id: -1 } },
                {
                    $group: {
                        _id: {
                            $cond: [
                                { $gt: ["$senderId", "$receiverId"] },
                                { senderId: "$senderId", receiverId: "$receiverId" },
                                { senderId: "$receiverId", receiverId: "$senderId" }
                            ]
                        },
                        latestMessage: { $first: "$$ROOT" }
                    }
                },
                {
                    $addFields: {
                        chatUser: {
                            $cond: [
                                { $eq: ["$_id.senderId", loginUserObjectId] },
                                "$_id.receiverId",
                                "$_id.senderId"
                            ]
                        }
                    }
                },
                {
                    $lookup: {
                        from: "user_master",
                        localField: "chatUser",
                        foreignField: "_id",
                        as: "userData"
                    }
                },
                { $unwind: "$userData" },
                { $match: searchMatch },
                {
                    $lookup: {
                        from: "message_master",
                        let: { chatUser: "$chatUser" },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ["$senderId", "$$chatUser"] },
                                            { $eq: ["$receiverId", loginUserObjectId] },
                                            { $eq: ["$seen", "false"] }
                                        ]
                                    }
                                }
                            },
                            { $count: "unreadCount" }
                        ],
                        as: "unreadMessages"
                    }
                },
                {
                    $addFields: {
                        unreadCount: {
                            $ifNull: [{ $arrayElemAt: ["$unreadMessages.unreadCount", 0] }, 0]
                        }
                    }
                },
                {
                    $project: {
                        user_id: "$userData._id",
                        user_type: "$userData.user_type",
                        userName: "$userData.user_name",
                        lastName: "$userData.last_name",
                        companyName: "$userData.company_name",
                        unreadCount: 1,
                        profile: {
                            $cond: [
                                { $ifNull: ["$userData.profile", false] },
                                { $concat: [global.APP_URL, '/public/profile/', "$userData.profile"] },
                                "$$REMOVE"
                            ]
                        },
                        message: {
                            $cond: {
                                if: { $eq: ["$latestMessage.type", "image"] },
                                then: { $concat: [global.APP_URL, '/public/chat_img/', "$latestMessage.message"] },
                                else: "$latestMessage.message"
                            }
                        },
                        time: "$latestMessage.created_at",
                        adminSessionOn: {
                            $ifNull: ["$userData.is_admin_chat_enable", false]
                        }
                    }
                }
            ];

            // Use $facet to get both total count and paginated result in one query
            const result = await MessageMaster.aggregate([
                ...basePipeline,
                {
                    $facet: {
                        paginatedResult: [
                            { $sort: { time: -1 } },
                            { $skip: skip },
                            { $limit: messageListLimit }
                        ],
                        totalCount: [
                            { $count: "count" }
                        ]
                    }
                }
            ]);

            const paginatedResult = result[0].paginatedResult;
            const totalData = result[0].totalCount.length > 0 ? result[0].totalCount[0].count : 0;

            socket.emit("setChatUserList", {
                resData: paginatedResult,
                venue_count: venueCount,
                member_count: memberCount,
                totalData,
                type,
                user_type
            });

        } catch (error) {
            console.error("errorMsg-setChatUserlist->>", error);
            socket.emit("error", error.message ?? "Something went wrong");
        }
    });

    socket.on('getNewChatCount', async (login_id) => {

        let loginId = login_id;
        let admin = await AdminMaster.findOne({ _id: login_id });
        if (admin && admin.is_sub == true) {
            loginId = commonConfig.admin_id
        }

        const [venueCount, memberCount] = await Promise.all([
            MessageMaster.aggregate([
                { $match: { receiverId: ObjectId(loginId), seen: 'false' } },
                {
                    $addFields: {
                        chatUser: "$senderId",
                    },
                },
                {
                    $lookup: {
                        from: "user_master",
                        localField: "chatUser",
                        foreignField: "_id",
                        as: "userData",
                    },
                },
                { $match: { "userData.user_type": "venue" } },
                {
                    $group: {
                        _id: "$chatUser", // Group by unique chat users
                    },
                },
                { $count: "count" },
            ]).then((res) => (res.length > 0 ? res[0].count : 0)),

            MessageMaster.aggregate([
                { $match: { receiverId: ObjectId(loginId), seen: 'false' } },
                {
                    $addFields: {
                        chatUser: "$senderId",
                    },
                },
                {
                    $lookup: {
                        from: "user_master",
                        localField: "chatUser",
                        foreignField: "_id",
                        as: "userData",
                    },
                },
                { $match: { "userData.user_type": "member" } },
                {
                    $group: {
                        _id: "$chatUser", // Group by unique chat users
                    },
                },
                { $count: "count" },
            ]).then((res) => (res.length > 0 ? res[0].count : 0)),
        ]);

        let unReadCount = {
            venue: venueCount,
            member: memberCount
        }

        socket.emit("setNewChatCount", { unReadCount });
    })

    // socket.on("getChatUserList", async (user_type, search) => {
    //     try {
    //         let mainAdminData = await AdminMaster.findOne({ is_sub: false });
    //         let loginUserId = mainAdminData?._id || commonConfig.admin_id;

    //         if (!socket.rooms.hasOwnProperty(loginUserId.toString())) {
    //             socket.join(loginUserId.toString());
    //         }

    //         let matchQuery = { "userData.user_type": user_type };
    //         if (search) {
    //             matchQuery = {
    //                 "userData.user_name": { $regex: search, $options: 'i' },
    //             };
    //         }

    //         // Refine venue_count and member_count queries for only unread messages
    //         const [venueCount, memberCount] = await Promise.all([
    //             MessageMaster.aggregate([
    //                 { $match: { receiverId: loginUserId, seen: 'false' } },
    //                 {
    //                     $addFields: {
    //                         chatUser: "$senderId",
    //                     },
    //                 },
    //                 {
    //                     $lookup: {
    //                         from: "user_master",
    //                         localField: "chatUser",
    //                         foreignField: "_id",
    //                         as: "userData",
    //                     },
    //                 },
    //                 { $match: { "userData.user_type": "venue" } },
    //                 {
    //                     $group: {
    //                         _id: "$chatUser", // Group by unique chat users
    //                     },
    //                 },
    //                 { $count: "count" },
    //             ]).then((res) => (res.length > 0 ? res[0].count : 0)),

    //             MessageMaster.aggregate([
    //                 { $match: { receiverId: loginUserId, seen: 'false' } },
    //                 {
    //                     $addFields: {
    //                         chatUser: "$senderId",
    //                     },
    //                 },
    //                 {
    //                     $lookup: {
    //                         from: "user_master",
    //                         localField: "chatUser",
    //                         foreignField: "_id",
    //                         as: "userData",
    //                     },
    //                 },
    //                 { $match: { "userData.user_type": "member" } },
    //                 {
    //                     $group: {
    //                         _id: "$chatUser", // Group by unique chat users
    //                     },
    //                 },
    //                 { $count: "count" },
    //             ]).then((res) => (res.length > 0 ? res[0].count : 0)),
    //         ]);

    //         // Get chat list filtered by user_type
    //         const result = await MessageMaster.aggregate([
    //             { $match: { $or: [{ senderId: new ObjectId(loginUserId) }, { receiverId: new ObjectId(loginUserId) }] } },
    //             { $sort: { _id: -1 } },
    //             {
    //                 $group: {
    //                     _id: {
    //                         $cond: [
    //                             { $gt: ["$senderId", "$receiverId"] },
    //                             { senderId: "$senderId", receiverId: "$receiverId" },
    //                             { senderId: "$receiverId", senderId: "$senderId" },
    //                         ],
    //                     },
    //                     latestMessage: { $first: "$$ROOT" },
    //                 },
    //             },
    //             {
    //                 $addFields: {
    //                     chatUser: {
    //                         $first: {
    //                             $setDifference: [
    //                                 ["$_id.senderId", "$_id.receiverId"],
    //                                 [new ObjectId(loginUserId)],
    //                             ],
    //                         },
    //                     },
    //                 },
    //             },
    //             {
    //                 $lookup: {
    //                     from: "user_master",
    //                     localField: "chatUser",
    //                     foreignField: "_id",
    //                     as: "userData",
    //                 },
    //             },
    //             { $match: matchQuery },
    //             {
    //                 $lookup: {
    //                     from: "message_master",
    //                     let: { chatUser: "$chatUser" },
    //                     pipeline: [
    //                         {
    //                             $match: {
    //                                 $expr: {
    //                                     $and: [
    //                                         { $eq: ["$senderId", "$$chatUser"] },
    //                                         { $eq: ["$receiverId", new ObjectId(loginUserId)] },
    //                                         { $eq: ["$seen", 'false'] },
    //                                     ],
    //                                 },
    //                             },
    //                         },
    //                         {
    //                             $count: "unreadCount",
    //                         },
    //                     ],
    //                     as: "unreadMessages",
    //                 },
    //             },
    //             {
    //                 $addFields: {
    //                     unreadCount: { $ifNull: [{ $arrayElemAt: ["$unreadMessages.unreadCount", 0] }, 0] },
    //                 },
    //             },
    //             {
    //                 $project: {
    //                     profile: {
    //                         $cond: {
    //                             if: { $ne: [{ $first: "$userData.profile" }, null] },
    //                             then: { $concat: [global.APP_URL, '/public/profile/', { $first: "$userData.profile" }] },
    //                             else: "$$REMOVE",
    //                         },
    //                     },
    //                     unreadCount: 1,
    //                     user_id: { $arrayElemAt: ["$userData._id", 0] },
    //                     user_type: { $arrayElemAt: ["$userData.user_type", 0] },
    //                     userName: { $concat: [{ $first: "$userData.user_name" }] },
    //                     message: {
    //                         $cond: {
    //                             if: { $eq: ["$latestMessage.type", "image"] },
    //                             then: { $concat: [global.APP_URL, '/public/chat_img/', "$latestMessage.message"] },
    //                             else: "$latestMessage.message",
    //                         },
    //                     },
    //                     time: "$latestMessage.created_at",
    //                 },
    //             },
    //             { $sort: { time: -1 } },
    //         ]);
    //         const finalRes = result.map((user) => ({
    //             user_id: user.user_id,
    //             user_type: user.user_type,
    //             profile: user.profile,
    //             userName: user.userName,
    //             message: user.message,
    //             time: user.time,
    //             unReadCount: user.unreadCount,
    //         }));

    //         socket.emit("setChatUserList", { resData: finalRes, venue_count: venueCount, member_count: memberCount });
    //     } catch (error) {
    //         console.log("errorMsg-setChatUserlist->>", error);
    //         let errorMsg = error.message ?? "Something went wrong";
    //         socket.emit("error", errorMsg);
    //     }
    // });

    socket.on("getMessageList", async (loginUserId, receiverId, page, limit, userType) => {
        try {
            if (!socket.rooms.hasOwnProperty(receiverId)) {
                socket.join(receiverId);
            }

            let login_user_id = loginUserId;
            // if (userType == "admin" || !loginUserId || loginUserId == "" || loginUserId == null) {
            if (userType == "admin" && (!loginUserId || loginUserId == "" || loginUserId == null)) {
                let mainAdminData = await AdminMaster.findOne({ is_sub: false })
                login_user_id = mainAdminData?._id || commonConfig.admin_id
            }

            // console.log(userType, login_user_id, receiverId);

            let messagePage = page || 1;
            let messageLimit = limit || 10;
            let skip = (messagePage - 1) * messageLimit;


            await MessageMaster.updateMany({ receiverId: login_user_id, senderId: receiverId }, { seen: 'true' }, { new: true })

            let totalData = await MessageMaster.countDocuments({ $or: [{ $and: [{ senderId: new ObjectId(login_user_id) }, { receiverId: new ObjectId(receiverId) },], }, { $and: [{ senderId: new ObjectId(receiverId) }, { receiverId: new ObjectId(login_user_id) }] }] })
            // let totalData = await MessageMaster.countDocuments({ $or: [{ $and: [{ senderId: new ObjectId(loginUserId) }, { receiverId: new ObjectId(receiverId) },], }, { $and: [{ senderId: new ObjectId(receiverId) }, { receiverId: new ObjectId(loginUserId) }] }] })
            const MessageData = await MessageMaster.aggregate([
                {
                    $match: {
                        $or: [
                            {
                                $and: [
                                    { senderId: new ObjectId(login_user_id) },
                                    { receiverId: new ObjectId(receiverId) },
                                ],
                            },
                            {
                                $and: [
                                    { senderId: new ObjectId(receiverId) },
                                    { receiverId: new ObjectId(login_user_id) },
                                ],
                            },
                        ],
                    },
                },
                {
                    $addFields: {
                        message: {
                            $cond: {
                                if: { $eq: ["$type", "image"] },
                                then: { $concat: [global.APP_URL + '/public/chat_img/', '$message'] },
                                else: "$message",
                            },
                        },
                    },
                },
                {
                    $project: {
                        senderId: 1,
                        receiverId: 1,
                        message: 1,
                        userType: 1,
                        created_at: 1,
                        type: 1,
                        is_ai_msg: { $ifNull: ["$is_ai_msg", false] },
                        is_help_full: 1
                    },
                },
                { $sort: { _id: -1 } },
                { $skip: Number(skip) },
                { $limit: Number(messageLimit) },
            ]);

            let getSenderdata;
            if (userType == "admin") {
                getSenderdata = await UserMaster.findOne({ _id: receiverId });
            } else {
                getSenderdata = await UserMaster.findOne({ _id: loginUserId });
            }

            let result = {
                totalRecords: totalData,
                messageList: MessageData
            }
            socket.emit("setMessageList", { resData: result, adminSessionOn: getSenderdata?.is_admin_chat_enable || false });
        } catch (error) {
            console.log("errorMsg-setChatUserlist->>", error);
            let errorMsg = error.message ?? "Somethig went wrong";
            socket.emit("error", errorMsg);
        }
    });

    // Join event room
    socket.on('joinEvent', async (eventId, userId) => {

        const event = await EventMaster.findById({ _id: ObjectId(eventId) });

        if (!event || moment().utc().isAfter(event.end_time)) {
            return socket.emit('error', 'Event is expired or invalid.');
        }

        const guest = await GuestMaster.findOne({ event_id: eventId, user_id: userId, status: { $nin: ['rejected', 'pending'] } });
        if (!guest) {
            return socket.emit('error', 'You are not an approved guest.');
        }

        socket.join(eventId.toString());
        socket.emit('joined', `Joined in event ${eventId}`);
    });

    // Send group message
    socket.on('sendGroupMessage', async (eventId, userId, message, type) => {
        const event = await EventMaster.findById({ _id: ObjectId(eventId) });
        if (!event || moment.utc().isAfter(event.end_time)) {
            return socket.emit('error', 'Event has ended.');
        }

        const guestWithUser = await GuestMaster.aggregate([
            {
                $match: {
                    event_id: ObjectId(eventId),
                    user_id: ObjectId(userId),
                    status: { $nin: ['rejected', 'pending'] }
                }
            },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'user_id',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            { $unwind: '$user' }
        ]);


        if (!guestWithUser) {
            return socket.emit('error', 'You are not an approved guest.');
        }


        const create = await GroupMessageMaster.create({
            event_id: eventId,
            user_id: userId,
            message,
            read_by: [userId],
            type
        });

        let msgObj = {
            ...create._doc,
            user_name: guestWithUser[0].user.user_name,
        };

        if (type == "image") {
            msgObj.message = `${global.APP_URL}/public/chat_img/${message}`;
        }

        socket.to(eventId.toString()).emit('newGroupMessage', msgObj);

        const guestList = await GuestMaster.find({
            event_id: eventId,
            user_id: { $ne: userId },
            status: { $nin: ['rejected', 'pending'] }
        }).populate({
            path: 'user_id',
            select: 'device_token user_name email'
        });

        for (const element of guestList) {
            const user_id = element.user_id._id;

            const userData = await UserMaster.findById({ _id: user_id }).select('is_on_chat');
            if (userData && !userData.is_on_chat) {
                const deviceToken = element.user_id.device_token;

                if (deviceToken) {
                    await sendFirebaseNotification(deviceToken, 'La Dolce Vita Entertainment', message)
                }
            }

            const unreadCount = await GroupMessageMaster.find({
                event_id: mongoose.Types.ObjectId(eventId),
                read_by: { $nin: [mongoose.Types.ObjectId(userId)] }
            });

            socket.to(user_id.toString()).emit('setUnreadGroupMessageCount', unreadCount.length);
        }
    });

    // Mark group messages as read
    socket.on('readGroupMessage', async (eventId, userId) => {
        await GroupMessageMaster.updateMany(
            { event_id: eventId, read_by: { $ne: userId } },
            { $addToSet: { read_by: userId } }
        );

        const unreadCount = await GroupMessageMaster.find({
            event_id: mongoose.Types.ObjectId(eventId),
            read_by: { $nin: [mongoose.Types.ObjectId(userId)] }
        });

        socket.emit('setUnreadGroupMessageCount', unreadCount.length);
    });

    // Get group message history
    socket.on('groupMessageHistory', async (eventId, page = 1, limit = 10) => {
        const groupMessages = await GroupMessageMaster.find({ event_id: ObjectId(eventId) })
            .sort({ created_at: -1 }).skip((page - 1) * limit).limit(limit)
            .populate({
                path: 'user_id',
                select: 'user_name email'
            });


        const groupMessagesRaw = groupMessages.map(msg => ({
            ...msg.toObject(),
            message: msg.type === 'image'
                ? `${global.APP_URL}/public/chat_img/${msg.message}`
                : msg.message
        }));
        const totalCount = await GroupMessageMaster.countDocuments({ event_id: ObjectId(eventId) });

        socket.emit('groupMessageHistoryData', { groupMessagesRaw, totalCount });
    });

    socket.on("unreadGroupMessageCount", async (eventId, userId) => {

        const unreadCount = await GroupMessageMaster.find({
            event_id: mongoose.Types.ObjectId(eventId),
            read_by: { $nin: [mongoose.Types.ObjectId(userId)] }
        });

        socket.emit('setUnreadGroupMessageCount', unreadCount.length);
    });
});
