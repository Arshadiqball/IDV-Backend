const UserMaster = require('../../models/UserMaster');
const ProfileScoreMaster = require('../../models/ProfileScoreMaster');
const EventMaster = require('../../models/EventMaster');
const GuestMaster = require('../../models/GuestMaster');
const mongoose = require('mongoose');
const messages = require('../../config/messages');
const { ObjectId } = mongoose.Types;
const ResponseFormatter = require('../../utils/response-formatter');
const { date } = require('joi');
const formatter = new ResponseFormatter();
const memberController = {};
const publicPath = basedir + "/public/";
const profileBaseUrl = `${APP_URL}/public/profile/`; // Define the base URL for profile images
const { venueStatusUpdate, rejectMail, RegistrationApprovalMail, passwordUpdatedMail, freezeMailSend, unFreezeMailSend, deleteAccountMailSend, restoreAccountMailSend } = require("../../utils/ContentProvider");
const sendMail = require("../../utils/sendMail");
const InviteVIPMemberMaster = require('../../models/InviteVIPMemberMaster');
const encryptDecrypt = require('../../utils/EncryptDecrypt');
const sendNotification = require('../../utils/sendNotification')
const HistoryMaster = require("../../models/HistoryMaster");
const OccupationMaster = require("../../models/OccupationMaster");
const moment = require('moment');
const commonConfig = require("../../config/common.config");
const { memberLoginCredentialMail } = require("../../utils/ContentProvider");
const NotificationMaster = require('../../models/NotificationMaster');
const { level } = require('winston');
const BlackListMemberMaster = require('../../models/BlackListMemberMaster');

