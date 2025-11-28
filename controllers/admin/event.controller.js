const EventMaster = require('../../models/EventMaster');
const GuestMaster = require('../../models/GuestMaster');
const UserMaster = require('../../models/UserMaster');
const EventImageMaster = require('../../models/EventImageMaster');
const NotificationMaster = require('../../models/NotificationMaster');
const OfferEventMaster = require('../../models/OfferEventMaster');
const responseFormatter = require('../../utils/response-formatter');
const formatter = new responseFormatter()
const mongoose = require('mongoose');
const messages = require('../../config/messages');
const sendNotification = require('../../utils/sendNotification')
const encryptDecrypt = require('../../utils/EncryptDecrypt');
const eventController = {};
const path = require('path');
const fs = require('fs');
const publicPath = basedir + "/public/";
const { ObjectId } = require('mongodb')
const moment = require('moment');
const sendMail = require("../../utils/sendMail");
const { sendEventInvitationMail, EventFullMail, EventAssignedMail, GuestAcceptMail } = require("../../utils/ContentProvider");
const ConfigMaster = require('../../models/ConfigMaster');
const InviteVIPMemberMaster = require('../../models/InviteVIPMemberMaster');
const AdminNotificationMaster = require('../../models/AdminNotificationMaster');
const eventCtrl = require('../user/event.controller');
const commonConfig = require('../../config/common.config');
const { reoccurrenceEvent } = require('../user/event.controller');
const EventLogMaster = require('../../models/EventLogMaster');
const { sendFirebaseNotificationToMultiple } = require('../../utils/notification');
const GroupMessageMaster = require('../../models/GroupMessageMaster');
const BlackListMemberMaster = require('../../models/BlackListMemberMaster');
const profileBaseUrl = `${APP_URL}/public/profile/`; // Define the base URL for profile images
const msgBaseUrl = `${APP_URL}/public/chat_img/`; // Define the base URL for message images
// const sendSMS = require('../../utils/sendSMS');
// Get Event Detail

// eventController.getEventDetail = async (req, res) => {
//     const { event_id } = req.body;
//     try {
//         // let eventDetails = await EventMaster.aggregate([
//         //     {
//         //         $match: {
//         //             _id: mongoose.Types.ObjectId(event_id),
//         //             deleted_at: null
//         //         }
//         //     },
//         //     {
//         //         $lookup: {
//         //             from: 'user_master',
//         //             localField: 'venue_id',
//         //             foreignField: '_id',
//         //             as: 'venue_info'
//         //         }
//         //     },
//         //     {
//         //         $unwind: {
//         //             path: '$venue_info',
//         //             preserveNullAndEmptyArrays: true
//         //         }
//         //     },
//         //     {
//         //         $lookup: {
//         //             from: 'event_image_master',
//         //             localField: '_id',
//         //             foreignField: 'event_id',
//         //             as: 'images'
//         //         }
//         //     },
//         //     {
//         //         $lookup: {
//         //             from: 'guest_master',
//         //             let: { eventId: '$_id' },
//         //             pipeline: [
//         //                 {
//         //                     $match: {
//         //                         $expr: {
//         //                             $and: [
//         //                                 { $eq: ['$event_id', '$$eventId'] },
//         //                                 { $in: ['$status', ['accepted', 'attended', 'unattended']] }
//         //                             ]
//         //                         }
//         //                     }
//         //                 },
//         //                 {
//         //                     $lookup: {
//         //                         from: 'user_master',
//         //                         localField: 'user_id',
//         //                         foreignField: '_id',
//         //                         as: 'guest_info'
//         //                     }
//         //                 },
//         //                 {
//         //                     $unwind: '$guest_info'
//         //                 },
//         //                 {
//         //                     $lookup: {
//         //                         from: 'profile_score_master',
//         //                         localField: 'user_id',
//         //                         foreignField: 'user_id',
//         //                         as: 'profile_score'
//         //                     }
//         //                 },
//         //                 {
//         //                     $addFields: {
//         //                         profile_score: {
//         //                             $sum: [
//         //                                 { $ifNull: [{ $arrayElemAt: ["$profile_score.appearance.score", 0] }, 0] },
//         //                                 { $ifNull: [{ $arrayElemAt: ["$profile_score.followers.score", 0] }, 0] },
//         //                                 { $ifNull: [{ $arrayElemAt: ["$profile_score.engagement.score", 0] }, 0] },
//         //                             ]
//         //                         }
//         //                     }
//         //                 },
//         //                 {
//         //                     $project: {
//         //                         'guest_info.user_name': 1,
//         //                         'guest_info.email': 1,
//         //                         'guest_info.followers': 1,
//         //                         'guest_info.country': 1,
//         //                         'guest_info.instagram_handler': 1,
//         //                         'guest_info.profile': {
//         //                             $cond: {
//         //                                 if: { $eq: ['$guest_info.profile', ''] },
//         //                                 then: '',
//         //                                 else: { $concat: [`${global.APP_URL}/public/profile/`, '$guest_info.profile'] }
//         //                             }
//         //                         },
//         //                         user_id: 1,
//         //                         additional_guest: { $size: '$guest' },
//         //                         guest: 1,
//         //                         is_mark: 1,
//         //                         profile_score: 1
//         //                     }
//         //                 }
//         //             ],
//         //             as: 'guestList'
//         //         }
//         //     },
//         //     {
//         //         $lookup: {
//         //             from: 'guest_master',
//         //             let: { eventId: '$_id' },
//         //             pipeline: [
//         //                 {
//         //                     $match: {
//         //                         $expr: {
//         //                             $and: [
//         //                                 { $eq: ['$event_id', '$$eventId'] },
//         //                                 { $eq: ['$status', 'pending'] }
//         //                             ]
//         //                         }
//         //                     }
//         //                 },
//         //                 {
//         //                     $lookup: {
//         //                         from: 'user_master',
//         //                         localField: 'user_id',
//         //                         foreignField: '_id',
//         //                         as: 'guest_info'
//         //                     }
//         //                 },
//         //                 {
//         //                     $unwind: '$guest_info'
//         //                 },
//         //                 {
//         //                     $lookup: {
//         //                         from: 'profile_score_master',
//         //                         localField: 'user_id',
//         //                         foreignField: 'user_id',
//         //                         as: 'profile_score'
//         //                     }
//         //                 },
//         //                 {
//         //                     $addFields: {
//         //                         profile_score: {
//         //                             $sum: [
//         //                                 { $ifNull: [{ $arrayElemAt: ["$profile_score.appearance.score", 0] }, 0] },
//         //                                 { $ifNull: [{ $arrayElemAt: ["$profile_score.followers.score", 0] }, 0] },
//         //                                 { $ifNull: [{ $arrayElemAt: ["$profile_score.engagement.score", 0] }, 0] },
//         //                             ]
//         //                         }
//         //                     }
//         //                 },
//         //                 {
//         //                     $project: {
//         //                         'guest_info.user_name': 1,
//         //                         'guest_info.email': 1,
//         //                         'guest_info.followers': 1,
//         //                         'guest_info.country': 1,
//         //                         'guest_info.instagram_handler': 1,
//         //                         'guest_info.profile': {
//         //                             $cond: {
//         //                                 if: { $eq: ['$guest_info.profile', ''] },
//         //                                 then: '',
//         //                                 else: { $concat: [`${global.APP_URL}/public/profile/`, '$guest_info.profile'] }
//         //                             }
//         //                         },
//         //                         user_id: 1,
//         //                         additional_guest: { $size: '$guest' },
//         //                         guest: 1,
//         //                         is_mark: 1,
//         //                         profile_score: 1
//         //                     }
//         //                 }
//         //             ],
//         //             as: 'approvalList'
//         //         }
//         //     },
//         //     {
//         //         $project: {
//         //             event_name: 1,
//         //             category: 1,
//         //             event_date: 1,
//         //             start_time: 1,
//         //             end_time: 1,
//         //             event_location: 1,
//         //             location: 1,
//         //             offering: 1,
//         //             reoccurrence: 1,
//         //             interval: 1,
//         //             on_days: 1,
//         //             until: 1,
//         //             week: 1,
//         //             day_of_week: 1,
//         //             date_of_month: 1,
//         //             event_status: 1,
//         //             is_full: 1,
//         //             is_last: 1,
//         //             number_of_guest: 1,
//         //             approve_member: 1,
//         //             special_instructions: 1,
//         //             auto_select_member: 1,
//         //             event_open_for_Registration: 1,
//         //             status: 1,
//         //             special_event: 1,
//         //             venue_info: {
//         //                 user_name: '$venue_info.user_name',
//         //                 company_name: '$venue_info.company_name',
//         //                 email: '$venue_info.email',
//         //                 profile: {
//         //                     $cond: {
//         //                         if: { $eq: ['$venue_info.profile', ''] },
//         //                         then: '',
//         //                         else: { $concat: [`${global.APP_URL}/public/profile/`, '$venue_info.profile'] }
//         //                     }
//         //                 }
//         //             },
//         //             images: {
//         //                 $map: {
//         //                     input: '$images',
//         //                     as: 'image',
//         //                     in: {
//         //                         _id: '$$image._id',
//         //                         image: { $concat: [`${global.APP_URL}/public/eventImage/`, '$$image.image'] }
//         //                     }
//         //                 }
//         //             },
//         //             guestList: 1,
//         //             approvalList: 1
//         //         }
//         //     }
//         // ]);

