const adminController = {};
const config = require('../../config/common.config');
const { statusCode } = require('../../config/common.config');
const jwt = require('jsonwebtoken');
const sendMail = require("../../utils/sendMail");
const { contactUsMail, registerMail, forgotPasswordMail } = require("../../utils/ContentProvider");
const fs = require('fs');
const ResponseFormatter = require('../../utils/response-formatter');
const formatter = new ResponseFormatter();
const { ObjectId } = require('mongodb')
const AdminMaster = require('../../models/AdminMaster');
const EventMaster = require('../../models/EventMaster');
const UserMaster = require('../../models/UserMaster');
const OccupationMaster = require('../../models/OccupationMaster');
const AdminNotificationMaster = require('../../models/AdminNotificationMaster');
const logger = require('../../utils/services/logger');
const stringUtils = require('../../utils/string_utils');
const moment = require('moment');
// const sendSMS = require('../../utils/sendSMS');

(async () => {
    try {
        let findAdmin = await AdminMaster.findOne({ email: "admin@gmail.com" })
        if (!findAdmin) {
            new AdminMaster({
                name: "admin",
                email: "admin@gmail.com",
                password: "12345678",
                ccode: "91",
                phone: "1234567891",
                is_sub: false
            }).save()
            return
        }
    } catch (error) {
        return error
    }
})();


adminController.addMultipleOccupations = async (req, res) => {
    try {

        const occupations = await OccupationMaster.insertMany(req.body.occupations);
        return res.send(formatter.formatResponse(occupations, statusCode.OK, "occupations_added", true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
}

adminController.login = async (req, res) => {
    let { email, password } = req.body
    try {
        let findAdmin = await AdminMaster.findOne({ email: email.toLowerCase() }).select('password email is_sub')

        if (!findAdmin) {
            return res.send(formatter.formatResponse({}, statusCode.UNAUTHORIZED, 'incorrect_email', false))
        }

        if (password === findAdmin.password) {
            let token = jwt.sign({ admin_id: findAdmin._id }, config.jwt.secret, { expiresIn: config.jwt.token_expiry })
            const responseData = {
                email: findAdmin.email,
                admin_id: config.admin_id,
                token,
                is_sub: findAdmin.is_sub,
            };

            return res.send(formatter.formatResponse(responseData, statusCode.OK, "login_success", true))
        }
        return res.send(formatter.formatResponse({}, statusCode.UNAUTHORIZED, 'incorrect_password', false))

    } catch (errorCode) {
        logger.error("Error in Admin Login API:->", errorCode)
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, errorCode, false))
    }
}


adminController.forgotPassword = async (req, res) => {
    let { email } = req.body;
    try {
        let randomOTP = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000

        let findAdmin = await AdminMaster.findOne({ email: email.toLowerCase() }).select('user_name')
        if (!findAdmin) {
            return res.send(formatter.formatResponse({}, 0, 'incorrect_email', false))
        }

        let updateOTP = await AdminMaster.findOneAndUpdate({ email: email.toLowerCase() }, { otp: randomOTP }, { new: true });
        if (!updateOTP) {
            return res.send(formatter.formatResponse({}, 0, 'otp_not_update', false))
        }

        let mailContent = forgotPasswordMail(findAdmin.user_name, randomOTP);
        sendMail(email.toLowerCase(), "Forgot Password", mailContent);
        return res.send(formatter.formatResponse({ randomOTP }, statusCode.OK, "otp_send", true))

    } catch (errorCode) {
        logger.error("Error in Admin Forgot Password API:->", errorCode)
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, errorCode, false))
    }
}