memberController.getMemberList = async (req, res) => {
    const { page = 1, limit = 10, search = '', status, from_date, end_date } = req.body;
    const skip = (page - 1) * limit;

    const escapeRegex = (string) => string.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
    const sanitizedSearch = escapeRegex(search);
    const phoneSearch = search.replace(/\s+|\+/g, '').trim();

    let adminStatus = { is_admin_approved: status };
    if (status === "decline") {
        adminStatus = { is_admin_approved: { $in: ["decline", "need_changes"] } };
    }

    const matchStage = {
        user_type: 'member',
        deleted_at: null,
        freeze_at: null,
        ...adminStatus,
    };

    if (search) {
        matchStage.$or = [
            { user_name: { $regex: sanitizedSearch, $options: 'i' } },
            { country: { $regex: sanitizedSearch, $options: 'i' } },
            { email: { $regex: sanitizedSearch, $options: 'i' } },
            {
                $expr: {
                    $regexMatch: {
                        input: { $concat: ["$ccode", "$phone"] },
                        regex: phoneSearch,
                        options: 'i'
                    }
                }
            }
        ];
    }

    if (from_date && end_date) {
        const parsedFromDate = moment.utc(from_date, "YYYY-MM-DD").startOf('day').toDate();
        const parsedEndDate = moment.utc(end_date, "YYYY-MM-DD").endOf('day').toDate();
        matchStage.created_at = { $gt: parsedFromDate, $lt: parsedEndDate };
    }

    try {
        const result = await UserMaster.aggregate([
            { $match: matchStage },
            { $sort: { created_at: -1 } },
            {
                $facet: {
                    paginatedMembers: [
                        { $skip: skip },
                        { $limit: parseInt(limit) },
                        {
                            $project: {
                                _id: 1,
                                user_name: 1,
                                last_name: 1,
                                is_favourite: 1,
                                profile: 1,
                                freeze: 1,
                                email: 1,
                                ccode: 1,
                                phone: 1,
                                created_at: 1,
                                country: 1,
                                followers: 1,
                                reject_reason: 1,
                                freeze_reason: 1,
                                instagram_handler: 1,
                                freeze_at: 1,
                                updated_at: 1,
                                occupation: 1,
                                main_occupation: 1,
                                level: 1,
                                is_online: 1,
                                is_general_alert: 1
                            }
                        }
                    ],
                    totalCount: [
                        { $count: "count" }
                    ]
                }
            },
            { $unwind: "$paginatedMembers" },
            {
                $replaceRoot: { newRoot: { $mergeObjects: ["$paginatedMembers", { totalCount: { $arrayElemAt: ["$totalCount.count", 0] } }] } }
            },
            {
                $lookup: {
                    from: 'profile_score_master',
                    localField: '_id',
                    foreignField: 'user_id',
                    as: 'profile_score_main'
                }
            },
            {
                $lookup: {
                    from: 'occupation_master',
                    localField: 'occupation',
                    foreignField: '_id',
                    as: 'sub_occupation_details'
                }
            },
            {
                $lookup: {
                    from: 'occupation_master',
                    localField: 'main_occupation',
                    foreignField: '_id',
                    as: 'occupation_details'
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    let: { userId: '$_id' },
                    pipeline: [
                        { $match: { $expr: { $eq: ['$user_id', '$$userId'] } } },
                        {
                            $group: {
                                _id: null,
                                attended: { $sum: { $cond: [{ $eq: ['$status', 'attended'] }, 1, 0] } },
                                rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
                                late_count: { $sum: { $cond: [{ $eq: ['$score_status', 'late'] }, 1, 0] } },
                                left_early_count: { $sum: { $cond: [{ $eq: ['$score_status', 'left_early'] }, 1, 0] } },
                                bad_behavior_count: { $sum: { $cond: [{ $eq: ['$score_status', 'bad_behavior'] }, 1, 0] } },
                                model_guest: { $sum: { $cond: [{ $eq: ['$score_status', 'model_guest'] }, 1, 0] } }
                            }
                        }
                    ],
                    as: 'guest_stats'
                }
            },
            {
                $addFields: {
                    profile_score: {
                        $sum: [
                            { $ifNull: [{ $arrayElemAt: ["$profile_score_main.appearance.score", 0] }, 0] },
                            { $ifNull: [{ $arrayElemAt: ["$profile_score_main.followers.score", 0] }, 0] },
                            { $ifNull: [{ $arrayElemAt: ["$profile_score_main.engagement.score", 0] }, 0] }
                        ]
                    },
                    event_attended: { $ifNull: [{ $arrayElemAt: ["$guest_stats.attended", 0] }, 0] },
                    rejection_count: { $ifNull: [{ $arrayElemAt: ["$guest_stats.rejected", 0] }, 0] },
                    late_count: { $ifNull: [{ $arrayElemAt: ["$guest_stats.late_count", 0] }, 0] },
                    left_early_count: { $ifNull: [{ $arrayElemAt: ["$guest_stats.left_early_count", 0] }, 0] },
                    bad_behavior_count: { $ifNull: [{ $arrayElemAt: ["$guest_stats.bad_behavior_count", 0] }, 0] },
                    model_guest_count: { $ifNull: [{ $arrayElemAt: ["$guest_stats.model_guest", 0] }, 0] }
                }
            },
            {
                $project: {
                    user_name: 1,
                    last_name: 1,
                    is_favourite: 1,
                    profile: {
                        $cond: {
                            if: { $gt: ["$profile", ""] },
                            then: { $concat: [profileBaseUrl, "$profile"] },
                            else: ""
                        }
                    },
                    freeze: 1,
                    email: 1,
                    ccode: 1,
                    phone: 1,
                    created_at: 1,
                    country: 1,
                    followers: 1,
                    profile_score: 1,
                    event_attended: 1,
                    rejection_count: 1,
                    late_count: 1,
                    left_early_count: 1,
                    bad_behavior_count: 1,
                    model_guest_count: 1,
                    reject_reason: 1,
                    freeze_reason: 1,
                    instagram_handler: 1,
                    freeze_at: 1,
                    updated_at: 1,
                    appearance: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.appearance.score", 0] }, 0] },
                    profile_followers: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.followers.score", 0] }, 0] },
                    engagement: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.engagement.score", 0] }, 0] },
                    occupation: { $arrayElemAt: ["$occupation_details.name", 0] },
                    sub_occupation: { $arrayElemAt: ["$sub_occupation_details.name", 0] },
                    score_status: 1,
                    totalCount: 1,
                    level: 1,
                    is_online: 1,
                    is_general_alert: 1
                }
            }
        ]);

        const members = result.map(r => {
            const { totalCount, ...member } = r;
            return member;
        });

        const totalRecords = result[0]?.totalCount || 0;

        return res.send(formatter.formatResponse({ members, totalRecords }, 1, messages.memberFetched, true));
    } catch (error) {
        console.error("Error in getMemberList: ", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};



// memberController.notInvitedMemberList = async (req, res) => {
//     const { page = 1, limit = 10, search = '', event_id } = req.body;
//     let skip = (page - 1) * limit;

//     try {
//         let event = await EventMaster.findOne({ _id: event_id })
//         if (!event) {
//             return res.send(formatter.formatResponse({}, 0, messages.eventNotFound, false));
//         }
//         // const parsedStartTime = new Date(event.start_time);
//         // const parsedEndTime = new Date(event.end_time);
//         // let overlappingEvents = await EventMaster.find(
//         //     {
//         //         deleted_at: null,
//         //         freeze_at: null,
//         //         _id: { $ne: ObjectId(event_id) },
//         //         $or: [
//         //             { start_time: { $gte: parsedStartTime, $lte: parsedEndTime } },
//         //             { end_time: { $gte: parsedStartTime, $lte: parsedEndTime } }
//         //         ],
//         //     },
//         //     { _id: 1, event_name: 1, start_time: 1, end_time: 1 }
//         // );


//         let invitedUserIds = await GuestMaster.find({ event_id }).distinct('user_id');

//         let matchCriteria = {
//             _id: { $nin: invitedUserIds },
//             deleted_at: null,
//             freeze: false,
//             user_type: 'member',
//             is_admin_approved: 'approved',
//         };

//         if (search) {
//             matchCriteria['$or'] = [
//                 { user_name: { $regex: search, $options: 'i' } },
//                 { email: { $regex: search, $options: 'i' } },
//                 { instagram_handler: { $regex: search, $options: 'i' } }
//             ];
//         }

//         let members = await UserMaster.aggregate([
//             { $match: matchCriteria },
//             { $skip: skip },
//             { $limit: Number(limit) },
//             {
//                 $project: {
//                     _id: 1,
//                     user_name: 1,
//                     last_name: 1,
//                     profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] },
//                     country: 1,
//                     email: 1,
//                     instagram_handler: 1
//                 }
//             }
//         ]);

//         let totalRecords = await UserMaster.countDocuments(matchCriteria);
//         return res.send(formatter.formatResponse({ members, totalRecords }, 1, messages.memberFetched, true));
//     } catch (error) {
//         return res.send(formatter.formatResponse({}, 0, error.message, false));
//     }
// };
memberController.notInvitedMemberList = async (req, res) => {
    const { page = 1, limit = 10, search = '', event_id } = req.body;
    let skip = (page - 1) * limit;

    try {
        let event = await EventMaster.findOne({ _id: event_id });
        if (!event) {
            return res.send(formatter.formatResponse({}, 0, messages.eventNotFound, false));
        }

        const parsedStartTime = new Date(event.start_time);
        const parsedEndTime = new Date(event.end_time);

        let overlappingEvents = await EventMaster.find(
            {
                deleted_at: null,
                freeze_at: null,
                _id: { $ne: ObjectId(event_id) },
                $or: [
                    { start_time: { $gte: parsedStartTime, $lte: parsedEndTime } },
                    { end_time: { $gte: parsedStartTime, $lte: parsedEndTime } },
                    { start_time: { $lte: parsedStartTime }, end_time: { $gte: parsedEndTime } }
                ],
            },
            { _id: 1 }
        );
        const overlappingEventIds = overlappingEvents.map(event => event._id);

        // Find users in overlapping events
        let excludedUserIds = await GuestMaster.find({
            event_id: { $in: overlappingEventIds }
        }).distinct('user_id');

        // Find users already invited to the current event
        // let invitedUserIds = await GuestMaster.find({ event_id }).distinct('user_id');
        let invitedUserIds = await GuestMaster.find({ event_id: event_id, status: { $nin: ['rejected'] } }).distinct('user_id');
        let unfitProfile = await GuestMaster.find({ venue_id: event.venue_id, score_status: { $in: ['unfit_profile'] } }).distinct('user_id') || await BlackListMemberMaster.findOne({
            venue_id: event.venue_id,
            deleted_at: null
        }).distinct('user_id');

        let matchCriteria = {
            _id: { $nin: [...invitedUserIds, ...excludedUserIds, ...unfitProfile] },
            deleted_at: null,
            freeze: false,
            user_type: 'member',
            is_admin_approved: 'approved',
        };

        if (search) {
            matchCriteria['$or'] = [
                { user_name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { instagram_handler: { $regex: search, $options: 'i' } }
            ];
        }

        let members = await UserMaster.aggregate([
            { $match: matchCriteria },
            { $skip: skip },
            { $limit: Number(limit) },
            {
                $project: {
                    _id: 1,
                    user_name: 1,
                    last_name: 1,
                    profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] },
                    country: 1,
                    email: 1,
                    instagram_handler: 1
                }
            }
        ]);

        let totalRecords = await UserMaster.countDocuments(matchCriteria);
        return res.send(formatter.formatResponse({ members, totalRecords }, 1, messages.memberFetched, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


memberController.memberAcceptReject = async (req, res) => {
    const { user_id, status, reject_reason, level } = req.body;

    try {

        let updatedMember = await UserMaster.findOneAndUpdate(
            { _id: mongoose.Types.ObjectId(user_id), user_type: 'member' },
            { $set: { is_admin_approved: status } },

        );


        if (!updatedMember) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidMemberId, false));
        }

        // if (updatedMember.is_admin_approved == status) {
        //     return res.send(formatter.formatResponse({}, 0, "This member is already " + status, false));
        // }


        if (status === 'approved') {

            await UserMaster.updateOne({ _id: mongoose.Types.ObjectId(user_id), user_type: 'member' },
                { $set: { level: level } });

            let invitedEvents = await InviteVIPMemberMaster.find({ email: updatedMember.email })


            let mailContent = await RegistrationApprovalMail(updatedMember.user_name);
            sendMail(updatedMember.email.toLowerCase(), "Welcome to " + APP_NAME, mailContent);

            if (invitedEvents && invitedEvents.length > 0) {

                for (let invitedEvent of invitedEvents) {
                    // console.log("invitedEvent==="+invitedEvent);

                    let event = await EventMaster.findOne({ _id: invitedEvent.event_id, deleted_at: null, freeze_at: null })

                    let currentAcceptedGuests = await GuestMaster.aggregate([
                        { $match: { event_id: mongoose.Types.ObjectId(invitedEvent.event_id), status: 'accepted' } },
                        {
                            $project: {
                                guestSize: {
                                    $cond: {
                                        if: { $gt: [{ $size: '$guest' }, 0] },
                                        then: { $add: [1, { $size: '$guest' }] }, // Main guest + additional guests
                                        else: 1 // Only main guest
                                    }
                                }
                            }
                        },
                        { $group: { _id: null, total: { $sum: '$guestSize' } } }
                    ]);


                    let total = 0;
                    if (currentAcceptedGuests.length > 0) {
                        total = currentAcceptedGuests[0].total ? currentAcceptedGuests[0].total : 0
                    } else {
                        total = 0
                    }

                    if (event && event.status == "publish" && updatedMember.deleted_at == null && updatedMember.freeze == false /*&& total < event.number_of_guest*/) {

                        let guest = await GuestMaster.findOne({ user_id: updatedMember._id, event_id: invitedEvent.event_id })

                        if (!guest) {
                            let qr_code = `${updatedMember._id}_${invitedEvent.event_id}_${event.venue_id}`
                            let encript_qr_code = await encryptDecrypt('encrypt', qr_code.toString());

                            // await GuestMaster.create({
                            //     user_id: updatedMember._id,
                            //     event_id: invitedEvent.event_id,
                            //     venue_id: event.venue_id,
                            //     guest: [],
                            //     qr_code: encript_qr_code,
                            //     // status: event.approve_member == "open" ? "accepted" : "pending",
                            //     status: "pending",
                            //     approved_by: "LDV"
                            // })
                            let addQrCode = await GuestMaster.findOneAndUpdate({ VIP_guest_email: updatedMember.email }, { qr_code: encript_qr_code, user_id: updatedMember._id, VIP_guest_email: null, VIP_guest_name: null }, { new: true })

                            // let message = `${event.approve_member == "open" ? "You have been accepted for " : "You have been invited to"} ${event?.event_name} event`
                            // let notiType = event.approve_member == "open" ? "Accepted In Event" : "Invited In Event";
                            if (addQrCode) {
                                let message = `You have been invited to ${event?.event_name} event`
                                let notiType = "Invited In Event";

                                let notifiObj = {
                                    receiver_id: updatedMember._id,
                                    event_id: invitedEvent.event_id,
                                    msg: message,
                                    qr_code: encript_qr_code,
                                    notiType: notiType,
                                }
                                let pushNotification = true
                                let device_token = updatedMember?.device_token

                                await sendNotification(notifiObj, pushNotification, device_token, message)
                            }

                        }
                    }
                    await InviteVIPMemberMaster.findOneAndDelete({ _id: invitedEvent._id })
                }
            }


        } else {
            let statusReject;
            if (reject_reason && reject_reason != "") {
                statusReject = await UserMaster.findOneAndUpdate({ _id: user_id }, { reject_reason: reject_reason, is_admin_approved: "need_changes" }, { new: true });
            } else {
                statusReject = await UserMaster.findOneAndUpdate({ _id: user_id }, { reject_reason: reject_reason, is_admin_approved: "decline" }, { new: true });
            }
            if (statusReject) {
                let mailContent = await rejectMail(updatedMember.user_name, reject_reason != "" ? reject_reason : "");
                sendMail(updatedMember.email.toLowerCase(), "Your Application Update", mailContent);
            }
        }

        let resMsg = messages.memberRejected
        if (status == 'approved') {
            resMsg = messages.memberApproved
        }

        return res.send(formatter.formatResponse({}, 1, resMsg, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// memberController.getHistory = async (req, res) => {
//     let { page = 1, limit = 10, search = '', from_date, end_date } = req.body;
//     let skip = (page - 1) * limit;



//     let matchCriteria = {
//         type: 'member',
//         $or: [
//             { status: { $regex: search, $options: 'i' } },
//             { reason: { $regex: search, $options: 'i' } },
//             { 'user_details.user_name': { $regex: search, $options: 'i' } },
//             // { 'user_details.company_name': { $regex: search, $options: 'i' } },
//             { 'user_details.email': { $regex: search, $options: 'i' } }
//         ]
//     };

//     if (from_date && end_date) {
//         let parsedFromDate = moment.utc(from_date, "YYYY-MM-DD").startOf('day').toDate(); // No toISOString()
//         let parsedEndDate = moment.utc(end_date, "YYYY-MM-DD").endOf('day').toDate(); // No toISOString()

//         console.log("parsedFromDate:", parsedFromDate);
//         console.log("parsedEndDate:", parsedEndDate);

//         matchCriteria = {
//             type: 'member',
//             $or: [
//                 { status: { $regex: search, $options: 'i' } },
//                 { reason: { $regex: search, $options: 'i' } },
//                 { 'user_details.user_name': { $regex: search, $options: 'i' } },
//                 { 'user_details.email': { $regex: search, $options: 'i' } },
//                 // {
//                 //     'user_details.deleted_at': {
//                 //         $gte: parsedFromDate, // Compare directly as Date
//                 //         $lte: parsedEndDate  // Compare directly as Date
//                 //     }
//                 // },
//                 {
//                     'user_details.freeze_at': {
//                         $gte: parsedFromDate, // Compare directly as Date
//                         $lte: parsedEndDate  // Compare directly as Date
//                     }
//                 }
//             ]
//         };
//     }



//     try {
//         let history = await HistoryMaster.aggregate([
//             {
//                 $lookup: {
//                     from: 'user_master',
//                     localField: 'user_id',
//                     foreignField: '_id',
//                     as: 'user_details'
//                 }
//             },
//             {
//                 $unwind: { path: '$user_details', preserveNullAndEmptyArrays: true }
//             },
//             {
//                 $lookup: {
//                     from: 'profile_score_master',
//                     localField: 'user_id',
//                     foreignField: 'user_id',
//                     as: 'profile_scores'
//                 }
//             },
//             {
//                 $addFields: {
//                     profile_score: {
//                         $sum: [
//                             { $ifNull: [{ $arrayElemAt: ["$profile_scores.appearance.score", 0] }, 0] },
//                             { $ifNull: [{ $arrayElemAt: ["$profile_scores.followers.score", 0] }, 0] },
//                             { $ifNull: [{ $arrayElemAt: ["$profile_scores.engagement.score", 0] }, 0] },
//                         ]
//                     }
//                 }
//             },
//             {
//                 $lookup: {
//                     from: 'guest_master',
//                     let: { userId: '$user_id' },
//                     pipeline: [
//                         {
//                             $match: {
//                                 $expr: { $and: [{ $eq: ['$user_id', '$$userId'] }, { $eq: ['$status', 'attended'] }] }
//                             }
//                         }
//                     ],
//                     as: 'event_attended'
//                 }
//             },
//             {
//                 $addFields: {
//                     event_attended: { $size: '$event_attended' }
//                 }
//             },
//             {
//                 $lookup: {
//                     from: 'guest_master',
//                     let: { userId: '$user_id' },
//                     pipeline: [
//                         {
//                             $match: {
//                                 $expr: { $and: [{ $eq: ['$user_id', '$$userId'] }, { $eq: ['$status', 'rejected'] }] }
//                             }
//                         }
//                     ],
//                     as: 'rejection_count'
//                 }
//             },
//             {
//                 $addFields: {
//                     rejection_count: { $size: '$rejection_count' }
//                 }
//             },
//             {
//                 $match: matchCriteria
//             },
//             {
//                 $project: {
//                     _id: '$user_details._id',
//                     user_name: '$user_details.user_name',
//                     member_created_at: '$user_details.created_at',
//                     // company_name: '$user_details.company_name',
//                     email: '$user_details.email',
//                     is_favourite: '$user_details.is_favourite',
//                     status: 1,
//                     deleted_at: '$user_details.deleted_at',
//                     profile: {
//                         $cond: {
//                             if: { $gt: ["$user_details.profile", ""] },
//                             then: { $concat: [profileBaseUrl, "$user_details.profile"] },
//                             else: ""
//                         }
//                     },
//                     status: 1,
//                     freeze: '$user_details.freeze',
//                     ccode: '$user_details.ccode',
//                     phone: '$user_details.phone',
//                     created_at: 1,
//                     country: '$user_details.country',
//                     followers: '$user_details.followers',
//                     profile_score: 1,
//                     event_attended: 1,
//                     rejection_count: 1,
//                     occupation: '$user_details.occupation',
//                     reason: '$user_details.reason',
//                     reject_reason: '$user_details.reject_reason',
//                     freeze_reason: '$user_details.freeze_reason',
//                     freeze_at: '$user_details.freeze_at'
//                 }
//             },
//             { $sort: { created_at: -1 } },
//             { $skip: skip },
//             { $limit: parseInt(limit) }
//         ]);

//         let totalRecords = await HistoryMaster.aggregate([
//             {
//                 $lookup: {
//                     from: 'user_master',
//                     localField: 'user_id',
//                     foreignField: '_id',
//                     as: 'user_details'
//                 }
//             },
//             {
//                 $unwind: { path: '$user_details', preserveNullAndEmptyArrays: true }
//             },
//             {
//                 $match: matchCriteria
//             },
//             { $count: 'total' }
//         ]);

//         const totalRecordsCount = totalRecords.length > 0 ? totalRecords[0].total : 0;

//         return res.send(formatter.formatResponse({ history, totalRecords: totalRecordsCount }, 1, messages.historyFetched, true));
//     } catch (error) {
//         console.error("memberController.getHistory - ", error);
//         return res.send(formatter.formatResponse({}, 0, error.message, false));
//     }
// };


memberController.getHistory = async (req, res) => {
    let { page = 1, limit = 10, search = '', from_date, end_date } = req.body;
    let skip = (page - 1) * limit;

    let matchCriteria = {
        type: 'member',
        $or: [
            { status: { $regex: search, $options: 'i' } },
            { reason: { $regex: search, $options: 'i' } },
            { 'user_details.user_name': { $regex: search, $options: 'i' } },
            { 'user_details.email': { $regex: search, $options: 'i' } }
        ]
    };
    let filter = {};
    if (from_date && end_date) {
        let parsedFromDate = moment.utc(from_date, "YYYY-MM-DD").startOf('day').toDate();
        let parsedEndDate = moment.utc(end_date, "YYYY-MM-DD").endOf('day').toDate();

        filter = {
            $or: [
                {
                    $and: [
                        {
                            'user_details.freeze_at': {
                                $gte: parsedFromDate
                            }
                        },
                        {
                            'user_details.freeze_at': {
                                $lte: parsedEndDate
                            }
                        },
                        {
                            'user_details.deleted_at': null
                        }
                    ]
                },
                {
                    $and: [
                        {
                            'user_details.deleted_at': {
                                $gte: parsedFromDate
                            }
                        },
                        {
                            'user_details.deleted_at': {
                                $lte: parsedEndDate,
                            }
                        },
                        {
                            'user_details.freeze_at': null
                        }
                    ]
                }
            ]
        };
    }

    try {
        let history = await HistoryMaster.aggregate([
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'user_id',
                    foreignField: '_id',
                    as: 'user_details'
                }
            },
            {
                $unwind: { path: '$user_details', preserveNullAndEmptyArrays: true }
            },
            {
                $lookup: {
                    from: 'profile_score_master',
                    localField: 'user_id',
                    foreignField: 'user_id',
                    as: 'profile_score_main'
                }
            },
            {
                $addFields: {
                    profile_score: {
                        $sum: [
                            { $ifNull: [{ $arrayElemAt: ["$profile_score_main.appearance.score", 0] }, 0] },
                            { $ifNull: [{ $arrayElemAt: ["$profile_score_main.followers.score", 0] }, 0] },
                            { $ifNull: [{ $arrayElemAt: ["$profile_score_main.engagement.score", 0] }, 0] },
                        ]
                    }
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    let: { userId: '$user_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $and: [{ $eq: ['$user_id', '$$userId'] }, { $eq: ['$status', 'attended'] }] }
                            }
                        }
                    ],
                    as: 'event_attended'
                }
            },
            {
                $addFields: {
                    event_attended: { $size: '$event_attended' }
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    let: { userId: '$user_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $and: [{ $eq: ['$user_id', '$$userId'] }, { $eq: ['$status', 'rejected'] }] }
                            }
                        }
                    ],
                    as: 'rejection_count'
                }
            },
            {
                $addFields: {
                    rejection_count: { $size: '$rejection_count' }
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    let: { userId: '$user_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $and: [{ $eq: ['$user_id', '$$userId'] }] }
                            }
                        },
                        {
                            $unwind: '$score_status'
                        },
                        {
                            $group: {
                                _id: '$user_id',
                                late_count: {
                                    $sum: {
                                        $cond: [{ $eq: ['$score_status', 'late'] }, 1, 0]
                                    }
                                },
                                left_early_count: {
                                    $sum: {
                                        $cond: [{ $eq: ['$score_status', 'left_early'] }, 1, 0]
                                    }
                                },
                                bad_behavior_count: {
                                    $sum: {
                                        $cond: [{ $eq: ['$score_status', 'bad_behavior'] }, 1, 0]
                                    }
                                },
                                model_guest: {
                                    $sum: {
                                        $cond: [{ $eq: ['$score_status', 'model_guest'] }, 1, 0]
                                    }
                                }
                            }
                        }
                    ],
                    as: 'guest_score_counts'
                }
            },
            {
                $addFields: {
                    // profile_score: {
                    //     $sum: [
                    //         { $ifNull: [{ $arrayElemAt: ["$profile_score_main.appearance.score", 0] }, 0] },
                    //         { $ifNull: [{ $arrayElemAt: ["$profile_score_main.followers.score", 0] }, 0] },
                    //         { $ifNull: [{ $arrayElemAt: ["$profile_score_main.engagement.score", 0] }, 0] },
                    //     ]
                    // },
                    late_count: { $arrayElemAt: ["$guest_score_counts.late_count", 0] },
                    left_early_count: { $arrayElemAt: ["$guest_score_counts.left_early_count", 0] },
                    bad_behavior_count: { $arrayElemAt: ["$guest_score_counts.bad_behavior_count", 0] },
                    model_guest_count: { $arrayElemAt: ["$guest_score_counts.model_guest", 0] },
                    // occupation: { $arrayElemAt: ["$occupation_details.name", 0] } // Extract occupation name
                }
            },
            {
                $match: matchCriteria
            },
            {
                $match: filter
            },
            {
                $project: {
                    _id: '$user_details._id',
                    user_name: '$user_details.user_name',
                    last_name: '$user_details.last_name',
                    member_created_at: '$user_details.created_at',
                    email: '$user_details.email',
                    is_favourite: '$user_details.is_favourite',
                    status: 1,
                    deleted_at: '$user_details.deleted_at',
                    profile: {
                        $cond: {
                            if: { $gt: ["$user_details.profile", ""] },
                            then: { $concat: [profileBaseUrl, "$user_details.profile"] },
                            else: ""
                        }
                    },
                    freeze: '$user_details.freeze',
                    ccode: '$user_details.ccode',
                    phone: '$user_details.phone',
                    created_at: 1,
                    country: '$user_details.country',
                    followers: '$user_details.followers',
                    profile_score: 1,
                    event_attended: 1,
                    rejection_count: 1,
                    late_count: 1,
                    left_early_count: 1,
                    bad_behavior_count: 1,
                    model_guest_count: 1,
                    occupation: '$user_details.occupation',
                    reason: '$user_details.reason',
                    reject_reason: '$user_details.reject_reason',
                    freeze_reason: '$user_details.freeze_reason',
                    freeze_at: '$user_details.freeze_at',
                    appearance: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.appearance.score", 0] }, 0] },
                    profile_followers: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.followers.score", 0] }, 0] },
                    engagement: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.engagement.score", 0] }, 0] },
                }
            },
            { $sort: { created_at: -1 } },
            { $skip: skip },
            { $limit: parseInt(limit) }
        ]);

        let totalRecords = await HistoryMaster.aggregate([
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'user_id',
                    foreignField: '_id',
                    as: 'user_details'
                }
            },
            {
                $unwind: { path: '$user_details', preserveNullAndEmptyArrays: true }
            },
            {
                $match: matchCriteria
            },
            {
                $match: filter
            },
            { $count: 'total' }
        ]);

        const totalRecordsCount = totalRecords.length > 0 ? totalRecords[0].total : 0;

        return res.send(formatter.formatResponse({ history, totalRecords: totalRecordsCount }, 1, messages.historyFetched, true));
    } catch (error) {
        console.error("memberController.getHistory - ", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};




memberController.freezeUnfreeze = async (req, res) => {
    const { user_id, isfreeze, freeze_reason } = req.body;

    try {

        let user = await UserMaster.findOne({ _id: user_id })

        if (!user) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidMemberId, false));
        }
        user = await UserMaster.findByIdAndUpdate(user_id, { freeze: isfreeze, freeze_at: isfreeze ? new Date() : null, freeze_reason: freeze_reason }, { new: true });
        // await EventMaster.updateMany({ venue_id: user_id }, { freeze_at: isfreeze == true ? new Date() : null }, { new: true })

        if (isfreeze == true) {
            await HistoryMaster.create({
                user_id: user_id,
                type: "member",
                status: isfreeze ? "freeze" : "unfreeze"
            });
        } else {
            await HistoryMaster.deleteOne({ user_id: user_id });
        }

        if (isfreeze == true) {
            let mailContent = await freezeMailSend(user.user_name, freeze_reason);
            sendMail(user.email.toLowerCase(), "Account Suspension Notification", mailContent);
        } else {
            let mailContent = await unFreezeMailSend(user.user_name);
            sendMail(user.email.toLowerCase(), "Account Unfrozen and Ready for Use", mailContent);
        }

        let message = isfreeze ? messages.memberFrozen : messages.memberUnFrozen;
        return res.send(formatter.formatResponse({}, 1, message, true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, messages.message, false));
    }
};