//         let eventDetails = await EventMaster.aggregate([
//             {
//                 $match: {
//                     _id: mongoose.Types.ObjectId(event_id),
//                     deleted_at: null
//                 }
//             },
//             {
//                 $lookup: {
//                     from: 'user_master',
//                     localField: 'venue_id',
//                     foreignField: '_id',
//                     as: 'venue_info'
//                 }
//             },
//             {
//                 $unwind: {
//                     path: '$venue_info',
//                     preserveNullAndEmptyArrays: true
//                 }
//             },
//             {
//                 $lookup: {
//                     from: 'event_image_master',
//                     localField: '_id',
//                     foreignField: 'event_id',
//                     as: 'images'
//                 }
//             },
//             {
//                 $lookup: {
//                     from: 'guest_master',
//                     let: { eventId: '$_id' },
//                     pipeline: [
//                         {
//                             $match: {
//                                 $expr: {
//                                     $and: [
//                                         { $eq: ['$event_id', '$$eventId'] },
//                                         { $in: ['$status', ['accepted', 'attended', 'unattended']] }
//                                     ]
//                                 }
//                             }
//                         },
//                         {
//                             $lookup: {
//                                 from: 'user_master',
//                                 localField: 'user_id',
//                                 foreignField: '_id',
//                                 as: 'guest_info'
//                             }
//                         },
//                         {
//                             $unwind: {
//                                 path: '$guest_info',
//                                 preserveNullAndEmptyArrays: true
//                             }
//                         },
//                         {
//                             $lookup: {
//                                 from: 'profile_score_master',
//                                 localField: 'user_id',
//                                 foreignField: 'user_id',
//                                 as: 'profile_score'
//                             }
//                         },
//                         {
//                             $addFields: {
//                                 profile_score: {
//                                     $sum: [
//                                         { $ifNull: [{ $arrayElemAt: ["$profile_score.appearance.score", 0] }, 0] },
//                                         { $ifNull: [{ $arrayElemAt: ["$profile_score.followers.score", 0] }, 0] },
//                                         { $ifNull: [{ $arrayElemAt: ["$profile_score.engagement.score", 0] }, 0] }
//                                     ]
//                                 },
//                                 additional_guest: { $size: { $ifNull: ['$guest', []] } }
//                             }
//                         },
//                         {
//                             $project: {
//                                 'guest_info.user_name': { $ifNull: ['$guest_info.user_name', null] },
//                                 'guest_info.email': { $ifNull: ['$guest_info.email', null] },
//                                 'guest_info.followers': { $ifNull: ['$guest_info.followers', null] },
//                                 'guest_info.country': { $ifNull: ['$guest_info.country', null] },
//                                 'guest_info.instagram_handler': { $ifNull: ['$guest_info.instagram_handler', null] },
//                                 'guest_info.profile': {
//                                     $cond: {
//                                         if: { $or: [{ $eq: ['$guest_info.profile', ''] }, { $eq: ['$guest_info.profile', null] }] },
//                                         then: null,
//                                         else: { $concat: [`${global.APP_URL}/public/profile/`, '$guest_info.profile'] }
//                                     }
//                                 },
//                                 VIP_guest_name: 1,
//                                 VIP_guest_email: 1,
//                                 user_id: 1,
//                                 additional_guest: 1,
//                                 guest: 1,
//                                 is_mark: 1,
//                                 profile_score: 1
//                             }
//                         },
//                         {
//                             $sort:{
//                                 created_at: -1
//                             }
//                         }
//                     ],
//                     as: 'guestList',
//                 }
//             },
//             {
//                 $lookup: {
//                     from: 'guest_master',
//                     let: { eventId: '$_id' },
//                     pipeline: [
//                         {
//                             $match: {
//                                 $expr: {
//                                     $and: [
//                                         { $eq: ['$event_id', '$$eventId'] },
//                                         { $eq: ['$status', 'pending'] }
//                                     ]
//                                 }
//                             }
//                         },
//                         {
//                             $lookup: {
//                                 from: 'user_master',
//                                 localField: 'user_id',
//                                 foreignField: '_id',
//                                 as: 'guest_info'
//                             }
//                         },
//                         {
//                             $unwind: {
//                                 path: '$guest_info',
//                                 preserveNullAndEmptyArrays: true
//                             }
//                         },
//                         {
//                             $lookup: {
//                                 from: 'profile_score_master',
//                                 localField: 'user_id',
//                                 foreignField: 'user_id',
//                                 as: 'profile_score'
//                             }
//                         },
//                         {
//                             $addFields: {
//                                 profile_score: {
//                                     $sum: [
//                                         { $ifNull: [{ $arrayElemAt: ["$profile_score.appearance.score", 0] }, 0] },
//                                         { $ifNull: [{ $arrayElemAt: ["$profile_score.followers.score", 0] }, 0] },
//                                         { $ifNull: [{ $arrayElemAt: ["$profile_score.engagement.score", 0] }, 0] }
//                                     ]
//                                 }
//                             }
//                         },
//                         {
//                             $project: {
//                                 'guest_info.user_name': 1,
//                                 'guest_info.email': 1,
//                                 'guest_info.followers': 1,
//                                 'guest_info.country': 1,
//                                 'guest_info.instagram_handler': 1,
//                                 'guest_info.VIP_guest_name': 1,
//                                 'guest_info.VIP_guest_email': 1,
//                                 'guest_info.profile': {
//                                     $cond: {
//                                         if: { $eq: ['$guest_info.profile', ''] },
//                                         then: '',
//                                         else: { $concat: [`${global.APP_URL}/public/profile/`, '$guest_info.profile'] }
//                                     }
//                                 },
//                                 VIP_guest_name: 1,
//                                 VIP_guest_email: 1,
//                                 user_id: 1,
//                                 additional_guest: { $size: { $ifNull: ['$guest', []] } },
//                                 guest: 1,
//                                 is_mark: 1,
//                                 profile_score: 1
//                             }
//                         },
//                         {
//                             $sort:{
//                                 created_at: -1
//                             }
//                         }
//                     ],
//                     as: 'approvalList',
//                 }
//             },
//             {
//                 $addFields: {
//                     available_spot: { $subtract: ['$number_of_guest', { $size: '$guestList' }] }
//                 }
//             },
//             {
//                 $project: {
//                     event_name: 1,
//                     category: 1,
//                     event_date: 1,
//                     start_time: 1,
//                     end_time: 1,
//                     event_location: 1,
//                     location: 1,
//                     offering: 1,
//                     reoccurrence: 1,
//                     interval: 1,
//                     on_days: 1,
//                     until: 1,
//                     week: 1,
//                     day_of_week: 1,
//                     date_of_month: 1,
//                     event_status: 1,
//                     is_full: 1,
//                     is_last: 1,
//                     number_of_guest: 1,
//                     approve_member: 1,
//                     special_instructions: 1,
//                     auto_select_member: 1,
//                     event_open_for_Registration: 1,
//                     status: 1,
//                     special_event: 1,
//                     venue_info: {
//                         user_name: '$venue_info.user_name',
//                         company_name: '$venue_info.company_name',
//                         email: '$venue_info.email',
//                         profile: {
//                             $cond: {
//                                 if: { $eq: ['$venue_info.profile', ''] },
//                                 then: '',
//                                 else: { $concat: [`${global.APP_URL}/public/profile/`, '$venue_info.profile'] }
//                             }
//                         }
//                     },
//                     images: {
//                         $map: {
//                             input: '$images',
//                             as: 'image',
//                             in: {
//                                 _id: '$$image._id',
//                                 image: { $concat: [`${global.APP_URL}/public/eventImage/`, '$$image.image'] }
//                             }
//                         }
//                     },
//                     guestList: 1,
//                     approvalList: 1,
//                     available_spot: 1,
//                 }
//             }
//         ]);

//         // if (!eventDetails || eventDetails.length === 0) {
//         //     return res.send(formatter.formatResponse({}, 0, messages.eventNotFound, false));
//         // }

//         res.send(formatter.formatResponse(eventDetails && eventDetails.length > 0 ? eventDetails[0] : {}, 1, messages.eventDetailFetched, true));
//     } catch (error) {
//         res.send(formatter.formatResponse({}, 0, error.message, false));
//     }
// };