adminController.verifyOTP = async (req, res) => {
    let { otp, email } = req.body
    try {
        let findAdmin = await AdminMaster.findOne({ email: email.toLowerCase() })


        if (!findAdmin) {
            return res.send(formatter.formatResponse({}, 0, 'incorrect_email', false))
        }

        if (otp == findAdmin.otp) {
            if (findAdmin.otp != null) {
                findAdmin.otp = null
                findAdmin.save()
                return res.send(formatter.formatResponse({}, 1, "otp_verified", true))
            }
        } else {
            return res.send(formatter.formatResponse({}, 0, 'invalid_otp', false))
        }
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

adminController.resetPassword = async (req, res) => {
    let { email, new_password } = req.body;
    try {

        let adminDetails = await AdminMaster.findOneAndUpdate({ email: email.toLowerCase() }, { password: new_password }, { new: true });

        if (adminDetails) {
            return res.send(formatter.formatResponse({}, statusCode.OK, "password_change_success", true))
        }

        return res.send(formatter.formatResponse({}, statusCode.BAD_REQUEST, 'incorrect_email', false))

    } catch (errorCode) {
        logger.error("Error in Admin Reset Password API:->", errorCode)
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

adminController.countData = async () => {
    try {
        // let eventCount = await EventMaster.countDocuments({ deleted_at: null, freeze_at: null, is_full: 'false', event_status: '', status: "publish" });
        let event = await EventMaster.aggregate([
            { $match: { deleted_at: null, freeze_at: null, is_full: false, event_status: '', status: "publish" } },
            {
                $lookup: {
                    from: 'guest_master',
                    localField: '_id',
                    foreignField: 'event_id',
                    as: 'members',
                    pipeline: [
                        { $match: { deleted_at: null } }
                    ]
                }
            },
            {
                $addFields: {
                    available_spot: {
                        $subtract: [
                            '$number_of_guest',
                            {
                                $size: {
                                    $filter: {
                                        input: '$members',
                                        as: 'member',
                                        cond: {
                                            $in: ['$$member.status', ['accepted', 'attended', 'unattended']]
                                        }
                                    }
                                }
                            }
                        ]
                    }
                }
            },
            { $match: { available_spot: { $gt: 0 } } }
        ]);
        let eventCount = event.length;
        let venueCount = await UserMaster.countDocuments({ is_admin_approved: "pending", user_type: "venue", deleted_at: null, freeze: false });
        let memberCount = await UserMaster.countDocuments({ is_admin_approved: "pending", user_type: "member", deleted_at: null, freeze: false });

        let result = {
            eventCount: eventCount,
            venueCount: venueCount,
            memberCount: memberCount
        };
        return result;
    } catch (error) {
        console.error("Error fetching count data:", error.message);
        throw error;
    }
};


adminController.refreshToken = async function (req, res) {
    let { adminId } = req.body;
    try {
        let checkAdmin = await AdminMaster.findOne({ _id: adminId });
        if (checkAdmin == null) {
            return res.send(formatter.formatResponse({}, 0, config.messages["invalid_admin"], false));
        }

        let token = jwt.sign({ admin_id: adminId }, config.jwt.secret, { expiresIn: config.jwt.token_expiry });
        return res.send(formatter.formatResponse({ token }, 1, "token_updated_success", true));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

adminController.addOccupation = async function (req, res) {
    let { name, main_occupation_id } = req.body;
    try {

        const newOccupation = await OccupationMaster.create({
            name,
            ...(main_occupation_id && { mainOccupationId: main_occupation_id })
        })

        return res.send(formatter.formatResponse(newOccupation, statusCode.OK, "occupation_added", true));
    } catch (errorCode) {
        if (errorCode.code == 11000) {
            return res.send(formatter.formatResponse({}, statusCode.BAD_REQUEST, "occupation_already_exists", false));
        }
        logger.error("Error in Admin Add Occupation API:->", errorCode)
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, errorCode, false));
    }
}

adminController.updateOccupation = async function (req, res) {
    let { _id, name, main_occupation_id } = req.body;
    try {

        let existOccupation = await OccupationMaster.findOne({ _id });
        if (!existOccupation) {
            return res.send(formatter.formatResponse({}, 0, "invalid_occupation_id", false));
        }

        let exist_occupation_name = await OccupationMaster.findOne({ name, mainOccupationId: main_occupation_id });
        if (exist_occupation_name) {
            if (exist_occupation_name._id != _id) {
                return res.send(formatter.formatResponse({}, 0, "occupation_already_exists", false));
            }
        }

        let updateOccupation;
        if (main_occupation_id) {
            updateOccupation = await OccupationMaster.findOneAndUpdate({ _id: _id }, { name: name, mainOccupationId: main_occupation_id }, { new: true });
        } else {
            updateOccupation = await OccupationMaster.findOneAndUpdate({ _id: _id }, { name: name }, { new: true });
        }

        return res.send(formatter.formatResponse(updateOccupation, 1, "occupation_updated", true));
    } catch (errorCode) {
        logger.error("Error in Admin Update Occupation API:->", errorCode)
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

adminController.deleteOccupation = async function (req, res) {
    let { _id } = req.body;
    try {

        const result = await OccupationMaster.findOneAndDelete({ _id })
        if (!result) {
            return res.send(formatter.formatResponse({}, 0, "invalid_occupation_id", false));
        }

        if (result.mainOccupationId == null) {
            await OccupationMaster.deleteMany({ mainOccupationId: result._id });
        }

        return res.send(formatter.formatResponse({}, statusCode.OK, "occupation_deleted", true));
    } catch (errorCode) {
        logger.error("Error in Admin Delete Occupation API:->", errorCode)
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, errorCode, false));
    }
}

adminController.occupationList = async function (req, res) {
    let { main_occupation_id, page = 1, limit = 10, search } = req.body;
    try {
        let skip = (page - 1) * limit;
        const sanitizedSearch = search ? stringUtils.escapeRegex(search) : null;

        let matchCriteria = {
            ...(main_occupation_id ? { mainOccupationId: main_occupation_id } : { mainOccupationId: null }),
            ...(sanitizedSearch && { name: { $regex: sanitizedSearch, $options: 'i' } })
        };

        const [totalRecords, occupationList] = await Promise.all([
            OccupationMaster.countDocuments(matchCriteria),
            OccupationMaster.find(matchCriteria)
                .sort({ _id: -1 })
                .skip(skip)
                .limit(Number(limit))
        ]);

        let result = {
            totalRecords,
            occupationList
        };
        return res.send(formatter.formatResponse(result, statusCode.OK, "list_success", true));
    } catch (error) {
        logger.error("Error in Admin Occupation List API:->", error)
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
};

adminController.occupationNameList = async function (req, res) {
    try {
        const occupationList = await OccupationMaster.find({ mainOccupationId: null }, { name: 1, _id: 1 });
        return res.send(formatter.formatResponse(occupationList, statusCode.OK, "list_success", true));
    } catch (error) {
        logger.error("Error in Admin Occupation Name List API:->", error)
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
};
// adminController.AdminNotificationList = async function (req, res) {
//     let { login_id, page = 1, limit = 10, search } = req.body;
//     try {

//         let sanitizedSearch = stringUtils.escapeRegex(search);

//         let searchMatchCriteria = {};
//         if (search) {
//             searchMatchCriteria = {
//                 $or: [
//                     { 'user_details.user_name': { $regex: sanitizedSearch, $options: 'i' } },
//                     { 'user_details.last_name': { $regex: sanitizedSearch, $options: 'i' } },
//                     { 'user_details.email': { $regex: sanitizedSearch, $options: 'i' } },
//                     { 'event_details.event_name': { $regex: sanitizedSearch, $options: 'i' } },
//                 ]
//             };
//         }

//         let notificount = await AdminNotificationMaster.aggregate([
//             { $match: { receiver_id: ObjectId(login_id) } },
//             {
//                 $lookup: {
//                     from: 'user_master',
//                     localField: 'sender_id',
//                     foreignField: '_id',
//                     as: 'user_details',
//                     pipeline: [
//                         { $project: { _id: 1, user_name: 1, last_name: 1, email: 1, profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] } } }
//                     ]
//                 }
//             },
//             {
//                 $lookup: {
//                     from: 'event_master',
//                     localField: 'event_id',
//                     foreignField: '_id',
//                     as: 'event_details',
//                     pipeline: [
//                         { $project: { _id: 1, event_name: 1, venue_id: 1 } },
//                         {
//                             $lookup: {
//                                 from: 'user_master',
//                                 localField: 'venue_id',
//                                 foreignField: '_id',
//                                 as: 'venue_details',
//                                 pipeline: [
//                                     { $project: { _id: 1, user_name: 1, email: 1 } }
//                                 ]
//                             }
//                         },
//                         { $unwind: { path: '$venue_details', preserveNullAndEmptyArrays: true } } // Correct placement of $unwind
//                     ]
//                 }
//             },
//             { $match: searchMatchCriteria },
//             { $sort: { _id: -1 } },
//             {
//                 $project: {
//                     receiver_id: 1,
//                     event_id: 1,
//                     msg: 1,
//                     notiType: 1,
//                     created_at: 1,
//                     user_details: { $ifNull: [{ $arrayElemAt: ["$user_details", 0] }, {}] },
//                     event_details: { $ifNull: [{ $arrayElemAt: ["$event_details", 0] }, {}] },

//                 }
//             }
//         ])

//         let notifiData = notificount.slice((page - 1) * limit, page * limit);

//         await AdminNotificationMaster.updateMany({ receiver_id: login_id, is_read: "false" }, { is_read: "true" }, { new: true });

//         let result = {
//             totalRecords: notificount.length,
//             Data: notifiData
//         };
//         return res.send(formatter.formatResponse(result, 1, "list_success", true));
//     } catch (error) {
//         return res.send(formatter.formatResponse({}, 0, error.message, false));
//     }
// };

adminController.AdminNotificationList = async function (req, res) {
    let {
        login_id,
        page,
        limit,
        search,
        from_date,
        end_date,
        venue_id,
        occupations_id,
        notificationType, // NEW
        notiType
    } = req.body;

    try {
        let sanitizedSearch = stringUtils.escapeRegex(search);

        // Match criteria
        let filterMatchCriteria = {
            receiver_id: ObjectId(login_id)
        };

        // Date filter
        if (from_date && end_date) {
            const parsedFromDate = moment.utc(from_date, "YYYY-MM-DD").startOf('day').toDate();
            const parsedEndDate = moment.utc(end_date, "YYYY-MM-DD").endOf('day').toDate();
            filterMatchCriteria.created_at = { $gte: parsedFromDate, $lte: parsedEndDate };
        }

        // Notification type filter
        if (notiType) {
            filterMatchCriteria.notiType = notiType;
        }

        // Search filter
        let searchMatchCriteria = {};
        if (search) {
            searchMatchCriteria = {
                $or: [
                    { 'user_details.user_name': { $regex: sanitizedSearch, $options: 'i' } },
                    { 'user_details.last_name': { $regex: sanitizedSearch, $options: 'i' } },
                    { 'user_details.email': { $regex: sanitizedSearch, $options: 'i' } },
                    { 'event_details.event_name': { $regex: sanitizedSearch, $options: 'i' } },
                    { 'guest_details.VIP_guest_name': { $regex: sanitizedSearch, $options: 'i' } },
                    { 'guest_details.VIP_guest_email': { $regex: sanitizedSearch, $options: 'i' } }
                ]
            };
        }

        let pipeline = [
            { $match: filterMatchCriteria },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'sender_id',
                    foreignField: '_id',
                    as: 'user_details',
                    pipeline: [
                        {
                            $project: {
                                _id: 1,
                                user_name: 1,
                                last_name: 1,
                                email: 1,
                                occupation: 1,
                                profile: {
                                    $concat: [global.APP_URL, '/public/profile/', '$profile']
                                }
                            }
                        }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'event_master',
                    localField: 'event_id',
                    foreignField: '_id',
                    as: 'event_details',
                    pipeline: [
                        {
                            $project: {
                                _id: 1,
                                event_name: 1,
                                venue_id: 1
                            }
                        },
                        {
                            $lookup: {
                                from: 'user_master',
                                localField: 'venue_id',
                                foreignField: '_id',
                                as: 'venue_details',
                                pipeline: [
                                    {
                                        $project: {
                                            _id: 1,
                                            user_name: 1,
                                            company_name: 1,
                                            email: 1
                                        }
                                    }
                                ]
                            }
                        },
                        {
                            $unwind: {
                                path: '$venue_details',
                                preserveNullAndEmptyArrays: true
                            }
                        }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    localField: 'event_id',
                    foreignField: 'event_id',
                    as: 'guest_details',
                    let: { sender_id: "$sender_id", event_id: "$event_id" },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$user_id", "$$sender_id"] },
                                        { $eq: ["$event_id", "$$event_id"] }
                                    ]
                                }
                            }
                        },
                        {
                            $project: {
                                _id: 1,
                                score_status: 1,
                                VIP_guest_name: 1,
                                VIP_guest_email: 1
                            }
                        }
                    ]
                }
            },
            {
                $project: {
                    receiver_id: 1,
                    event_id: 1,
                    sender_id: 1,
                    msg: 1,
                    notiType: 1,
                    created_at: 1,
                    user_details: { $ifNull: [{ $arrayElemAt: ["$user_details", 0] }, {}] },
                    event_details: { $ifNull: [{ $arrayElemAt: ["$event_details", 0] }, {}] },
                    guest_details: { $ifNull: [{ $arrayElemAt: ["$guest_details", 0] }, {}] }
                }
            }
        ];

        // Optional: Filter by venue_id
        if (venue_id) {
            pipeline.push({
                $match: {
                    'event_details.venue_id': ObjectId(venue_id)
                }
            });
        }

        // Optional: Filter by occupations_id (in user_details)
        if (occupations_id) {
            pipeline.push({
                $match: {
                    'user_details.occupation': ObjectId(occupations_id)
                }
            });
        }

        // Optional: Filter by score_status via notificationType
        if (notificationType) {
            pipeline.push({
                $match: {
                    $or: [
                        { 'guest_details.score_status': notificationType },
                        { 'notiType': notificationType }
                    ]
                }
            });
        }

        // Optional: Apply search filter
        if (search) {
            pipeline.push({ $match: searchMatchCriteria });
        }

        pipeline.push({ $sort: { _id: -1 } });

        const notificount = await AdminNotificationMaster.aggregate(pipeline);

        let notifiData = notificount;
        if (page && limit) {
            notifiData = notificount.slice((page - 1) * limit, page * limit);
        }

        await AdminNotificationMaster.updateMany(
            { receiver_id: login_id, is_read: "false" },
            { is_read: "true" },
            { new: true }
        );

        const result = {
            totalRecords: notificount.length,
            Data: notifiData
        };

        return res.send(formatter.formatResponse(result, 1, "list_success", true));

    } catch (error) {
        console.error("AdminNotificationList error:", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

adminController.noShowMembers = async function (req, res) {
    let { login_id, page = 1, limit = 10, search } = req.body;
    try {


        let sanitizedSearch = stringUtils.escapeRegex(search);

        let searchMatchCriteria = {};
        if (search) {
            searchMatchCriteria = {
                $or: [
                    { 'user_details.user_name': { $regex: sanitizedSearch, $options: 'i' } },
                    { 'user_details.last_name': { $regex: sanitizedSearch, $options: 'i' } },
                    { 'user_details.email': { $regex: sanitizedSearch, $options: 'i' } },
                    { 'event_details.event_name': { $regex: sanitizedSearch, $options: 'i' } },
                ]
            };
        }

        let notificount = await AdminNotificationMaster.aggregate([
            { $match: { receiver_id: ObjectId(login_id) } },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'sender_id',
                    foreignField: '_id',
                    as: 'user_details',
                    pipeline: [
                        { $project: { _id: 1, user_name: 1, last_name: 1, email: 1, profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] } } }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'event_master',
                    localField: 'event_id',
                    foreignField: '_id',
                    as: 'event_details',
                    pipeline: [
                        { $project: { _id: 1, event_name: 1, venue_id: 1 } },
                        {
                            $lookup: {
                                from: 'user_master',
                                localField: 'venue_id',
                                foreignField: '_id',
                                as: 'venue_details',
                                pipeline: [
                                    { $project: { _id: 1, user_name: 1, email: 1 } }
                                ]
                            }
                        },
                        { $unwind: { path: '$venue_details', preserveNullAndEmptyArrays: true } } // Correct placement of $unwind
                    ]
                }
            },
            { $match: searchMatchCriteria },
            { $sort: { _id: -1 } },
            {
                $project: {
                    receiver_id: 1,
                    event_id: 1,
                    msg: 1,
                    notiType: 1,
                    created_at: 1,
                    user_details: { $ifNull: [{ $arrayElemAt: ["$user_details", 0] }, {}] },
                    event_details: { $ifNull: [{ $arrayElemAt: ["$event_details", 0] }, {}] },

                }
            }
        ])

        let notifiData = notificount.slice((page - 1) * limit, page * limit)

        await AdminNotificationMaster.updateMany({ receiver_id: login_id, is_read: "false" }, { is_read: "true" }, { new: true });

        let result = {
            totalRecords: notificount.length,
            Data: notifiData
        };
        return res.send(formatter.formatResponse(result, 1, "list_success", true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

adminController.adminSessionClose = async function (req, res) {
    try {
        const { user_id } = req?.body;

        const updateUser = await UserMaster.findOneAndUpdate({ _id: user_id }, { is_admin_chat_enable: false, admin_chat_enabled_at: null, AI_response_count: 0 }, { new: true });

        if (!updateUser) {
            return res.send(formatter.formatResponse({}, 0, "User not found", false));
        }
        return res.send(formatter.formatResponse(updateUser, 1, "success", true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

adminController.accessDashboad = async function (req, res) {
    try {

        const { venue_id } = req.body;

        const venue = await UserMaster.findOne({ _id: venue_id });

        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, "Venue not found", false));
        }

        venue._doc.token = jwt.sign({ user_id: venue._id }, config.jwt_App.secret, { expiresIn: config.jwt_App.token_expiry });

        return res.send(formatter.formatResponse(venue, 1, "success", true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}


module.exports = adminController