memberController.favUnfav = async (req, res) => {
    const { user_id, isFav } = req.body;

    try {
        let user = await UserMaster.findByIdAndUpdate(user_id, { is_favourite: isFav }, { new: true });
        if (user) {
            return res.send(formatter.formatResponse({}, 1, `Member has been ${isFav ? 'favourite' : 'unfavourite'} successfully`, true));
        } else {
            return res.send(formatter.formatResponse({}, 0, messages.invalidMemberId, false));
        }


    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, messages.message, false));
    }
};

memberController.restoreDeletedMember = async (req, res) => {
    const { user_id } = req.body;

    try {
        let user = await UserMaster.findByIdAndUpdate(user_id, { deleted_at: null, reason: null, deleted_by: null }, { new: true });
        await HistoryMaster.findOneAndDelete({ user_id: user_id, status: "delete", type: 'member' })

        if (user) {
            let mailContent = await restoreAccountMailSend(user.user_name);
            sendMail(user.email.toLowerCase(), "Account Restored and Ready for Use", mailContent);
        }

        if (user) {
            return res.send(formatter.formatResponse({}, 1, messages.memberRestored, true));
        } else {
            return res.send(formatter.formatResponse({}, 0, messages.invalidMemberId, false));
        }

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, messages.message, false));
    }
};