eventController.getEventDetail = async (req, res) => {
    const { event_id } = req.body;
    try {
        const eventDetails = await EventMaster.aggregate([
            {
                $match: {
                    _id: mongoose.Types.ObjectId(event_id),
                    deleted_at: null
                }
            },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'venue_id',
                    foreignField: '_id',
                    as: 'venue_info'
                }
            },
            {
                $unwind: {
                    path: '$venue_info',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: 'event_image_master',
                    localField: '_id',
                    foreignField: 'event_id',
                    as: 'images'
                }
            },
            // -------- guestList with deduplication --------
            {
                $lookup: {
                    from: 'guest_master',
                    let: { eventId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$event_id', '$$eventId'] },
                                        { $in: ['$status', ['accepted', 'attended', 'unattended']] },
                                        { $eq: ['$deleted_at', null] }
                                    ]
                                }
                            }
                        },
                        { $sort: { created_at: -1 } },
                        {
                            $group: {
                                _id: '$user_id',
                                doc: { $first: '$$ROOT' }
                            }
                        },
                        { $replaceRoot: { newRoot: '$doc' } },
                        {
                            $lookup: {
                                from: 'user_master',
                                localField: 'user_id',
                                foreignField: '_id',
                                as: 'guest_info'
                            }
                        },
                        { $unwind: { path: '$guest_info', preserveNullAndEmptyArrays: true } },
                        {
                            $lookup: {
                                from: 'profile_score_master',
                                localField: 'user_id',
                                foreignField: 'user_id',
                                as: 'profile_score'
                            }
                        },
                        {
                            $addFields: {
                                profile_score: {
                                    $sum: [
                                        { $ifNull: [{ $arrayElemAt: ["$profile_score.appearance.score", 0] }, 0] },
                                        { $ifNull: [{ $arrayElemAt: ["$profile_score.followers.score", 0] }, 0] },
                                        { $ifNull: [{ $arrayElemAt: ["$profile_score.engagement.score", 0] }, 0] }
                                    ]
                                },
                                additional_guest: { $size: { $ifNull: ['$guest', []] } }
                            }
                        },
                        {
                            $project: {
                                'guest_info.user_name': 1,
                                'guest_info.email': 1,
                                'guest_info.followers': 1,
                                'guest_info.country': 1,
                                'guest_info.instagram_handler': 1,
                                'guest_info.profile': {
                                    $cond: {
                                        if: { $or: [{ $eq: ['$guest_info.profile', ''] }, { $eq: ['$guest_info.profile', null] }] },
                                        then: null,
                                        else: { $concat: [`${global.APP_URL}/public/profile/`, '$guest_info.profile'] }
                                    }
                                },
                                VIP_guest_name: 1,
                                VIP_guest_email: 1,
                                user_id: 1,
                                additional_guest: 1,
                                guest: 1,
                                is_mark: 1,
                                profile_score: 1
                            }
                        }
                    ],
                    as: 'guestList',
                }
            },
            // -------- approvalList with deduplication --------
            {
                $lookup: {
                    from: 'guest_master',
                    let: { eventId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$event_id', '$$eventId'] },
                                        { $eq: ['$status', 'pending'] },
                                        { $eq: ['$deleted_at', null] }

                                    ]
                                }
                            }
                        },
                        { $sort: { created_at: -1 } },
                        {
                            $group: {
                                _id: '$user_id',
                                doc: { $first: '$$ROOT' }
                            }
                        },
                        { $replaceRoot: { newRoot: '$doc' } },
                        {
                            $lookup: {
                                from: 'user_master',
                                localField: 'user_id',
                                foreignField: '_id',
                                as: 'guest_info'
                            }
                        },
                        { $unwind: { path: '$guest_info', preserveNullAndEmptyArrays: true } },
                        {
                            $lookup: {
                                from: 'profile_score_master',
                                localField: 'user_id',
                                foreignField: 'user_id',
                                as: 'profile_score'
                            }
                        },
                        {
                            $addFields: {
                                profile_score: {
                                    $sum: [
                                        { $ifNull: [{ $arrayElemAt: ["$profile_score.appearance.score", 0] }, 0] },
                                        { $ifNull: [{ $arrayElemAt: ["$profile_score.followers.score", 0] }, 0] },
                                        { $ifNull: [{ $arrayElemAt: ["$profile_score.engagement.score", 0] }, 0] }
                                    ]
                                },
                                additional_guest: { $size: { $ifNull: ['$guest', []] } }
                            }
                        },
                        {
                            $project: {
                                'guest_info.user_name': 1,
                                'guest_info.email': 1,
                                'guest_info.followers': 1,
                                'guest_info.country': 1,
                                'guest_info.instagram_handler': 1,
                                'guest_info.profile': {
                                    $cond: {
                                        if: { $or: [{ $eq: ['$guest_info.profile', ''] }, { $eq: ['$guest_info.profile', null] }] },
                                        then: null,
                                        else: { $concat: [`${global.APP_URL}/public/profile/`, '$guest_info.profile'] }
                                    }
                                },
                                VIP_guest_name: 1,
                                VIP_guest_email: 1,
                                user_id: 1,
                                additional_guest: 1,
                                guest: 1,
                                is_mark: 1,
                                profile_score: 1
                            }
                        }
                    ],
                    as: 'approvalList',
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    let: { eventId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$event_id', '$$eventId'] },
                                        { $eq: ['$status', 'rejected'] },
                                        { $eq: ['$deleted_at', null] }
                                    ]
                                }
                            }
                        },
                        { $sort: { created_at: -1 } },
                        {
                            $group: {
                                _id: '$user_id',
                                doc: { $first: '$$ROOT' }
                            }
                        },
                        { $replaceRoot: { newRoot: '$doc' } },
                        {
                            $lookup: {
                                from: 'user_master',
                                localField: 'user_id',
                                foreignField: '_id',
                                as: 'guest_info'
                            }
                        },
                        { $unwind: { path: '$guest_info', preserveNullAndEmptyArrays: true } },
                        {
                            $lookup: {
                                from: 'profile_score_master',
                                localField: 'user_id',
                                foreignField: 'user_id',
                                as: 'profile_score'
                            }
                        },
                        {
                            $addFields: {
                                profile_score: {
                                    $sum: [
                                        { $ifNull: [{ $arrayElemAt: ["$profile_score.appearance.score", 0] }, 0] },
                                        { $ifNull: [{ $arrayElemAt: ["$profile_score.followers.score", 0] }, 0] },
                                        { $ifNull: [{ $arrayElemAt: ["$profile_score.engagement.score", 0] }, 0] }
                                    ]
                                },
                                additional_guest: { $size: { $ifNull: ['$guest', []] } }
                            }
                        },
                        {
                            $project: {
                                'guest_info.user_name': 1,
                                'guest_info.email': 1,
                                'guest_info.followers': 1,
                                'guest_info.country': 1,
                                'guest_info.instagram_handler': 1,
                                'guest_info.profile': {
                                    $cond: {
                                        if: { $or: [{ $eq: ['$guest_info.profile', ''] }, { $eq: ['$guest_info.profile', null] }] },
                                        then: null,
                                        else: { $concat: [`${global.APP_URL}/public/profile/`, '$guest_info.profile'] }
                                    }
                                },
                                VIP_guest_name: 1,
                                VIP_guest_email: 1,
                                user_id: 1,
                                additional_guest: 1,
                                guest: 1,
                                is_mark: 1,
                                profile_score: 1
                            }
                        }
                    ],
                    as: 'cancelList',
                }
            },
            {
                $addFields: {
                    available_spot: { $subtract: ['$number_of_guest', { $size: '$guestList' }] }
                }
            },
            {
                $project: {
                    event_name: 1,
                    category: 1,
                    event_date: 1,
                    start_time: 1,
                    end_time: 1,
                    event_location: 1,
                    location: 1,
                    offering: 1,
                    reoccurrence: 1,
                    interval: 1,
                    on_days: 1,
                    until: 1,
                    week: 1,
                    day_of_week: 1,
                    date_of_month: 1,
                    event_status: 1,
                    is_full: 1,
                    is_last: 1,
                    number_of_guest: 1,
                    approve_member: 1,
                    special_instructions: 1,
                    auto_select_member: 1,
                    event_open_for_Registration: 1,
                    status: 1,
                    special_event: 1,
                    venue_info: {
                        id: '$venue_info._id',
                        user_name: '$venue_info.user_name',
                        company_name: '$venue_info.company_name',
                        email: '$venue_info.email',
                        profile: {
                            $cond: {
                                if: { $eq: ['$venue_info.profile', ''] },
                                then: '',
                                else: { $concat: [`${global.APP_URL}/public/profile/`, '$venue_info.profile'] }
                            }
                        }
                    },
                    images: {
                        $map: {
                            input: '$images',
                            as: 'image',
                            in: {
                                _id: '$$image._id',
                                image: { $concat: [`${global.APP_URL}/public/eventImage/`, '$$image.image'] }
                            }
                        }
                    },
                    guestList: 1,
                    approvalList: 1,
                    cancelList: 1,
                    available_spot: 1,
                    dress_code: 1,
                    category_img: {
                        $cond: {
                            if: { $or: [{ $eq: ['$category_img', ''] }, { $eq: ['$category_img', null] }] },
                            then: '',
                            else: { $concat: [`${global.APP_URL}/public/category/`, '$category_img'] }
                        }
                    }
                }
            }
        ]);

        const event = eventDetails[0];
        if (event?.approvalList?.length > 0) {
            const { start_time, end_time } = event;

            for (const guest of event.approvalList) {
                const checkUnfitProfile = await GuestMaster.findOne({
                    venue_id: event.venue_info.id,
                    user_id: guest.user_id,
                    score_status: { $in: ["unfit_profile"] },
                    deleted_at: null
                });

                const getBlackListMember = await BlackListMemberMaster.findOne({
                    venue_id: event.venue_info.id,
                    user_id: guest.user_id,
                    deleted_at: null
                });

                guest.unfit_profile = !!checkUnfitProfile ? true : getBlackListMember ? true : false

                const conflictingEvent = await GuestMaster.aggregate([
                    {
                        $match: {
                            user_id: guest.user_id,
                            status: { $in: ['accepted', 'attended', 'unattended'] },
                            deleted_at: null
                        }
                    },
                    {
                        $lookup: {
                            from: 'event_master',
                            localField: 'event_id',
                            foreignField: '_id',
                            as: 'event_info'
                        }
                    },
                    { $unwind: '$event_info' },
                    {
                        $match: {
                            'event_info._id': { $ne: mongoose.Types.ObjectId(event_id) },
                            'event_info.deleted_at': null,
                            $expr: {
                                $or: [
                                    {
                                        $and: [
                                            { $gte: [start_time, { $toDate: '$event_info.start_time' }] },
                                            {
                                                $lte: [start_time, {
                                                    $dateAdd: {
                                                        startDate: { $toDate: '$event_info.end_time' },
                                                        unit: 'hour',
                                                        amount: 2
                                                    }
                                                }]
                                            }
                                        ]
                                    },
                                    {
                                        $and: [
                                            { $gte: [end_time, { $toDate: '$event_info.start_time' }] },
                                            {
                                                $lte: [end_time, {
                                                    $dateAdd: {
                                                        startDate: { $toDate: '$event_info.end_time' },
                                                        unit: 'hour',
                                                        amount: 2
                                                    }
                                                }]
                                            }
                                        ]
                                    },
                                ]
                            }
                        }
                    },
                    { $limit: 1 }
                ]);

                guest.has_time_conflict = conflictingEvent.length > 0;
            }
        }

        res.send(formatter.formatResponse(eventDetails && eventDetails.length > 0 ? eventDetails[0] : {}, 1, messages.eventDetailFetched, true));
    } catch (error) {
        res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// Cancel Guest
eventController.cancelGuest = async (req, res) => {
    const { guest_ids, event_id, msg } = req.body;

    try {
        if (guest_ids.length > 0 && event_id) {
            // Fetch guests to be canceled to retrieve `user_id`
            const guestsToCancel = await GuestMaster.find({ _id: { $in: guest_ids.map(id => mongoose.Types.ObjectId(id)) } });

            if (guestsToCancel.length === 0) {
                return res.send(formatter.formatResponse({}, 0, messages.invalidGuestIDs, false));
            }

            // Update the status of the guests to "rejected"
            await GuestMaster.updateMany({ _id: { $in: guest_ids.map(id => mongoose.Types.ObjectId(id)) } }, { status: "rejected" });

            for (let guest of guestsToCancel) {
                await NotificationMaster.findOneAndDelete({ event_id: event_id, receiver_id: guest.user_id });
            }

            let notifications = guestsToCancel.map(guest => ({
                receiver_id: guest.user_id,
                event_id,
                msg: msg,
                notiType: "Cancel Guest",
            }));
            let userIds = guestsToCancel.map(guest => guest.user_id);
            let users = await UserMaster.find({ _id: { $in: userIds } }, { _id: 1, device_token: 1 });

            for (let notification of notifications) {
                let user = users.find(u => u._id.toString() === notification.receiver_id.toString());
                await NotificationMaster.deleteOne({ event_id: event_id, receiver_id: notification.receiver_id, notiType: { $in: ["Invited In Event", "Accepted In Event"] } })
                // await AdminNotificationMaster.create({
                //     receiver_id: commonConfig.admin_id,
                //     sender_id: notification.receiver_id,
                //     event_id: event_id,
                //     msg: msg,
                //     notiType: 'Cancel Guest',
                // })
                await sendNotification(notification, true, user.device_token, notification.msg);
            }

            let currentAcceptedGuests = await GuestMaster.aggregate([
                { $match: { event_id: ObjectId(event_id), status: 'accepted', deleted_at: null } },
                {
                    $project: {
                        guestSize: {
                            $cond: {
                                if: { $gt: [{ $size: '$guest' }, 0] },
                                then: { $add: [1, { $size: '$guest' }] },
                                else: 1
                            }
                        }
                    }
                },
                { $group: { _id: null, total: { $sum: '$guestSize' } } }
            ]);


            let currentAcceptedCount = currentAcceptedGuests.length > 0 ? currentAcceptedGuests[0].total : 0;

            let eventExist = await EventMaster.findOne({ _id: event_id });
            let availableSpot = eventExist.number_of_guest - currentAcceptedCount;
            if (availableSpot > 0 && eventExist.is_full == true && eventExist.event_status == "") {
                await EventMaster.findOneAndUpdate({ _id: event_id }, { is_full: false })
            }
            return res.send(formatter.formatResponse({}, 1, messages.guestDeleted, true));
        } else {
            return res.send(formatter.formatResponse({}, 0, messages.invalidGuestIDs, false));
        }
    } catch (error) {
        console.error("Error in cancelGuest: ", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// Delete Event
eventController.deleteEvent = async (req, res) => {
    const { event_id, reason, description } = req.body;

    try {

        let event = await EventMaster.findById(event_id)
        if (!event) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidEventID, false));
        }

        await Promise.all([
            EventMaster.findOneAndUpdate({ _id: mongoose.Types.ObjectId(event_id) }, { deleted_at: Date.now(), reason: reason, description: description }),
            GuestMaster.updateMany({ event_id: mongoose.Types.ObjectId(event_id) }, { deleted_at: Date.now() }),
            EventLogMaster.create({
                event_id: event_id,
                admin_id: req.user._id,
                status: 'Cancelled Event'
            })
        ])

        const isPast = moment(event.end_time).isBefore(moment());

        if (!isPast) {
            let memberList = await GuestMaster.find({ event_id: event_id, user_id: { $ne: null } }).populate('user_id', '_id device_token').populate('event_id', 'event_name');
            for (member of memberList) {
                let msg = `${member.event_id.event_name} event cancel`;
                let notifiObj = {
                    sender_id: req.user._id,
                    receiver_id: member.user_id._id,
                    event_id: member.event_id._id,
                    msg: description || `${member.event_id.event_name} event cancelled`,

                    notiType: 'Event Cancel',
                }
                // let pushNotification = true
                let device_token = member.user_id.device_token

                await sendNotification(notifiObj, true, device_token, msg)
                await NotificationMaster.deleteMany({ event_id: member.event_id, notiType: { $in: ["Invited In Event", "Accepted In Event"] } });
            }
        }

        res.send(formatter.formatResponse({}, 1, messages.eventDeleted, true));
    } catch (error) {
        res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Bulk Delete Event
eventController.bulkDeleteEvents = async (req, res) => {
    const { event_ids, reason, description } = req.body;

    if (!Array.isArray(event_ids) || event_ids.length === 0) {
        return res.send(formatter.formatResponse({}, 0, "event_ids must be a non-empty array", false));
    }

    try {
        const objectIds = event_ids.map(id => mongoose.Types.ObjectId(id));

        // Validate all event IDs
        const foundEvents = await EventMaster.find({ _id: { $in: objectIds } });
        if (foundEvents.length !== event_ids.length) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidEventID, false));
        }

        const eventLogArr = [];

        for (const element of event_ids) {
            eventLogArr.push({
                event_id: element,
                admin_id: req.user._id,
                status: 'Cancelled Event'
            })
        }
        // Soft delete Events and Guests
        const deletedAt = Date.now();
        await Promise.all([
            EventMaster.updateMany({ _id: { $in: objectIds } }, { deleted_at: deletedAt, reason, description }),
            GuestMaster.updateMany({ event_id: { $in: objectIds } }, { deleted_at: deletedAt }),
            EventLogMaster.insertMany(eventLogArr)

        ]);

        for (const element of objectIds) {

            const getEventData = await EventMaster.findById(element).select('end_time');

            const isPast = moment(getEventData.end_time).isBefore(moment());

            if (!isPast) {
                const memberList = await GuestMaster.find({ event_id: element, user_id: { $ne: null } })
                    .populate('user_id', '_id device_token')
                    .populate('event_id', 'event_name');

                for (const member of memberList) {
                    const msg = `${member.event_id.event_name} event cancelled`;
                    const notifiObj = {
                        sender_id: req.user._id,
                        receiver_id: member.user_id._id,
                        event_id: member.event_id._id,
                        msg: description || `${member.event_id.event_name} event cancelled`,
                        notiType: 'Event Cancel',
                    };

                    const device_token = member.user_id.device_token;

                    await sendNotification(notifiObj, true, device_token, msg);
                }
            }
        }

        // Delete associated notifications
        await NotificationMaster.deleteMany({
            event_id: { $in: objectIds },
            notiType: { $in: ["Invited In Event", "Accepted In Event"] }
        });

        return res.send(formatter.formatResponse({}, 1, messages.eventDeleted, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Api to get Venue List
eventController.getVenueList = async (req, res) => {
    try {
        let members = await UserMaster.aggregate([
            {
                $match: {
                    user_type: 'venue',
                    is_admin_approved: "approved",
                    deleted_at: null,
                    freeze: false
                }
            },
            {
                $lookup: {
                    from: 'custom_template_master',
                    let: { venueId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$venue_id', '$$venueId'] },
                                        { $eq: ['$type', 'Special Instruction'] }
                                    ]
                                }
                            }
                        },
                        {
                            $project: {
                                type: 1,
                                title: 1,
                                description: 1,
                                created_at: 1,
                                updated_at: 1
                            }
                        }
                    ],
                    as: 'custom_templates'
                }
            },
            {
                $project: {
                    company_name: 1,
                    user_name: 1,
                    email: 1,
                    approve_member: 1,
                    what_we_offer: 1,
                    level: 1,
                    is_general_alert: 1,
                    custom_templates: 1
                }
            },
            {
                $sort: { _id: 1 }
            }
        ]);

        return res.send(formatter.formatResponse({ members }, 1, messages.memberListFetched, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// create event
eventController.createEvent = async function (req, res) {
    let { email, event_name, category, auto_select_member, reoccurrence, interval, date_of_month, day_of_week, week, on_days, until, approve_member, event_open_for_Registration,
        event_date, start_time, end_time, event_location, lat, long, offering, number_of_guest, special_instructions, special_event, status, category_img, dress_code } = req.body;
    try {

        let venue = await UserMaster.findOne({ email: email.toLowerCase(), user_type: 'venue', is_admin_approved: "approved", deleted_at: null });

        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, messages.venue_not_register, false));
        }

        let dateInUTC;
        if (week && day_of_week) {
            let weekNumber = week;  //1,2,3,4
            let dayOfWeek = day_of_week;  //0,1,2,3,4,5,6

            let startOfMonth = moment().startOf('month');

            let startOfSecondWeek = startOfMonth.clone().add(weekNumber - 1, 'weeks');

            let targetDate = startOfSecondWeek.isoWeekday(dayOfWeek);

            dateInUTC = targetDate.utc().startOf('day').toISOString();

            // console.log(`Date for the second week and second day of the current month in UTC: ${dateInUTC}`);
        }

        let reoccurenceMonthlyDate;
        if (date_of_month && date_of_month != "") {
            reoccurenceMonthlyDate = eventCtrl.convertMonthlyDate(event_date, interval ? Number(interval) : Number(1), date_of_month ? Number(date_of_month) : Number(1))
        } else {
            reoccurenceMonthlyDate = dateInUTC
        }

        let eventDateMoment = moment.utc(event_date);

        let registrationDay = await ConfigMaster.findOne()

        let days = event_open_for_Registration ? event_open_for_Registration : registrationDay.event_open_registration_date

        let start_registration_date = eventDateMoment.subtract(days, 'days').format('YYYY-MM-DDTHH:mm:ss.SSS[Z]');

        if (event_open_for_Registration == 0) {
            start_registration_date = moment.utc(event_date).startOf('day').toISOString();
        }


        let eventCreate = await EventMaster.create({
            venue_id: venue._id,
            event_name,
            category,
            event_date,
            start_time,
            end_time,
            event_location,
            is_last: true,
            location: {
                type: "Point",
                coordinates: [long, lat],
            },
            offering,
            number_of_guest,
            special_instructions,
            approve_member,
            start_registration_date,
            event_open_for_Registration,
            auto_select_member,
            special_event,
            status,
            reoccurrence,
            interval,
            on_days,
            until,
            date_of_month: date_of_month ? reoccurenceMonthlyDate : dateInUTC,
            day_of_week,
            week,
            on_days,
            category_img,
            dress_code
        });

        let imageIds = [];
        if (req.files.length > 0) {
            for (url of req.files) {
                if (url.fieldname == "event_image") {
                    const createdImage = await EventImageMaster.create({
                        event_id: eventCreate._id,
                        image: url.filename
                    });
                    imageIds.push(createdImage._id);
                }
            }
        }
        eventImages = await EventImageMaster.aggregate([
            {
                $match: { event_id: eventCreate._id }
            },
            {
                $project: {
                    image: {
                        $concat: [global.APP_URL, '/public/eventImage/', '$image']
                    }
                }
            }
        ]);
        eventCreate._doc.eventImages = eventImages
        eventCreate._doc.category_img = `${global.APP_URL}/public/category/${eventCreate.category_img}`;

        if (reoccurrence == "Daily" || reoccurrence == "Weekly") {
            await reoccurrenceEvent(eventCreate, imageIds, eventCreate)
        }


        // new event create thay tyare mail send karvano chhe? venue ne?
        let mailContent = await EventAssignedMail(venue.user_name);
        sendMail(venue.email, "Event Assigned By Admin", mailContent);


        // if (status == "publish") {
        //     let memberList = await UserMaster.find({ user_type: "member", deleted_at: null, freeze: false, is_admin_approved: 'approved' })

        //     let msg = `${event_name} event organize`;

        //     for (member of memberList) {
        //         let notifiObj = {
        //             sender_id: req.user._id,
        //             receiver_id: member._id,
        //             event_id: eventCreate._id,
        //             msg: msg,
        //             notiType: 'New Event',
        //         }
        //         let pushNotification = true
        //         let device_token = member?.device_token

        //         await sendNotification(notifiObj, pushNotification, device_token, msg)
        //     }
        // }
        return res.send(formatter.formatResponse(eventCreate, 1, "event_create_success", true));
    } catch (errorCode) {
        if (req.files && req.files.length > 0) {
            for (let i of req.files) {
                const filePath = path.join(__dirname, '../public/eventImage/', i.filename);
                fs.unlink(filePath, (err) => {
                    if (err) {
                        console.error('Error while deleting file:', err);
                    }
                });
            }
        }

        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

eventController.editEvent = async function (req, res) {
    let { event_id, event_name, deleted_images, approve_member, category, interval, on_days, until, date_of_month, day_of_week, week, event_open_for_Registration,
        event_date, auto_select_member, start_time, end_time, event_location, lat, long, reoccurrence, offering, number_of_guest, special_instructions, special_event,
        status, dress_code, category_img } = req.body;
    try {
        event_open_for_Registration = event_open_for_Registration ? event_open_for_Registration : null;
        let existEvent = await EventMaster.findOne({ _id: event_id })
        if (!existEvent) {
            return res.send(formatter.formatResponse({}, 0, messages.eventNotFound, false));
        }

        if (moment().utc().isAfter(existEvent.event_date)) {
            return res.send(formatter.formatResponse({}, 0, messages.past_event_not_edit, false));
        }

        if (offering && offering.length > 0) {
            await EventMaster.findOneAndUpdate({ _id: event_id }, { offering: [] })
        }


        let dateInUTC;
        if (week && day_of_week) {
            let weekNumber = week;  //1,2,3,4
            let dayOfWeek = day_of_week;  //0,1,2,3,4,5,6

            let startOfMonth = moment().startOf('month');

            let startOfSecondWeek = startOfMonth.clone().add(weekNumber - 1, 'weeks');

            let targetDate = startOfSecondWeek.isoWeekday(dayOfWeek);

            dateInUTC = targetDate.utc().startOf('day').toISOString();

            // console.log(`Date for the second week and second day of the current month in UTC: ${dateInUTC}`);
        }


        let reoccurenceMonthlyDate;
        if (date_of_month && date_of_month != "") {
            reoccurenceMonthlyDate = eventCtrl.convertMonthlyDate(event_date ? event_date : existEvent.event_date, interval ? Number(interval) : Number(existEvent.interval), date_of_month ? Number(date_of_month) : Number(1))
        } else {
            reoccurenceMonthlyDate = dateInUTC
        }

        let eventDateMoment = moment.utc(event_date);

        let registrationDay = await ConfigMaster.findOne()

        let days = event_open_for_Registration ? event_open_for_Registration : registrationDay.event_open_registration_date

        let start_registration_date = eventDateMoment.subtract(days, 'days').format('YYYY-MM-DDTHH:mm:ss.SSS[Z]');

        if (event_open_for_Registration == 0) {
            start_registration_date = moment.utc(event_date).startOf('day').toISOString();
        }

        let eventDtl = await EventMaster.findOne({ _id: event_id });
        if (eventDtl && number_of_guest && eventDtl.number_of_guest < number_of_guest) {
            if (eventDtl.event_status == "Closed" || eventDtl.is_full == true) {
                eventDtl.event_status = ""
                eventDtl.is_full = false
                await eventDtl.save()
            }
        }

        let editEvent = await EventMaster.findOneAndUpdate({ _id: event_id }, {
            event_name,
            category,
            event_date,
            start_time,
            end_time,
            event_location,
            location: {
                type: "Point",
                coordinates: [long, lat],
            },
            offering,
            number_of_guest,
            special_instructions,
            special_event,
            status,
            auto_select_member,
            approve_member,
            event_open_for_Registration,
            start_registration_date,
            reoccurrence,
            interval,
            on_days,
            until,
            date_of_month: date_of_month ? reoccurenceMonthlyDate : dateInUTC,
            day_of_week,
            week,
            category_img,
            dress_code
        }, { new: true })

        if (deleted_images && deleted_images.length > 0) {
            let images = await EventImageMaster.find({ _id: { $in: deleted_images } });

            for (let image of images) {
                await EventImageMaster.deleteOne({ _id: image._id })

                let filePath = publicPath + "eventImage/" + image.image
                fs.unlink(filePath, (err) => {
                    if (err) {
                        console.error(`Error deleting file ${filePath}:`, err.message);
                    }
                });

            }
        }



        if (req.files.length > 0) {

            for (url of req.files) {
                if (url.fieldname == "event_image")
                    await EventImageMaster.create({
                        event_id: editEvent._id,
                        image: url.filename
                    })
            }
        }

        eventImages = await EventImageMaster.aggregate([
            {
                $match: { event_id: editEvent._id }
            },
            {
                $project: {
                    image: {
                        $concat: [global.APP_URL, '/public/eventImage/', '$image']
                    }
                }
            }
        ]);
        editEvent._doc.eventImages = eventImages

        if (editEvent?._doc?.category_img) {
            editEvent._doc.category_img = `${global.APP_URL}/public/category/${editEvent.category_img}`;
        }

        if (existEvent.status != "publish" && status == "publish") {
            let memberList = await UserMaster.find({ user_type: "member", deleted_at: null, freeze: false, is_admin_approved: 'approved' })


            let msg = `${event_name} event has been edited`;

            for (member of memberList) {
                let notifiObj = {
                    sender_id: req.user._id,
                    receiver_id: member._id,
                    event_id: eventCreate._id,
                    msg: msg,
                    notiType: 'Edit Event',
                }
                let pushNotification = true
                let device_token = member?.device_token

                await sendNotification(notifiObj, pushNotification, device_token, msg)
            }
        }

        return res.send(formatter.formatResponse(editEvent, 1, "event_update_success", true));
    } catch (errorCode) {
        console.log(" errorCode===========:", errorCode)
        if (req.files && req.files.length > 0) {
            for (let i of req.files) {
                const filePath = path.join(__dirname, '../public/eventImage/', i.filename);
                fs.unlink(filePath, (err) => {
                    if (err) {
                        console.error('Error while deleting file:', err);
                    } else {
                        console.log('File removed successfully');
                    }
                });
            }
        }
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

// Get Member List
eventController.getMemberList = async (req, res) => {
    const { isFav = false } = req.body;
    try {

        let favourite = { user_type: 'member', is_admin_approved: "approved", deleted_at: null, freeze: false };

        if (isFav == true) {
            favourite = { user_type: 'member', is_admin_approved: "approved", deleted_at: null, freeze: false, is_favourite: true };
        }

        let members = await UserMaster.aggregate([
            { $match: favourite },
            { $project: { is_online: 1, user_name: 1, last_name: 1, email: 1, country: 1, is_general_alert: 1, profile: { $concat: [`${global.APP_URL}/public/profile/`, '$profile'] } } },
            { $sort: { user_name: 1 } },
        ]);

        res.send(formatter.formatResponse({ members }, 1, messages.memberListFetched, true));
    } catch (error) {
        res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Invite Member
// eventController.inviteMember = async (req, res) => {
//     const { user_ids, event_id } = req.body;
//     try {

//         let event = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
//         if (!event) {
//             return res.send(formatter.formatResponse({}, 0, messages.invalidEventId, false));
//         }

//         if (moment().utc().isAfter(event.event_date)) {
//             return res.send(formatter.formatResponse({}, 0, messages.event_completed, false));
//         }

//         if (event.status != "publish") {
//             return res.send(formatter.formatResponse({}, 0, messages.event_not_publish, false));
//         }

//         let currentAcceptedGuests = await GuestMaster.aggregate([
//             { $match: { event_id: ObjectId(event_id), status: 'accepted' } },
//             { $project: { guestSize: { $add: [1, { $size: '$guest' }] } } },
//             { $group: { _id: null, total: { $sum: '$guestSize' } } }
//         ]);
//         if (currentAcceptedGuests.lenght > 0) {
//             if (currentAcceptedGuests[0].total >= event.number_of_guest) {
//                 return res.send(formatter.formatResponse({}, 0, messages.maximum_guest_reached, false))
//             }
//             let availableSpace = event.number_of_guest - currentAcceptedGuests[0].total

//             if (event.approve_member === "open" && currentAcceptedGuests[0].total && + user_ids.length > event.number_of_guest) {
//                 return res.send(formatter.formatResponse({}, 0, availableSpace + " spot available only", false))
//             }
//         } else {
//             if (event.approve_member === "open" && user_ids.length > event.number_of_guest) {
//                 return res.send(formatter.formatResponse({}, 0, messages.spotUnavailable, false));
//             }
//         }

//         for (let i = 0; i < user_ids.length; i++) {
//             let user = await UserMaster.findOne({ _id: user_ids[i], user_type: "member", deleted_at: null, freeze: false })
//             if (user) {
//                 let qr_code = `${user._id}_${event_id}_${event.venue_id}`
//                 let encript_qr_code = await encryptDecrypt('encrypt', qr_code.toString());

//                 let guest = await GuestMaster.findOne({ user_id: user._id, event_id: event_id })
//                 if (!guest) {
//                     await GuestMaster.create({
//                         user_id: user._id,
//                         event_id: event_id,
//                         venue_id: event.venue_id,
//                         guest: [],
//                         qr_code: encript_qr_code,
//                         status: event.approve_member == "open" ? "accepted" : "pending",
//                         approved_by: "LDV"
//                     })

//                     let notiMsg = `${event.approve_member == "open" ? "You have been accepted for " : "You have been invited to "} ${event?.event_name} event`
//                     let notiType = event.approve_member == "open" ? "Accepted In Event" : "Invited In Event";

//                     let message = `You have been invited to ${event?.event_name}`
//                     let notifiObj = {
//                         receiver_id: user._id,
//                         event_id: event_id,
//                         msg: notiMsg,
//                         qr_code: encript_qr_code,
//                         notiType: notiType,
//                     }
//                     let pushNotification = true
//                     let device_token = user?.device_token

//                     await sendNotification(notifiObj, pushNotification, device_token, message)
//                 }

//             }
//         }
//         return res.send(formatter.formatResponse({}, 1, messages.invitationSent, true));
//     } catch (error) {
//         return res.send(formatter.formatResponse({}, 0, error.message, false));
//     }
// };
eventController.inviteMember = async (req, res) => {
    const { user_ids, event_id } = req.body;
    try {

        let event = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
        if (!event) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidEventId, false));
        }

        if (moment().utc().isAfter(event.event_date)) {
            return res.send(formatter.formatResponse({}, 0, messages.event_completed, false));
        }

        if (event.status != "publish") {
            return res.send(formatter.formatResponse({}, 0, messages.event_not_publish, false));
        }
        if (event.is_full == "true") {
            return res.send(formatter.formatResponse({}, 0, messages.event_full, false));
        }

        // let currentAcceptedGuests = await GuestMaster.aggregate([
        //     { $match: { event_id: ObjectId(event_id), status: 'accepted' } },
        //     { $project: { guestSize: { $add: [1, { $size: '$guest' }] } } },
        //     { $group: { _id: null, total: { $sum: '$guestSize' } } }
        // ]);
        // if (currentAcceptedGuests.lenght > 0) {
        //     if (currentAcceptedGuests[0].total >= event.number_of_guest) {
        //         return res.send(formatter.formatResponse({}, 0, messages.maximum_guest_reached, false))
        //     }
        //     let availableSpace = event.number_of_guest - currentAcceptedGuests[0].total

        //     if (event.approve_member === "open" && currentAcceptedGuests[0].total && + user_ids.length > event.number_of_guest) {
        //         return res.send(formatter.formatResponse({}, 0, availableSpace + " spot available only", false))
        //     }
        // } else {
        //     if (event.approve_member === "open" && user_ids.length > event.number_of_guest) {
        //         return res.send(formatter.formatResponse({}, 0, messages.spotUnavailable, false));
        //     }
        // }

        const parsedStartTime = new Date(event.start_time);
        const parsedEndTime = new Date(event.end_time);

        let overlappingEvents = await EventMaster.find(
            {
                deleted_at: null,
                freeze_at: null,
                _id: { $ne: ObjectId(event_id) }, // Exclude the current event
                $or: [
                    { start_time: { $gte: parsedStartTime, $lte: parsedEndTime } },
                    { end_time: { $gte: parsedStartTime, $lte: parsedEndTime } }
                ],
            },
            { _id: 1, event_name: 1, start_time: 1, end_time: 1 }
        );

        if (event.approve_member == "venue & LDV" || event.approve_member == "open") {
            console.log("=============================venue & LDV=======================")

            // let findGuest = await GuestMaster.find({ user_id: { $in: user_ids } });

            for (const userId of user_ids) {

                let overlappingEventIds = overlappingEvents.map(e => e._id);
                const guestDtl = await GuestMaster.findOne({ user_id: ObjectId(userId), status: "accepted", event_id: { $in: overlappingEventIds } }).populate('user_id', 'device_token');
                if (guestDtl) {

                    let remaining = await GuestMaster.find({ user_id: userId, event_id: { $in: overlappingEventIds, $ne: guestDtl.event_id }, status: 'pending' }).populate('user_id', 'device_token email user_name');

                    let abc = await GuestMaster.updateMany(
                        {
                            user_id: userId,
                            event_id: {
                                $in: overlappingEventIds,
                                $ne: guestDtl.event_id
                            },
                            status: 'pending'
                        },
                        { status: 'rejected', updated_at: new Date() }
                    );


                    let msg = `${event.event_name} event is full`;


                    for (let guest of remaining) {
                        let notifiObj = {
                            receiver_id: guest.user_id._id,
                            event_id: event_id,
                            msg: msg,
                            notiType: 'Event Full',
                        }
                        let pushNotification = true
                        let device_token = guest.user_id.device_token
                        await sendNotification(notifiObj, pushNotification, device_token, msg)

                        let mailContent = await EventFullMail(guest.user_id.user_name, event);
                        sendMail(guest.user_id.email, "Event Full – Unfortunately, Your Invitation Was Unsuccessful", mailContent);

                    }
                } else {
                    console.log("===open else part on==========")

                    let remaining = await GuestMaster.find({ user_id: userId, event_id: { $in: overlappingEventIds }, status: 'pending' }).populate('user_id', 'device_token user_name email');
                    await GuestMaster.updateMany(
                        {
                            user_id: userId,
                            event_id: { $in: overlappingEventIds },
                            status: 'pending'
                        },
                        { status: 'rejected', updated_at: new Date() }
                    );

                    let msg = `${event.event_name} event is full`;

                    for (let guest of remaining) {
                        let notifiObj = {
                            receiver_id: guest.user_id._id,
                            event_id: event_id,
                            msg: msg,
                            notiType: 'Event Full',
                        }
                        let pushNotification = true
                        let device_token = guest.user_id.device_token
                        await sendNotification(notifiObj, pushNotification, device_token, msg);

                        let mailContent = await EventFullMail(guest.user_id.user_name, event);
                        sendMail(guest.user_id.email, "Event Full – Unfortunately, Your Invitation Was Unsuccessful", mailContent);
                    }

                    let currentAcceptedGuests = await GuestMaster.aggregate([
                        { $match: { event_id: ObjectId(event_id), status: 'accepted', deleted_at: null } },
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

                    let currentAcceptedCount = currentAcceptedGuests.length > 0 ? currentAcceptedGuests[0].total : 0;

                    let availableSpot = event.number_of_guest - currentAcceptedCount;

                    let guestCount = 1;

                    if (availableSpot >= guestCount) {

                        let qr_code = `${userId}_${event_id}_${event.venue_id}`;
                        let encrypted_qr_code = await encryptDecrypt('encrypt', qr_code.toString());

                        let existGuest = await GuestMaster.findOne({ user_id: userId, event_id: event_id, status: { $ne: "rejected" } });
                        if (!existGuest) {
                            await GuestMaster.create({
                                user_id: userId,
                                event_id: event_id,
                                venue_id: event.venue_id,
                                guest: [],
                                qr_code: encrypted_qr_code,
                                status: "accepted",
                                approved_by: "LDV",
                                is_seen: false
                            })

                            // let message = `${messages.you_have_been_accepted}${event.event_name} event`
                            let message = `You have been invited to ${event.event_name} event`

                            let findUser = await UserMaster.findOne({ _id: userId }).select('device_token')
                            let notificationObj = {
                                receiver_id: userId,
                                event_id: event_id,
                                qr_code: encrypted_qr_code,
                                is_status: "accept",
                                msg: message,
                                notiType: messages.accepted_in_event,
                            };

                            let pushNotification = true;
                            let device_token = findUser.device_token;
                            await sendNotification(notificationObj, pushNotification, device_token, message);
                        }

                    }

                    let event_num_of_guest = await EventMaster.findOne({ _id: event_id });
                    let acceptedGuest = await GuestMaster.find({ event_id: event_id, status: 'accepted' });
                    if (event_num_of_guest.number_of_guest == acceptedGuest.length) {
                        let pendingGuest = await GuestMaster.find({ event_id: event_id, status: 'pending' }).populate('user_id');
                        for (let guest of pendingGuest) {
                            let msg = `${event.event_name} event is full`;
                            let notifiObj = {
                                receiver_id: guest.user_id._id,
                                event_id: event_id,
                                msg: msg,
                                notiType: 'Event Full',
                            }
                            let pushNotification = true
                            let device_token = guest.user_id.device_token
                            await sendNotification(notifiObj, pushNotification, device_token, msg);

                            let unReadCount = await NotificationMaster.countDocuments({ receiver_id: guest.user_id._id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });
                            let generalCount = await NotificationMaster.countDocuments({ receiver_id: guest.user_id._id, is_read: 'false', notiType: { $in: ["We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });
                            let personalCount = await NotificationMaster.countDocuments({ receiver_id: guest.user_id._id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event", "We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });

                            global.io.to(guest.user_id._id.toString()).emit('setNotifiCount', { resData: { unReadCount, generalCount, personalCount } });

                            let mailContent = await EventFullMail(guest.user_id.user_name, event);
                            sendMail(guest.user_id.email, "Event Full – Unfortunately, Your Invitation Was Unsuccessful", mailContent);
                        }
                        let update = await GuestMaster.updateMany({ event_id: event_id, status: 'pending' }, { status: "rejected" })
                    }
                    // let acceptedGuest = await GuestMaster.find({ event_id: event_id, status: 'accepted' });
                    // if (availableSpot == acceptedGuest.length) {
                    //     let pendingGuest = await GuestMaster.find({ event_id: event_id, status: 'pending' }).populate('user_id');
                    //     for (let guest of pendingGuest) {
                    //         let msg = `${event.event_name} event is full`;
                    //         let notifiObj = {
                    //             receiver_id: guest.user_id._id,
                    //             event_id: event_id,
                    //             msg: msg,
                    //             notiType: 'Event Full',
                    //         }
                    //         let pushNotification = true
                    //         let device_token = guest.user_id.device_token
                    //         await sendNotification(notifiObj, pushNotification, device_token, msg)

                    //         let unReadCount = await NotificationMaster.find({ receiver_id: guest.user_id._id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });
                    //         global.io.to(guest.user_id._id.toString()).emit('setNotifiCount', { resData: unReadCount.length });
                    //     }
                    //     await GuestMaster.updateMany({ event_id: event_id, status: 'pending' }, { status: "rejected" })
                    // }
                    // else {
                    //     // let msg = `${event.event_name} event is full`;

                    //     // let findUser = await UserMaster.findOne({ _id: userId }).select('device_token')
                    //     // let notificationObj = {
                    //     //     receiver_id: userId,
                    //     //     event_id: event_id,
                    //     //     qr_code: "",
                    //     //     is_status: "pending",
                    //     //     msg: msg,
                    //     //     notiType: 'Event Full',
                    //     // };

                    //     // let pushNotification = true;
                    //     // let device_token = findUser.device_token;
                    //     // await sendNotification(notificationObj, pushNotification, device_token, msg);
                    // }

                }

            }


        } else {
            console.log("============event.approve_member is not open ====================")

            for (const userId of user_ids) {
                let overlappingEventIds = overlappingEvents.map(e => e._id);
                const guestDtl = await GuestMaster.findOne({ user_id: ObjectId(userId), status: "accepted", event_id: { $in: overlappingEventIds } }).populate('user_id', 'device_token');
                if (guestDtl) {

                    let remaining = await GuestMaster.find({ user_id: userId, event_id: { $in: overlappingEventIds, $ne: guestDtl.event_id }, status: 'pending' }).populate('user_id', 'device_token user_name email');

                    await GuestMaster.updateMany(
                        {
                            user_id: userId,
                            event_id: {
                                $in: overlappingEventIds,
                                $ne: guestDtl.event_id
                            },
                            status: 'pending'
                        },
                        { status: 'rejected', updated_at: new Date() }
                    );

                    let msg = `${event.event_name} event is full`;

                    for (let guest of remaining) {
                        let notifiObj = {
                            receiver_id: guest.user_id._id,
                            event_id: event_id,
                            msg: msg,
                            notiType: 'Event Full',
                        }
                        let pushNotification = true
                        let device_token = guest.user_id.device_token
                        await sendNotification(notifiObj, pushNotification, device_token, msg);

                        let mailContent = await EventFullMail(guest.user_id.user_name, event);
                        sendMail(guest.user_id.email, "Event Full – Unfortunately, Your Invitation Was Unsuccessful", mailContent);
                    }
                } else {

                    let currentAcceptedGuests = await GuestMaster.aggregate([
                        { $match: { event_id: ObjectId(event_id), status: 'accepted', deleted_at: null } },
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

                    let currentAcceptedCount = currentAcceptedGuests.length > 0 ? currentAcceptedGuests[0].total : 0;

                    let availableSpot = event.number_of_guest - currentAcceptedCount;

                    let guestCount = 1;
                    if (availableSpot >= guestCount) {

                        let qr_code = `${userId}_${event_id}_${event.venue_id}`;
                        let encrypted_qr_code = await encryptDecrypt('encrypt', qr_code.toString());


                        let existGuest = await GuestMaster.findOne({ user_id: userId, event_id: event_id, status: { $ne: "rejected" } });
                        if (!existGuest) {
                            await GuestMaster.create({
                                user_id: userId,
                                event_id: event_id,
                                venue_id: event.venue_id,
                                guest: [],
                                qr_code: encrypted_qr_code,
                                status: "accepted",
                                approved_by: "LDV",
                                is_seen: false
                            })

                            let message = `You have been invited to ${event?.event_name} event`

                            let findUser = await UserMaster.findOne({ _id: userId }).select('device_token')
                            let notificationObj = {
                                receiver_id: userId,
                                event_id: event_id,
                                qr_code: encrypted_qr_code,
                                is_status: "pending",
                                msg: message,
                                notiType: 'Invited In Event',
                            };

                            let pushNotification = true;
                            let device_token = findUser.device_token;
                            await sendNotification(notificationObj, pushNotification, device_token, message);
                        }
                    }

                    // let acceptedGuest = await GuestMaster.find({ event_id: event_id, status: 'accepted' });
                    // if (availableSpot == acceptedGuest.length) {
                    //     let pendingGuest = await GuestMaster.find({ event_id: event_id, status: 'pending' }).populate('user_id');
                    //     for (let guest of pendingGuest) {
                    //         let msg = `${event.event_name} event is full`;
                    //         let notifiObj = {
                    //             receiver_id: guest.user_id._id,
                    //             event_id: event_id,
                    //             msg: msg,
                    //             notiType: 'Event Full',
                    //         }
                    //         let pushNotification = true
                    //         let device_token = guest.user_id.device_token
                    //         await sendNotification(notifiObj, pushNotification, device_token, msg)
                    //     }
                    //     await GuestMaster.updateMany({ event_id: event_id, status: 'pending' }, { status: "rejected" })
                    // }
                    let event_num_of_guest = await EventMaster.findOne({ _id: event_id });
                    let acceptedGuest = await GuestMaster.find({ event_id: event_id, status: 'accepted' });
                    if (event_num_of_guest.number_of_guest == acceptedGuest.length) {
                        let pendingGuest = await GuestMaster.find({ event_id: event_id, status: 'pending' }).populate('user_id');
                        for (let guest of pendingGuest) {
                            let msg = `${event.event_name} event is full`;
                            let notifiObj = {
                                receiver_id: guest.user_id._id,
                                event_id: event_id,
                                msg: msg,
                                notiType: 'Event Full',
                            }
                            let pushNotification = true
                            let device_token = guest.user_id.device_token
                            await sendNotification(notifiObj, pushNotification, device_token, msg);

                            let unReadCount = await NotificationMaster.countDocuments({ receiver_id: guest.user_id._id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });
                            let generalCount = await NotificationMaster.countDocuments({ receiver_id: guest.user_id._id, is_read: 'false', notiType: { $in: ["We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });
                            let personalCount = await NotificationMaster.countDocuments({ receiver_id: guest.user_id._id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event", "We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });

                            global.io.to(guest.user_id._id.toString()).emit('setNotifiCount', { resData: { unReadCount, generalCount, personalCount } });

                            let mailContent = await EventFullMail(guest.user_id.user_name, event);
                            sendMail(guest.user_id.email, "Event Full – Unfortunately, Your Invitation Was Unsuccessful", mailContent);

                        }
                        let update = await GuestMaster.updateMany({ event_id: event_id, status: 'pending' }, { status: "rejected" })
                    }
                    // else {
                    //     let msg = `${event.event_name} event is full`;

                    //     let findUser = await UserMaster.findOne({ _id: userId }).select('device_token')
                    //     let notificationObj = {
                    //         receiver_id: userId,
                    //         event_id: event_id,
                    //         qr_code: "",
                    //         is_status: "pending",
                    //         msg: msg,
                    //         notiType: 'Event Full',
                    //     };

                    //     let pushNotification = true;
                    //     let device_token = findUser.device_token;
                    //     await sendNotification(notificationObj, pushNotification, device_token, msg);
                    // }

                }
            }
        }
        return res.send(formatter.formatResponse({}, 1, messages.invitationSent, true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Invite VIP Member
eventController.inviteVIPMember = async (req, res) => {
    const { email, guest_name, event_id } = req.body;
    try {

        let event = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
        if (!event) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidEventId, false));
        }
        if (moment().utc().isAfter(event.event_date)) {
            return res.send(formatter.formatResponse({}, 0, messages.event_completed, false));
        }
        if (event.status != "publish") {
            return res.send(formatter.formatResponse({}, 0, messages.event_not_publish, false));
        }

        let memberExists = await UserMaster.findOne({ email: email.toLowerCase(), deleted_at: null, freeze_at: null, freeze: false, is_admin_approved: 'approved' });

        let currentAcceptedGuests = await GuestMaster.aggregate([
            { $match: { event_id: mongoose.Types.ObjectId(event_id), status: 'accepted' } },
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

        if (currentAcceptedGuests && currentAcceptedGuests.length > 0) {

            if (currentAcceptedGuests[0].total >= event.number_of_guest) {
                return res.send(formatter.formatResponse({}, 0, messages.maximum_guest_reached, false))
            }
            let availableSpace = event.number_of_guest - currentAcceptedGuests[0].total

            if (/*event.approve_member === "open" &&*/ currentAcceptedGuests[0].total && + 1 > event.number_of_guest) {
                return res.send(formatter.formatResponse({}, 0, availableSpace + " spot available only", false))
            }
        }

        if (memberExists) {
            // console.log("memberExists===ffafa==" + memberExists);
            if (memberExists.deleted_at != null) {
                return res.send(formatter.formatResponse({}, 0, messages.member_is_deleted, false));
            }
            if (memberExists.freeze == true) {
                return res.send(formatter.formatResponse({}, 0, messages.member_is_freezed, false));
            }
            let qr_code = `${memberExists._id}_${event_id}_${event.venue_id}`
            let encript_qr_code = await encryptDecrypt('encrypt', qr_code.toString());

            let guest = await GuestMaster.findOne({ user_id: memberExists._id, event_id: event_id, status: { $ne: "rejected" } })

            if (!guest) {
                await GuestMaster.create({
                    user_id: memberExists._id,
                    event_id: event_id,
                    venue_id: event.venue_id,
                    guest: [],
                    qr_code: encript_qr_code,
                    // status: event.approve_member == "open" ? "accepted" : "pending",
                    status: "accepted",
                    approved_by: "LDV",
                    is_seen: false
                })


                // let message = `${event.approve_member == "open" ? "You have been accepted for " : "You have been invited to"} ${event?.event_name} `
                // let notiType = event.approve_member == "open" ? "Accepted In Event" : "Invited In Event";
                let message = `You have been invited to ${event?.event_name} `
                let notiType = "Invited In Event";

                let notifiObj = {
                    receiver_id: memberExists._id,
                    event_id: event_id,
                    msg: message,
                    qr_code: encript_qr_code,
                    notiType: notiType,
                }
                let pushNotification = true
                let device_token = memberExists?.device_token

                await sendNotification(notifiObj, pushNotification, device_token, message)

                let mailContent = await sendEventInvitationMail(guest_name, event.event_name, email);
                sendMail(email.toLowerCase(), "VIP Member Invited", mailContent);

                let event_num_of_guest = await EventMaster.findOne({ _id: event_id });
                let acceptedGuest = await GuestMaster.find({ event_id: event_id, status: 'accepted' });
                if (event_num_of_guest.number_of_guest == acceptedGuest.length) {
                    let pendingGuest = await GuestMaster.find({ event_id: event_id, status: 'pending' }).populate('user_id');
                    for (let guest of pendingGuest) {
                        let msg = `${event.event_name} event is full`;
                        let notifiObj = {
                            receiver_id: guest.user_id._id,
                            event_id: event_id,
                            msg: msg,
                            notiType: 'Event Full',
                        }
                        let pushNotification = true
                        let device_token = guest.user_id.device_token
                        await sendNotification(notifiObj, pushNotification, device_token, msg);

                        let unReadCount = await NotificationMaster.countDocuments({ receiver_id: guest.user_id._id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });
                        let generalCount = await NotificationMaster.countDocuments({ receiver_id: guest.user_id._id, is_read: 'false', notiType: { $in: ["We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });
                        let personalCount = await NotificationMaster.countDocuments({ receiver_id: guest.user_id._id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event", "We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });


                        let mailContent = await EventFullMail(guest_name, event.event_name, email);
                        sendMail(email.toLowerCase(), "Event Full – Unfortunately, Your Invitation Was Unsuccessful", mailContent);

                        global.io.to(guest.user_id._id.toString()).emit('setNotifiCount', { resData: { unReadCount, generalCount, personalCount } });
                    }
                    await GuestMaster.updateMany({ event_id: event_id, status: 'pending' }, { status: "rejected" })
                }

                return res.send(formatter.formatResponse({}, 1, messages.vipInviteSent, true));
            } else {
                return res.send(formatter.formatResponse({}, 1, messages.alreadyInvited, true));
            }
        } else {
            let vipMember = await InviteVIPMemberMaster.findOne({ email: email.toLowerCase(), venue_id: mongoose.Types.ObjectId(event.venue_id), event_id: mongoose.Types.ObjectId(event_id) })
            if (vipMember) {
                return res.send(formatter.formatResponse({}, 0, messages.alreadyInvited, true));
            } else {

                await GuestMaster.create({
                    user_id: null,
                    VIP_guest_email: email,
                    VIP_guest_name: guest_name,
                    event_id: event_id,
                    venue_id: event.venue_id,
                    guest: [],
                    qr_code: null,
                    status: "accepted",
                    approved_by: "",
                    is_seen: false
                })

                await InviteVIPMemberMaster.create({
                    venue_id: event.venue_id,
                    event_id: event_id,
                    email: email.toLowerCase(),
                    guest_name
                });
                let mailContent = await sendEventInvitationMail(guest_name, event.event_name, email);
                sendMail(email.toLowerCase(), "VIP Member Invited", mailContent);

                return res.send(formatter.formatResponse({}, 1, messages.vipInviteSent, true));
            }
        }
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

eventController.createEventOffer = async (req, res) => {
    const { offer_name } = req.body;
    try {

        let offerExist = await OfferEventMaster.findOne({ offer_name: offer_name })
        if (offerExist) {
            return res.send(formatter.formatResponse({}, 0, messages.offerAlreadyExists, false));
        }

        let createOffer = await OfferEventMaster.create({ offer_name: offer_name })

        return res.send(formatter.formatResponse(createOffer, 1, messages.eventOfferCreate, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};
eventController.updateEventOffer = async (req, res) => {
    const { offer_id, offer_name } = req.body;
    try {

        let offerExist = await OfferEventMaster.findOne({ offer_name: offer_name, _id: { $ne: offer_id } })
        if (offerExist) {
            return res.send(formatter.formatResponse({}, 0, messages.offerAlreadyExists, false));
        }

        let updateOffer = await OfferEventMaster.findOneAndUpdate({ _id: offer_id }, { offer_name: offer_name }, { new: true })

        res.send(formatter.formatResponse(updateOffer, 1, messages.eventOfferUpdate, true));
    } catch (error) {
        res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

eventController.deleteEventOffer = async (req, res) => {
    const { offer_id } = req.body;
    try {
        let deleteOffer = await OfferEventMaster.findOneAndDelete({ _id: offer_id })

        res.send(formatter.formatResponse(deleteOffer, 1, messages.eventOfferDelete, true));
    } catch (error) {
        res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

eventController.eventOfferList = async function (req, res) {
    try {
        let eventOffer = await OfferEventMaster.find({}, { offer_name: 1 }).sort({ created_at: -1 })
        return res.send(formatter.formatResponse({ eventOffer }, 1, "list_success", true));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

eventController.updateConfig = async (req, res) => {
    const { auto_select_member, event_open_registration_date } = req.body;

    try {
        // await ConfigMaster.findOneAndUpdate({}, { event_open_registration_date, auto_select_member })
        let configData = await ConfigMaster.findOne({});

        if (configData) {
            if (event_open_registration_date) configData.event_open_registration_date = event_open_registration_date;
            if (auto_select_member) configData.auto_select_member = auto_select_member;
            await configData.save()

            if (event_open_registration_date && event_open_registration_date != "") {
                let eventRegistrationNull = await EventMaster.find({ is_full: false, event_status: "", event_open_for_Registration: null });
                if (eventRegistrationNull && eventRegistrationNull.length > 0) {
                    for (let event of eventRegistrationNull) {
                        let eventDateMoment = moment.utc(event.event_date);
                        let newDate = eventDateMoment.subtract(Number(event_open_registration_date), 'days').format('YYYY-MM-DDTHH:mm:ss.SSS[Z]');

                        await EventMaster.findOneAndUpdate({ _id: event._id }, { start_registration_date: newDate });
                    }
                }
            }
        }

        return res.send(formatter.formatResponse({}, 1, messages.config_update, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

eventController.getConfig = async (req, res) => {
    try {
        let configData = await ConfigMaster.findOne({});
        return res.send(formatter.formatResponse(configData, 1, messages.data_success, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

eventController.closeEvent = async (req, res) => {
    const { event_id } = req.body;

    try {
        let guestList = await GuestMaster.find({
            event_id: event_id,
            is_mark: false,
            status: "pending"
        }).populate('user_id', 'device_token user_name email');

        let event = await EventMaster.findOneAndUpdate({ _id: event_id }, { is_full: true, event_status: "Closed" });

        await EventLogMaster.create({
            event_id: event_id,
            admin_id: req.user._id,
            status: 'Closed Event'
        });

        let msg = `${event.event_name} event is closed`;
        if (guestList && guestList.length > 0) {
            for (guest of guestList) {
                let notifiObj = {
                    receiver_id: guest.user_id._id,
                    event_id: event_id,
                    msg: msg,
                    notiType: 'Event Full',
                }
                let pushNotification = true
                let device_token = guest.user_id.device_token

                await sendNotification(notifiObj, pushNotification, device_token, msg);

                let mailContent = await EventFullMail(guest.user_id.user_name, event);
                sendMail(guest.user_id.email, "Event Full – Unfortunately, Your Invitation Was Unsuccessful", mailContent);


            }
        }

        let isMarkOnMember = await GuestMaster.find({ event_id: event_id, is_mark: true, status: "pending" }).populate('user_id', 'device_token');
        if (isMarkOnMember && isMarkOnMember.length > 0) {

            let message = `You have been invited to ${event?.event_name} event`;
            let notiType = "Invited In Event";

            for (let guestData of isMarkOnMember) {

                let qr_code = `${guestData.user_id._id}_${event_id}_${guestData.venue_id}`;
                let encrypted_qr_code = await encryptDecrypt('encrypt', qr_code.toString());

                let notifiObj = {
                    receiver_id: guestData.user_id._id,
                    event_id: event_id,
                    qr_code: encrypted_qr_code,
                    is_status: "pending",
                    msg: message,
                    notiType: notiType,
                }
                let pushNotification = true
                let device_token = guestData.user_id.device_token

                await sendNotification(notifiObj, pushNotification, device_token, message)

            }
            await GuestMaster.updateMany({ event_id: event_id, is_mark: true, status: "pending" }, { status: "accepted" });
        }
        await GuestMaster.updateMany({ event_id: event_id, is_mark: false, status: "pending" }, { status: "rejected" })
        return res.send(formatter.formatResponse({}, 1, messages.event_closed, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

eventController.reOpenEvent = async (req, res) => {
    const { event_id } = req.body;

    try {
        let guestList = await GuestMaster.find({
            event_id: event_id,
            is_mark: false,
            status: "pending"
        }).populate('user_id', 'device_token');

        let event = await EventMaster.findOneAndUpdate({ _id: event_id }, { is_full: false, event_status: "" });

        await EventLogMaster.create({
            event_id: event_id,
            admin_id: req.user._id,
            status: 'Re-opened Event'
        });

        let msg = `${event.event_name} event is re-opened`;
        if (guestList && guestList.length > 0) {
            for (guest of guestList) {
                let notifiObj = {
                    receiver_id: guest.user_id._id,
                    event_id: event_id,
                    msg: msg,
                    notiType: 'Event ReOpen',
                }
                let pushNotification = true
                let device_token = guest.user_id.device_token

                await sendNotification(notifiObj, pushNotification, device_token, msg)

            }
        }

        let isMarkOnMember = await GuestMaster.find({ event_id: event_id, is_mark: true, status: "pending" }).populate('user_id', 'device_token');
        if (isMarkOnMember && isMarkOnMember.length > 0) {

            let message = `You have been invited to ${event?.event_name} event`;
            let notiType = "Invited In Event";

            for (let guestData of isMarkOnMember) {

                let qr_code = `${guestData.user_id._id}_${event_id}_${guestData.venue_id}`;
                let encrypted_qr_code = await encryptDecrypt('encrypt', qr_code.toString());

                let notifiObj = {
                    receiver_id: guestData.user_id._id,
                    event_id: event_id,
                    qr_code: encrypted_qr_code,
                    is_status: "pending",
                    msg: message,
                    notiType: notiType,
                }
                let pushNotification = true
                let device_token = guestData.user_id.device_token

                // await sendNotification(notifiObj, pushNotification, device_token, message)

            }
            // await GuestMaster.updateMany({ event_id: event_id, is_mark: true, status: "pending" }, { status: "accepted" });
        }
        // await GuestMaster.updateMany({ event_id: event_id, is_mark: false, status: "pending" }, { status: "rejected" })
        return res.send(formatter.formatResponse({}, 1, messages.event_reopen, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

eventController.stillHaveSpaceMsg = async (req, res) => {
    const { event_id, user_ids, is_send_all } = req.body;

    try {
        const event = await EventMaster.findOne({
            _id: event_id,
            deleted_at: null,
            freeze_at: null,
            status: "publish"
        });

        if (!event) {
            return res.send(formatter.formatResponse({}, 0, 'eventNotFound', false));
        }

        const senderId = req.user._id;

        if (is_send_all) {
            const eventDetails = await EventMaster.findById(event_id, { event_name: 1 });
            const messageText = `Event ${eventDetails?.event_name} is available for booking`;

            const userList = await UserMaster.find(
                {
                    deleted_at: null,
                    freeze: false,
                    freeze_at: null,
                    is_admin_approved: 'approved',
                    user_type: "member"
                },
                { _id: 1, device_token: 1, is_general_alert: 1 }
            );

            const eventGuestUserIds = await GuestMaster.distinct("user_id", {
                event_id: event_id,
                status: { $nin: ["accepted", "pending", "attended", "unattended"] }
            });

            const eventGuestUserSet = new Set(eventGuestUserIds.map(id => id.toString()));

            const eligibleUsers = userList.filter(user =>
                !eventGuestUserSet.has(user._id.toString()) &&
                user?.is_general_alert &&
                user?.device_token
            );

            const deviceTokens = eligibleUsers.map(u => u.device_token).filter(Boolean);

            // Save notifications in bulk
            const notifications = eligibleUsers.map(user => ({
                receiver_id: user._id,
                sender_id: senderId,
                event_id: event_id,
                msg: messageText,
                title: `We Still Have Spaces`,
                notiType: `We Still Have Spaces`,
                created_at: new Date(),
                updated_at: new Date()
            }));

            if (notifications.length) {
                await NotificationMaster.insertMany(notifications);
            }

            // Send FCM push notifications
            await sendFirebaseNotificationToMultiple(
                deviceTokens,
                'We Still Have Spaces',
                messageText,
                { event_id: String(event_id), notiType: 'We Still Have Spaces' }
            );

            return res.send(formatter.formatResponse({}, 1, messages.message_sent, true));
        }

        else if (user_ids && user_ids.length > 0) {
            for (const userId of user_ids) {
                const user = await UserMaster.findOne({ _id: userId });

                if (user?.is_general_alert) {
                    const notifiObj = {
                        receiver_id: user._id,
                        sender_id: senderId,
                        event_id: event_id,
                        msg: `Event ${event.event_name} is available for booking`,
                        title: `We Still Have Spaces`,
                        notiType: `We Still Have Spaces`,
                        created_at: new Date(),
                        updated_at: new Date()
                    };

                    const device_token = user.device_token;
                    const message = notifiObj.msg;

                    await NotificationMaster.create(notifiObj);

                    if (device_token) {
                        await sendFirebaseNotificationToMultiple(
                            [device_token],
                            'We Still Have Spaces',
                            message,
                            { event_id: String(event_id), notiType: 'We Still Have Spaces' }
                        );
                    }
                }
            }

            return res.send(formatter.formatResponse({}, 1, messages.message_sent, true));
        }

        return res.send(formatter.formatResponse({}, 0, 'no_user_selected', false));
    } catch (error) {
        console.error("Error in stillHaveSpaceMsg:", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// event in not invited member list
eventController.notInvliteMemberList = async (req, res) => {
    const { event_id, page, limit, search } = req.body;
    try {
        // Prepare search criteria
        let searchMatchCriteria = {};
        if (search) {
            searchMatchCriteria = {
                $or: [
                    { user_name: { $regex: search, $options: 'i' } },
                    { last_name: { $regex: search, $options: 'i' } },
                    { email: { $regex: search, $options: 'i' } }
                ]
            };
        }

        // Get already invited user IDs
        const invitedUserIds = await GuestMaster.find({
            event_id: event_id,
            status: { $ne: "rejected" },
            deleted_at: null
        }).distinct('user_id');

        // Base query for uninvited members
        const usersQuery = {
            deleted_at: null,
            freeze: false,
            freeze_at: null,
            user_type: "member",
            is_admin_approved: 'approved',
            _id: { $nin: invitedUserIds },
            ...searchMatchCriteria
        };

        // Count total matching records
        const totalRecords = await UserMaster.countDocuments(usersQuery);

        // Build the user query
        let query = UserMaster.find(usersQuery)
            .select('user_name last_name profile email country is_general_alert')
            .sort({ _id: -1 });

        // Apply pagination only if both page and limit are valid
        if (limit && page) {
            query = query
                .skip((page - 1) * parseInt(limit))
                .limit(parseInt(limit));
        }

        // Execute query
        const users = await query;

        // Final result
        const result = {
            totalRecords,
            data: users
        };

        return res.send(formatter.formatResponse(result, 1, messages.list_success, true));
    } catch (error) {
        console.error('Error in notInvliteMemberList:', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

//event log list
eventController.eventLogList = async (req, res) => {
    try {
        const { page = 1, limit = 10, venue_id, from_date, to_date } = req.body;
        const skip = (page - 1) * limit;

        const matchConditions = {};

        if (from_date && to_date) {
            matchConditions.created_at = {};

            matchConditions.created_at.$gte = new Date(from_date);

            matchConditions.created_at.$lte = new Date(to_date);

        }

        const pipeline = [
            { $match: matchConditions },
            { $sort: { created_at: -1 } },
            {
                $lookup: {
                    from: 'event_master',
                    localField: 'event_id',
                    foreignField: '_id',
                    as: 'event'
                }
            },
            { $unwind: { path: '$event', preserveNullAndEmptyArrays: true } },
        ];

        // Apply venue_id filter only if it's provided
        if (venue_id) {
            pipeline.push({
                $match: {
                    'event.venue_id': ObjectId(venue_id)
                }
            });
        }

        pipeline.push(
            {
                $lookup: {
                    from: 'admin_master',
                    localField: 'admin_id',
                    foreignField: '_id',
                    as: 'admin'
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
            { $unwind: { path: '$admin', preserveNullAndEmptyArrays: true } },
            { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
            {
                $project: {
                    _id: 1,
                    event_id: '$event._id',
                    event_name: '$event.event_name',
                    event_date: '$event.event_date',
                    admin_id: '$admin._id',
                    admin_name: '$admin.name',
                    user_id: '$user._id',
                    user_name: '$user.user_name',
                    status: 1,
                    created_at: 1
                }
            }
        );

        // Add facet for pagination and total count
        const paginatedData = await EventLogMaster.aggregate([
            ...pipeline,
            {
                $facet: {
                    data: [
                        { $skip: skip },
                        { $limit: limit }
                    ],
                    totalCount: [
                        { $count: 'count' }
                    ]
                }
            }
        ]);

        const eventLog = paginatedData[0]?.data || [];
        const total = paginatedData[0]?.totalCount[0]?.count || 0;

        return res.send(formatter.formatResponse({ eventLog, total }, 1, messages.data_success, true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

eventController.notifyRejectedMember = async (req, res) => {
    try {
        const { event_id, event_ids, user_ids, description } = req.body;

        const notiArr = [];

        const userIdArr = (await UserMaster.find({ _id: { $in: user_ids }, is_general_alert: true })).map((e) => e._id);
        let msg = description || `Checkout another available events`;

        for (const element of userIdArr) {
            notiArr.push({
                receiver_id: element,
                sender_id: req.user._id,
                event_id: event_id,
                msg,
                notiType: 'Other Options!',
                sugest_event: event_ids
            })
        }

        await NotificationMaster.insertMany(notiArr);

        let device_token = await UserMaster.find({ _id: { $in: userIdArr } }, { device_token: 1 });

        await sendFirebaseNotificationToMultiple(device_token, 'La Dolce Vita Entertainment', msg)

        for (const element of userIdArr) {
            let unReadCount = await NotificationMaster.countDocuments({ receiver_id: element, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });
            let generalCount = await NotificationMaster.countDocuments({ receiver_id: element, is_read: 'false', notiType: { $in: ["We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });
            let personalCount = await NotificationMaster.countDocuments({ receiver_id: element, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event", "We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });

            global.io.to(element.toString()).emit('setNotifiCount', { resData: { unReadCount, generalCount, personalCount } });
        }

        return res.send(formatter.formatResponse({}, 1, messages.message_all_registered_guest, true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

eventController.onSessionList = async (req, res) => {
    try {
        const { user_type } = req.body;

        const matchStage = { user_type, deletedAt: null, is_admin_chat_enable: true };

        const memberDetailsPromise = UserMaster.aggregate([
            { $match: matchStage },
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
                    rejection: 1,
                    is_admin_approved: 1,
                    ccode: 1,
                    phone: 1,
                    occupation: 1,
                    occupation_id: 1,
                    level: 1,
                    admin_chat_enabled_at: 1,
                    is_admin_chat_enable: 1,
                    company_name: 1,
                }
            },
        ]);

        const [memberDetails] = await Promise.all([memberDetailsPromise]);

        return res.send(formatter.formatResponse({
            data: memberDetails,
        }, 1, messages.userFetched, true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

eventController.endAdminSession = async (req, res) => {
    try {
        const { user_ids } = req.body;

        if (user_ids.length > 0) {
            await UserMaster.updateMany({ _id: { $in: user_ids } }, { is_admin_chat_enable: false, admin_chat_enabled_at: null, AI_response_count: 0 });
        }

        return res.send(formatter.formatResponse({ user_ids }, 1, messages.end_admin_session, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

eventController.getGroupMessages = async (req, res) => {
    try {
        const { event_id, page = 1, limit = 20 } = req.body;

        if (!event_id) {
            return res.send(formatter.formatResponse({}, 0, messages.event_id_required, false));
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const messagesList = await GroupMessageMaster.aggregate([
            {
                $match: {
                    event_id: new mongoose.Types.ObjectId(event_id),
                    deleted_at: null
                }
            },
            { $sort: { created_at: -1 } },
            { $skip: skip },
            { $limit: parseInt(limit) },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'user_id',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            {
                $unwind: {
                    path: '$user',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: 1,
                    message: {
                        $cond: {
                            if: { $eq: ["$type", "image"] },
                            then: { $concat: [msgBaseUrl, "$message"] },
                            else: "$message"
                        }
                    },
                    type: 1,
                    created_at: 1,
                    read_by: 1,
                    'user._id': 1,
                    'user.user_name': 1,
                    'user.profile': {
                        $cond: {
                            if: { $gt: ["$user.profile", ""] },
                            then: { $concat: [profileBaseUrl, "$user.profile"] },
                            else: ""
                        }
                    }
                }
            }
        ]);

        const totalMessages = await GroupMessageMaster.countDocuments({
            event_id: new mongoose.Types.ObjectId(event_id),
            deleted_at: null
        });

        return res.send(formatter.formatResponse({
            messagesList,
            page: parseInt(page),
            limit: parseInt(limit),
            total: totalMessages,
        }, 1, 'Group messages fetched successfully.', true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

eventController.inviteRejectedMembers = async (req, res) => {
    const { guest_ids, event_id } = req.body;

    try {
        const event = await EventMaster.findOne({
            _id: mongoose.Types.ObjectId(event_id),
            deleted_at: null,
            freeze_at: null
        });

        if (!event) return res.send(formatter.formatResponse({}, 0, messages.eventNotFound, false));
        if (event.is_full === "true") return res.send(formatter.formatResponse({}, 0, messages.event_full, false));

        const eventDate = new Date(event.event_date);
        const startOfDay = new Date(eventDate.setHours(0, 0, 0, 0));
        const endOfDay = new Date(eventDate.setHours(23, 59, 59, 999));

        const overlappingEvents = await EventMaster.find({
            deleted_at: null,
            freeze_at: null,
            _id: { $ne: event._id },
            event_date: { $gte: startOfDay, $lte: endOfDay },
            category: event.category
        }, { _id: 1, event_name: 1 });

        const overlappingEventIds = overlappingEvents.map(e => e._id.toString());

        // 1. Fetch all guest details
        const guests = await GuestMaster.find({
            _id: { $in: guest_ids.map(id => mongoose.Types.ObjectId(id)) },
            deleted_at: null
        }).populate('user_id', 'device_token user_name email');

        const userMap = new Map();
        const userIds = [];

        for (const guest of guests) {
            if (guest?.user_id?._id) {
                userMap.set(guest._id.toString(), guest);
                userIds.push(guest.user_id._id);
            }
        }

        // 2. Fetch accepted/pending statuses for overlapping events in bulk
        const relatedGuests = await GuestMaster.find({
            user_id: { $in: userIds },
            event_id: { $in: overlappingEventIds },
            status: { $in: ['accepted', 'pending'] }
        });

        const statusMap = new Map(); // Map<userId, { accepted: string, pending: string[] }>
        for (const g of relatedGuests) {
            const uid = g.user_id.toString();
            const entry = statusMap.get(uid) || { accepted: null, pending: [] };
            if (g.status === "accepted") entry.accepted = g.event_id.toString();
            else entry.pending.push(g.event_id.toString());
            statusMap.set(uid, entry);
        }

        let acceptedCount = await GuestMaster.countDocuments({ event_id: event_id, status: "accepted" });
        const maxGuests = event.number_of_guest;

        const bulkOps = [];
        const conflictNotifications = [];
        const acceptedGuests = [];

        for (const guest of guests) {
            const uid = guest.user_id._id.toString();
            const userStatus = statusMap.get(uid) || { accepted: null, pending: [] };
            const guestLen = guest.guest?.length || 0;
            const totalAfter = acceptedCount + guestLen + 1;

            // If already accepted in overlapping event
            if (userStatus.accepted) {
                // Reject this event invitation
                bulkOps.push({
                    updateOne: {
                        filter: { _id: guest._id, event_id: event_id },
                        update: { $set: { status: 'rejected', updated_at: new Date() } }
                    }
                });

                // Reject other pending overlaps
                if (userStatus.pending.length > 0) {
                    bulkOps.push({
                        updateMany: {
                            filter: {
                                user_id: guest.user_id._id,
                                event_id: { $in: userStatus.pending.filter(eid => eid !== userStatus.accepted) },
                                status: 'pending'
                            },
                            update: { $set: { status: 'rejected', updated_at: new Date() } }
                        }
                    });
                }

                conflictNotifications.push({
                    user: guest.user_id,
                    msg: `Cannot accept ${event.event_name} - you already have an accepted event at this time`
                });

            } else {
                // Reject all pending overlaps
                if (userStatus.pending.length > 0) {
                    bulkOps.push({
                        updateMany: {
                            filter: {
                                user_id: guest.user_id._id,
                                event_id: { $in: userStatus.pending },
                                status: 'pending'
                            },
                            update: { $set: { status: 'rejected', updated_at: new Date() } }
                        }
                    });
                }

                if (totalAfter > maxGuests) {
                    await handleEventFull(event_id, event);
                    break;
                }

                // Accept invitation
                bulkOps.push({
                    updateOne: {
                        filter: { _id: guest._id },
                        update: {
                            $set: {
                                status: 'accepted',
                                updated_at: new Date(),
                                approved_at: new Date()
                            }
                        }
                    }
                });
                acceptedCount += guestLen + 1;
                acceptedGuests.push(guest);
            }
        }

        // Execute all DB updates in bulk
        if (bulkOps.length > 0) {
            await GuestMaster.bulkWrite(bulkOps, { ordered: false });
        }

        // Send conflict notifications
        await Promise.allSettled(conflictNotifications.map(c =>
            sendConflictNotification(c.user, event_id, c.msg)
        ));

        // Run extra logic for accepted guests
        await Promise.allSettled(acceptedGuests.map(g =>
            acceptGuestInvitation(g, event_id, event)
        ));

        return res.send(formatter.formatResponse({}, 1, messages.guestsApproved, true));
    } catch (error) {
        console.error("error====", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

async function acceptGuestInvitation(guestDtl, eventId, event) {
    const qr_code = `${guestDtl._id}_${eventId}_${event.venue_id}`;
    const encrypted_qr_code = await encryptDecrypt('encrypt', qr_code.toString());

    const msg = `${messages.you_have_been_accepted} ${event.event_name} event`;

    let calanderObj = {
        event_id: eventId,
        event_name: event?.event_name,
        event_date: event?.event_date,
        start_time: event?.start_time,
        end_time: event?.end_time,
        event_location: event?.event_location,
        location: event?.location,
        description: event?.description,
    }

    global.io.to(guestDtl.user_id._id.toString()).emit('setEventCalander', { resData: calanderObj });
    // global.io.emit('setEventCalander', { resData: calanderObj });

    await sendNotification({
        receiver_id: guestDtl.user_id._id,
        event_id: eventId,
        qr_code: encrypted_qr_code,
        is_status: "accept",
        msg: msg,
        notiType: messages.accepted_in_event
    }, true, guestDtl.user_id.device_token, msg);

    const mailContent = await GuestAcceptMail(guestDtl.user_id.user_name, event);
    sendMail(guestDtl.user_id.email, "You're Invited: Exclusive Event at La Dolce Vita!", mailContent);

    await GuestMaster.findOneAndUpdate(
        { _id: guestDtl._id, event_id: eventId },
        { status: "accepted", qr_code: encrypted_qr_code }
    );
}

async function sendConflictNotification(user, eventId, message) {
    await sendNotification({
        receiver_id: user._id,
        event_id: eventId,
        msg: message,
        notiType: 'Event Conflict'
    }, true, user.device_token, message);

    const mailContent = await EventConflictMail(user.user_name, message);
    sendMail(user.email, "Event Scheduling Conflict", mailContent);
}

module.exports = eventController;