memberController.getMemberDetails = async (req, res) => {
    const { user_id } = req.body;

    try {
        let memberDetails = await UserMaster.aggregate([
            { $match: { _id: mongoose.Types.ObjectId(user_id) } },
            {
                $lookup: {
                    from: 'guest_master',
                    let: { userId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$user_id', '$$userId'] },
                                        { $eq: ['$status', 'attended'] }
                                    ]
                                }
                            }
                        }
                    ],
                    as: 'event_attended'
                }
            },
            {
                $lookup: {
                    from: 'profile_score_master',
                    let: { userId: '$_id' },
                    pipeline: [
                        { $match: { $expr: { $eq: ['$user_id', '$$userId'] } } },
                        {
                            $addFields: {
                                total_score: {
                                    $sum: [
                                        { $ifNull: ['$appearance.score', 0] },
                                        { $ifNull: ['$followers.score', 0] },
                                        { $ifNull: ['$engagement.score', 0] },
                                    ]
                                }
                            }
                        }
                    ],
                    as: 'score_history'
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    let: { userId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$user_id', '$$userId'] },
                                        { $eq: ['$status', 'rejected'] }
                                    ]
                                }
                            }
                        }
                    ],
                    as: 'rejection_count'
                }
            },
            {
                $lookup: {
                    from: 'black_list_member_master',
                    let: { userId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ['$user_id', '$$userId'] }
                            }
                        }
                    ],
                    as: 'blacklist_info'
                }
            },
            {
                $lookup: {
                    from: 'occupation_master',
                    localField: 'occupation',
                    foreignField: '_id',
                    as: 'occupation_details',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'occupation_master',
                                localField: 'mainOccupationId',
                                foreignField: '_id',
                                as: 'main_occupation_details'
                            }
                        },
                        { $unwind: { path: '$main_occupation_details', preserveNullAndEmptyArrays: true } }
                    ]
                }
            },
            {
                $addFields: {
                    rejection_count: { $size: '$rejection_count' },
                    occupation: { $arrayElemAt: ["$occupation_details.name", 0] },
                    occupation_id: { $arrayElemAt: ["$occupation_details._id", 0] }
                }
            },
            { $unwind: { path: '$occupation_details', preserveNullAndEmptyArrays: true } },
            {
                $project: {
                    user_name: 1,
                    last_name: 1,
                    email: 1,
                    profile: {
                        $cond: {
                            if: { $gt: ["$profile", ""] },
                            then: { $concat: [profileBaseUrl, "$profile"] },
                            else: ""
                        }
                    },
                    is_favourite: 1,
                    dob: 1,
                    nationality: 1,
                    country: 1,
                    instagram_handler: 1,
                    followers: 1,
                    event_attended: { $size: '$event_attended' },
                    rejection: 1,
                    is_admin_approved: 1,
                    rejection_count: 1,
                    ccode: 1,
                    phone: 1,
                    reject_reason: 1,
                    occupation: 1,
                    occupation_id: 1,
                    freeze_reason: 1,
                    blacklist_info: '$blacklist_info',
                    score_history: {
                        $ifNull: [{ $arrayElemAt: ['$score_history', 0] }, {}]
                    },
                    occupation_details: 1,
                    level: 1,
                }
            }
        ]);

        if (memberDetails && memberDetails.length > 0) {
            return res.send(formatter.formatResponse(memberDetails[0], 1, messages.getMemberDetailsSuccess, true));
        } else {
            return res.send(formatter.formatResponse({}, 0, messages.invalidMemberId, false));
        }

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// Edit Score
memberController.editScore = async (req, res) => {
    const { user_id, appearance, followers, app_engagement } = req.body;

    try {
        // Check if the user exists
        let venue = await UserMaster.findOne({ _id: user_id });

        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidMemberId, false));
        }

        // Prepare the fields to update dynamically based on provided input
        let updateFields = {};

        if (appearance !== undefined) {
            updateFields['appearance'] = {
                score: appearance,
                date: new Date()
            };
        }

        if (app_engagement !== undefined) {
            updateFields['engagement'] = {
                score: app_engagement,
                date: new Date()
            };
        }

        // Update or create the profile score document
        await ProfileScoreMaster.findOneAndUpdate(
            { user_id: user_id },
            { $set: updateFields },
            { new: true, upsert: true } // upsert creates a new document if none exists
        );

        return res.send(formatter.formatResponse({}, 1, messages.editScoreSuccess, true));
    } catch (error) {
        console.error("Error in editScore: ", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// Update Member Info
memberController.updateMemberInfo = async (req, res) => {
    const { user_id, email, ccode, phone, user_name, last_name, dob, origionalPassword, country, occupation, nationality, instagram_handler, followers, password, appearance = 0, app_engagement = 0, level } = req.body;

    try {

        let user = await UserMaster.findOne({ _id: user_id });
        if (!user) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidMemberId, false));
        }
        let checkEmail = await UserMaster.findOne({ email: email, user_type: 'member' });
        if (checkEmail) {
            if (checkEmail._id != user_id) {
                return res.send(formatter.formatResponse({}, 0, messages.already_register_email, false));
            }
        }
        let checkPhone = await UserMaster.findOne({ ccode: ccode, phone: phone, user_type: 'member' });
        if (checkPhone) {
            if (checkPhone._id != user_id) {
                return res.send(formatter.formatResponse({}, 0, messages.already_register_phone, false));
            }
        }

        let profileImage;
        if (req.file) {
            profileImage = req.file.filename
        }

        if (password && password != "" && password != user.password) {
            let mailContent = await passwordUpdatedMail(user_name ? user_name : user.user_name, email ? email : user.email, origionalPassword);
            sendMail(user.email.toLowerCase(), "Member Password Updated by Admin", mailContent);
        }

        let mainOccupation = await OccupationMaster.findOne({ _id: occupation });
        user = await UserMaster.findOneAndUpdate({ _id: user_id }, {
            $set: { user_name, last_name, email: email.toLowerCase(), ccode, phone, occupation, main_occupation: mainOccupation?.mainOccupationId, origional_password: origionalPassword ? origionalPassword : user.origional_password, profile: profileImage, dob, country, nationality, instagram_handler, followers, password, level: level ? level : user.level, }
        }, { new: true });


        let totalFollower;
        if (followers < 1000) { totalFollower = 1; }
        else if (followers < 5000) { totalFollower = 2 }
        else if (followers < 10000) { totalFollower = 3 }
        else if (followers < 25000) { totalFollower = 4 }
        else if (followers < 50000) { totalFollower = 5 }
        else if (followers < 100000) { totalFollower = 6 }
        else if (followers < 250000) { totalFollower = 7 }
        else if (followers < 500000) { totalFollower = 8 }
        else if (followers < 999999) { totalFollower = 9 }
        else { totalFollower = 10 }



        let profileScore = await ProfileScoreMaster.findOneAndUpdate({ user_id: user_id }, {
            $set: {
                appearance: { score: appearance, date: new Date() },
                followers: { score: totalFollower * 3, date: new Date() },
                engagement: { score: app_engagement ? app_engagement : commonConfig.enagagement, date: new Date() },
            }
        }, { new: true });

        if (!profileScore) {
            await ProfileScoreMaster.create({
                user_id: user_id,
                appearance: { score: appearance },
                followers: { score: totalFollower * 3 },
                engagement: { score: app_engagement }
            })
        }
        return res.send(formatter.formatResponse({}, 1, messages.updateMemberInfoSuccess, true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Delete Member
memberController.deleteMember = async (req, res) => {
    const { user_id, reason, isPerm = "false" } = req.body;

    // await HistoryMaster.create({
    //     user_id: user_id,
    //     type: "member",
    //     status: "delete"
    // })
    if (isPerm === "false") {
        return await memberController.deleteMemberFunction(res, user_id, reason, 'admin')
    } else {
        return await memberController.deletePermanentMemberFunction(res, user_id, reason, 'admin')
    }
};


memberController.deleteMemberFunction = async (res, userID, deleteReason, user_type) => {
    try {
        let user = await UserMaster.findOneAndUpdate(
            { _id: ObjectId(userID) },
            {
                $set: {
                    deleted_at: new Date(),
                    reason: deleteReason,
                    deleted_by: user_type
                    // is_admin_approved: "pending"
                }
            },
            { new: true }
        );

        await UserMaster.updateMany({ super_venue_id: ObjectId(userID) }, { deleted_at: new Date() }, { new: true })

        await HistoryMaster.create({
            user_id: userID,
            status: 'delete',
            type: user?.user_type,
        })

        await EventMaster.updateMany({ venue_id: ObjectId(userID) }, { deleted_at: new Date() }, { new: true })
        // await GuestMaster.updateMany({ venue_id: ObjectId(userID) }, { deleted_at: new Date() }, { new: true })
        await GuestMaster.deleteMany({ venue_id: ObjectId(userID) });
        await GuestMaster.deleteMany({ user_id: ObjectId(userID) });
        await NotificationMaster.deleteMany({ receiver_id: ObjectId(userID) });

        if (user && user.user_type == "venue") {
            await UserMaster.updateMany({ order: { $ne: null }, order: { $gte: user.order } }, { $inc: { order: -1 } });
        }

        if (user) {
            let mailContent = await deleteAccountMailSend(user.user_name, deleteReason);
            sendMail(user.email.toLowerCase(), "Account Deletion Notification", mailContent);
        }

        if (user) {
            return res.send(formatter.formatResponse({}, 1, messages.deleteMemberSuccess, true));
        } else {
            return res.send(formatter.formatResponse({}, 0, messages.invalidMemberId, false));
        }
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

memberController.deletePermanentMemberFunction = async (res, userID, deleteReason, user_type) => {
    try {
        // Permanently delete the user
        let user = await UserMaster.findOneAndDelete({ _id: ObjectId(userID) });

        if (!user) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidMemberId, false));
        }

        // Permanently delete related records
        await HistoryMaster.deleteMany({ user_id: ObjectId(userID) });
        await EventMaster.deleteMany({ venue_id: ObjectId(userID) });
        await GuestMaster.deleteMany({ venue_id: ObjectId(userID) });
        await GuestMaster.deleteMany({ user_id: ObjectId(userID) });
        await NotificationMaster.deleteMany({ receiver_id: ObjectId(userID) });

        // If the user is a venue, update order for other users
        if (user.user_type === "venue") {
            await UserMaster.updateMany(
                { order: { $ne: null, $gte: user.order } },
                { $inc: { order: -1 } }
            );
        }

        // Send email notification for account deletion
        let mailContent = await deleteAccountMailSend(user.user_name, deleteReason);
        sendMail(user.email.toLowerCase(), "Account Deletion Notification", mailContent);

        return res.send(formatter.formatResponse({}, 1, messages.deleteMemberSuccess, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// Create Member
memberController.createMember = async (req, res) => {
    const { user_name, last_name, email, origionalPassword, occupation, is_admin_approved, ccode, phone, country_code, dob, country, nationality, used_referral_code, instagram_handler, followers, password, appearance = 0, app_engagement = 0, level } = req.body;

    try {

        let user = await UserMaster.findOne({
            $or: [
                { email: email.toLowerCase() },
                // { ccode: ccode, phone: phone }
            ]
        });

        if (user) {
            if (user.deleted_at != null) {
                return res.send(formatter.formatResponse({}, 0, messages.deleted_user, false));
            } else if (user.email.toLowerCase() === email.toLowerCase()) {
                return res.send(formatter.formatResponse({}, 0, messages.already_register_email, false));
            }
        }

        let userPhoneExist = await UserMaster.findOne({ ccode, phone });
        if (userPhoneExist) {
            return res.send(formatter.formatResponse({}, 0, messages.already_register_phone, false));
        }

        let profileImage;
        if (req.file) {
            profileImage = req.file.filename
        }

        if (used_referral_code && used_referral_code != "") {
            let findReferralCode = await UserMaster.findOne({ referral_code: used_referral_code });
            if (!findReferralCode) {
                return res.send(formatter.formatResponse({}, 0, messages.invalid_referral_code, false))
            }
        }

        let randomString = makeid(10)
        let mainOccupation = await OccupationMaster.findOne({ _id: occupation });
        let newMember = await UserMaster.create({ user_name, last_name, occupation, main_occupation: mainOccupation?.mainOccupationId, origional_password: origionalPassword, profile: profileImage, is_admin_approved, referral_code: randomString, used_referral_code, email: email.toLowerCase(), ccode, phone, country_code, dob, country, nationality, instagram_handler, followers, password, is_admin_approved: "approved", level });

        let totalFollower;
        if (followers < 1000) { totalFollower = 1; }
        else if (followers < 5000) { totalFollower = 2 }
        else if (followers < 10000) { totalFollower = 3 }
        else if (followers < 25000) { totalFollower = 4 }
        else if (followers < 50000) { totalFollower = 5 }
        else if (followers < 100000) { totalFollower = 6 }
        else if (followers < 250000) { totalFollower = 7 }
        else if (followers < 500000) { totalFollower = 8 }
        else if (followers < 999999) { totalFollower = 9 }
        else { totalFollower = 10 }

        let score_history = await ProfileScoreMaster.create({
            user_id: newMember._id,
            appearance: { score: appearance },
            followers: { score: totalFollower * 3 },
            engagement: { score: app_engagement ? app_engagement : commonConfig.enagagement },
        })

        newMember._doc.score_history = score_history

        let mailContent = await memberLoginCredentialMail(newMember.user_name, email, origionalPassword);
        sendMail(email.toLowerCase(), "Welcome to " + global.APP_NAME, mailContent);

        let invitedEvents = await InviteVIPMemberMaster.find({ email: email });
        if (invitedEvents && invitedEvents.length > 0) {

            for (let invitedEvent of invitedEvents) {
                console.log("invitedEvent===" + invitedEvent);

                let event = await EventMaster.findOne({ _id: invitedEvent.event_id, deleted_at: null, freeze_at: null })

                let currentAcceptedGuests = await GuestMaster.aggregate([
                    { $match: { event_id: mongoose.Types.ObjectId(invitedEvent.event_id), status: 'accepted' } },
                    {
                        $project: {
                            guestSize: {
                                $cond: {
                                    if: { $gt: [{ $size: '$guest' }, 0] },
                                    then: { $add: [1, { $size: '$guest' }] }, // Main guest + additional guests
                                    else: 1 // Only main guest
                                }
                            }
                        }
                    },
                    { $group: { _id: null, total: { $sum: '$guestSize' } } }
                ]);

                let total = 0;
                if (currentAcceptedGuests.length > 0) {
                    total = currentAcceptedGuests[0].total ? currentAcceptedGuests[0].total : 0
                } else {
                    total = 0
                }

                if (event && event.status == "publish" && event.deleted_at == null && event.freeze_at == null /*&& total < event.number_of_guest*/) {

                    let guest = await GuestMaster.findOne({ user_id: newMember._id, event_id: invitedEvent.event_id })

                    if (!guest) {
                        let qr_code = `${newMember._id}_${invitedEvent.event_id}_${event.venue_id}`
                        let encript_qr_code = await encryptDecrypt('encrypt', qr_code.toString());

                        // await GuestMaster.create({
                        //     user_id: updatedMember._id,
                        //     event_id: invitedEvent.event_id,
                        //     venue_id: event.venue_id,
                        //     guest: [],
                        //     qr_code: encript_qr_code,
                        //     // status: event.approve_member == "open" ? "accepted" : "pending",
                        //     status: "pending",
                        //     approved_by: "LDV"
                        // })
                        let addQrCode = await GuestMaster.findOneAndUpdate({ VIP_guest_email: newMember.email }, { qr_code: encript_qr_code, user_id: newMember._id, VIP_guest_email: null, VIP_guest_name: null }, { new: true })

                        // let message = `${event.approve_member == "open" ? "You have been accepted for " : "You have been invited to"} ${event?.event_name} event`
                        // let notiType = event.approve_member == "open" ? "Accepted In Event" : "Invited In Event";
                        if (addQrCode) {
                            let message = `You have been invited to ${event?.event_name} event`
                            let notiType = "Invited In Event";

                            let notifiObj = {
                                receiver_id: newMember._id,
                                event_id: invitedEvent.event_id,
                                msg: message,
                                qr_code: encript_qr_code,
                                notiType: notiType,
                            }
                            let pushNotification = true
                            let device_token = newMember?.device_token

                            await sendNotification(notifiObj, pushNotification, device_token, message)
                        }

                    }
                }
                await InviteVIPMemberMaster.findOneAndDelete({ _id: invitedEvent._id })
            }
        }

        return res.send(formatter.formatResponse(newMember, 1, messages.createMemberSuccess, true));
    } catch (error) {
        console.log("error====" + error);
        console.log("message====" + error.message);

        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};
function makeid(length) {
    let result = '';
    let characters = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let charactersLength = characters.length;
    for (let i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() *
            charactersLength));
    }
    return result;
}

memberController.getMemberHistory = async (req, res) => {
    try {
        const { user_id, page, limit } = req.body;

        if (!user_id) {
            return res.send(formatter.formatResponse({}, 0, "user_id is required", false));
        }

        const matchStage = {
            user_id: new mongoose.Types.ObjectId(user_id),
            score_status: { $exists: true, $not: { $size: 0 } },
            $expr: {
                $gt: [
                    {
                        $size: {
                            $filter: {
                                input: "$score_status",
                                as: "status",
                                cond: { $ne: ["$$status", ""] } // Exclude blank strings
                            }
                        }
                    },
                    0
                ]
            }
        };

        const commonStages = [
            {
                $lookup: {
                    from: 'event_master',
                    localField: 'event_id',
                    foreignField: '_id',
                    as: 'event'
                }
            },
            {
                $unwind: {
                    path: '$event',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'venue_id',
                    foreignField: '_id',
                    as: 'venue'
                }
            },
            {
                $unwind: {
                    path: '$venue',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $sort: { created_at: -1 }
            },
            {
                $project: {
                    _id: 1,
                    user_id: 1,
                    VIP_guest_email: 1,
                    VIP_guest_name: 1,
                    event_id: 1,
                    venue_id: 1,
                    guest: 1,
                    qr_code: 1,
                    status: 1,
                    approved_by: 1,
                    score_status: 1,
                    is_mark: 1,
                    is_last: 1,
                    created_at: 1,
                    updated_at: 1,
                    event: {
                        _id: 1,
                        event_name: 1,
                        event_date: 1,
                        event_type: 1
                    },
                    venue: {
                        _id: 1,
                        user_name: 1,
                        last_name: 1,
                        email: 1,
                        phone: 1,
                        user_type: 1,
                        company_name: 1,
                    }
                }
            }
        ];

        const aggregationPipeline = [
            { $match: matchStage },
            ...commonStages
        ];


        let total = 0;
        // Apply pagination only if page and limit are provided
        if (page && limit) {
            // Count total matching documents
            const totalCountResult = await GuestMaster.aggregate([
                { $match: matchStage },
                { $count: "total" }
            ]);

            total = totalCountResult[0]?.total || 0;
            const skip = (parseInt(page) - 1) * parseInt(limit);
            aggregationPipeline.splice(aggregationPipeline.length - 1, 0, { $skip: skip }, { $limit: parseInt(limit) });
        }

        const history = await GuestMaster.aggregate(aggregationPipeline);

        return res.send(formatter.formatResponse({
            total,
            data: history
        }, 1, "Member history fetched successfully", true));
    } catch (error) {
        console.error("Error in getMemberHistory:", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};
module.exports = memberController;
