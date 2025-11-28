const mongoose = require('mongoose');
const EventMaster = require('../../models/EventMaster');
const GuestMaster = require('../../models/GuestMaster');
const UserMaster = require('../../models/UserMaster');
const AdminMaster = require('../../models/AdminMaster');
const MessageMaster = require('../../models/MessageMaster');
const ProfileScoreMaster = require('../../models/ProfileScoreMaster');
const sendMail = require("../../utils/sendMail");
const { EventFullMail, GuestAcceptMail } = require("../../utils/ContentProvider");
const messages = require('../../config/messages');
const { ObjectId } = require('mongodb');
const ResponseFormatter = require('../../utils/response-formatter');
const formatter = new ResponseFormatter();
const sendNotification = require('../../utils/sendNotification')
const encryptDecrypt = require('../../utils/EncryptDecrypt');
const guestController = {};
const moment = require('moment');
const AdminNotificationMaster = require('../../models/AdminNotificationMaster');
const commonConfig = require('../../config/common.config');
const { sendFirebaseNotification } = require('../../utils/notification');
const EventLogMaster = require('../../models/EventLogMaster');
const BlackListMemberMaster = require('../../models/BlackListMemberMaster');
const NotificationMaster = require('../../models/NotificationMaster');



guestController.getAllEvents = async (req, res) => {
    const { page, limit, search = '', eventType, approval_needed, auto_select_member, day, is_full, filter } = req.body;

    try {
        let matchCategory = {};
        if (filter && filter !== "") {
            matchCategory.category = filter;
        }

        const todayDate = moment.utc().toISOString();

        let dateCondition = {};
        if (eventType === 'upcoming') {
            dateCondition.end_time = { $gte: new Date(todayDate) };
        } else if (eventType === 'past') {
            dateCondition.end_time = { $lt: new Date(todayDate) };
        }

        let approvalMatchQuery = {};
        if (approval_needed === "true") {
            approvalMatchQuery.approve_member = { $ne: "open" };
        }

        let eventRegistration = {};
        if (day && day !== "") {
            eventRegistration.event_open_for_Registration = Number(day);
        }

        let autoSelectMemberMatchQuery = {};
        if (auto_select_member === "true") {
            autoSelectMemberMatchQuery.auto_select_member = true;
        } else if (auto_select_member === "false") {
            autoSelectMemberMatchQuery.auto_select_member = false;
        }

        function escapeRegex(string) {
            return string.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
        }

        let sanitizedSearch = escapeRegex(search);

        let matchStage = {
            $match: {
                $and: [
                    {
                        $or: [
                            { 'venue_info.user_name': { $regex: sanitizedSearch, $options: 'i' } },
                            { 'venue_info.company_name': { $regex: sanitizedSearch, $options: 'i' } },
                            { event_name: { $regex: sanitizedSearch, $options: 'i' } }
                        ]
                    },
                    {
                        deleted_at: null,
                        freeze_at: null,
                        status: 'publish',
                        ...dateCondition,
                        ...(is_full !== "" && is_full !== undefined
                            ? { is_full: is_full === "true" }
                            : {}),
                    },
                    ...(is_full == "false" ? [{ available_spot: { $ne: 0 } }] : []),
                ]
            }
        };

        // Dynamic sort logic based on eventType
        let sortStage = {};
        if (eventType === 'upcoming') {
            sortStage = { date: 1 }; // ascending
        } else if (eventType === 'past') {
            sortStage = { date: -1 }; // descending
        } else {
            sortStage = { date: 1 }; // default ascending
        }

        const aggregationPipeline = [
            { $match: approvalMatchQuery },
            { $match: autoSelectMemberMatchQuery },
            { $match: eventRegistration },
            { $match: matchCategory },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'venue_id',
                    foreignField: '_id',
                    as: 'venue_info'
                }
            },
            { $unwind: { path: '$venue_info', preserveNullAndEmptyArrays: true } },
            {
                $match: {
                    'venue_info.freeze': { $ne: true },
                    'venue_info.deleted_at': null
                }
            },
            matchStage,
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
                    members: {
                        $reduce: {
                            input: {
                                $filter: {
                                    input: '$members',
                                    as: 'member',
                                    cond: { $not: { $in: ['$$member.status', ['rejected', 'pending']] } }
                                }
                            },
                            initialValue: 0,
                            in: { $add: ['$$value', { $add: [1, { $size: '$$this.guest' }] }] }
                        }
                    },
                    approvalList_in_member: {
                        $reduce: {
                            input: {
                                $filter: {
                                    input: '$members',
                                    as: 'member',
                                    cond: { $in: ['$$member.status', ['pending', "accepted", "attended", "unattended"]] }
                                }
                            },
                            initialValue: 0,
                            in: { $add: ['$$value', { $add: [1, { $size: '$$this.guest' }] }] }
                        }
                    },
                    approved_spot: {
                        $reduce: {
                            input: {
                                $filter: {
                                    input: '$members',
                                    as: 'member',
                                    cond: { $in: ['$$member.status', ['pending', 'accepted']] }
                                }
                            },
                            initialValue: 0,
                            in: { $add: ['$$value', { $add: [1, { $size: '$$this.guest' }] }] }
                        }
                    },
                    guestMember: {
                        $reduce: {
                            input: {
                                $filter: {
                                    input: '$members',
                                    as: 'member',
                                    cond: { $in: ['$$member.status', ['accepted']] }
                                }
                            },
                            initialValue: 0,
                            in: { $add: ['$$value', { $add: [1, { $size: '$$this.guest' }] }] }
                        }
                    },
                    guest_list: {
                        $filter: {
                            input: '$members',
                            as: 'member',
                            cond: { $in: ['$$member.status', ['accepted', 'pending']] }
                        }
                    },
                    available_spot: {
                        $subtract: ['$number_of_guest', {
                            $reduce: {
                                input: {
                                    $filter: {
                                        input: '$members',
                                        as: 'member',
                                        cond: { $in: ['$$member.status', ['accepted', 'attended', 'unattended']] }
                                    }
                                },
                                initialValue: 0,
                                in: { $add: ['$$value', { $add: [1, { $size: '$$this.guest' }] }] }
                            }
                        }]
                    }
                }
            },
            matchStage,
            {
                $project: {
                    venue_name: '$venue_info.company_name',
                    venue_id: 1,
                    event_name: 1,
                    category: 1,
                    number_of_guest: 1,
                    venue_profile: { $concat: [`${global.APP_URL}/public/profile/`, '$venue_info.profile'] },
                    approve_member: 1,
                    event_status: 1,
                    date: '$event_date',
                    members: 1,
                    available_spot: 1,
                    auto_select_member: 1,
                    is_full: 1,
                    event_status: 1,
                    event_open_for_Registration: 1,
                    guestMember: 1,
                    approvalList_in_member: 1,
                    guest_list: 1
                }
            },
            { $sort: sortStage }
        ];

        let events = await EventMaster.aggregate(aggregationPipeline);

        const totalRecordsCount = events.length;

        let data = events;

        if (page && limit) {
            const skip = (page - 1) * limit;
            data = events.slice(skip, skip + parseInt(limit));
        }

        return res.send(formatter.formatResponse({ events: data, totalRecords: totalRecordsCount }, 1, messages.eventsFetched, true));
    } catch (error) {
        console.error("🚀 ~ guestController.getAllEvents= ~ error:", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// Get Guest List for a specific event with status filter
// guestController.getGuestList = async (req, res) => {
//     const { event_id, status, page = 1, limit = 10, search = '' } = req.body;
//     const skip = (page - 1) * limit;
//     try {
//         let event = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
//         if (!event) {
//             return res.send(formatter.formatResponse({}, 0, messages.eventNotFound, false));
//         }
//         let baseMatchCriteria = {
//             event_id: mongoose.Types.ObjectId(event_id),
//             status: { $in: status },
//             deleted_at: null
//         };

//         function escapeRegex(string) {
//             return string.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
//         }
//         let sanitizedSearch = escapeRegex(search);

//         let searchMatchCriteria = {
//             $or: [
//                 { 'user_info.user_name': { $regex: sanitizedSearch, $options: 'i' } },
//                 { 'user_info.email': { $regex: sanitizedSearch, $options: 'i' } }
//             ]
//         };

//         // let guests = await GuestMaster.aggregate([
//         //     { $match: baseMatchCriteria },
//         //     {
//         //         $lookup: {
//         //             from: 'user_master',
//         //             localField: 'user_id',
//         //             foreignField: '_id',
//         //             as: 'user_info'
//         //         }
//         //     },
//         //     { $unwind: '$user_info' },
//         //     {
//         //         $match: {
//         //             'user_info.freeze': { $ne: true },
//         //             'user_info.deleted_at': null
//         //         }
//         //     },
//         //     {
//         //         $lookup: {
//         //             from: 'profile_score_master',
//         //             localField: 'user_id',
//         //             foreignField: 'user_id',
//         //             as: 'profile_score'
//         //         }
//         //     },
//         //     {
//         //         $addFields: {
//         //             profile_score: {
//         //                 $sum: [
//         //                     { $ifNull: [{ $arrayElemAt: ["$profile_score.appearance.score", 0] }, 0] },
//         //                     { $ifNull: [{ $arrayElemAt: ["$profile_score.followers.score", 0] }, 0] },
//         //                     { $ifNull: [{ $arrayElemAt: ["$profile_score.engagement.score", 0] }, 0] },
//         //                 ]
//         //             },
//         //             additional_guest: { $size: '$guest' }
//         //         }
//         //     },
//         //     { $match: searchMatchCriteria },
//         //     {
//         //         $project: {
//         //             user_id: 1,
//         //             user_name: '$user_info.user_name',
//         //             last_name: '$user_info.last_name',
//         //             email: '$user_info.email',
//         //             profile: {
//         //                 $cond: {
//         //                     if: { $eq: ['$user_info.profile', ''] },
//         //                     then: '',
//         //                     else: { $concat: [`${APP_URL}/public/profile/`, '$user_info.profile'] }
//         //                 }
//         //             },
//         //             insta_handler: '$user_info.instagram_handler',
//         //             followers: '$user_info.followers',
//         //             country: '$user_info.country',
//         //             profile_score: 1,
//         //             status: 1,
//         //             guest: 1,
//         //             is_mark: 1,
//         //             additional_guest: 1
//         //         }
//         //     },
//         //     { $sort: { 'user_info.user_name': 1 } },
//         //     { $sort: { _id: -1 } },
//         //     { $skip: skip },
//         //     { $limit: parseInt(limit) }
//         // ]);

//         // // Calculate total records matching all criteria including the search term
//         // let totalRecords = await GuestMaster.aggregate([
//         //     { $match: baseMatchCriteria },
//         //     {
//         //         $lookup: {
//         //             from: 'user_master',
//         //             localField: 'user_id',
//         //             foreignField: '_id',
//         //             as: 'user_info'
//         //         }
//         //     },
//         //     { $unwind: '$user_info' },
//         //     {
//         //         $match: {
//         //             'user_info.freeze': { $ne: true },
//         //             'user_info.deleted_at': null
//         //         }
//         //     },
//         //     { $match: searchMatchCriteria },
//         //     { $count: 'count' }
//         // ]);

//         let guests = await GuestMaster.aggregate([
//             {
//                 $match: baseMatchCriteria
//             },
//             {
//                 $lookup: {
//                     from: 'user_master',
//                     localField: 'user_id',
//                     foreignField: '_id',
//                     as: 'user_info'
//                 }
//             },
//             {
//                 $unwind: {
//                     path: '$user_info',
//                     preserveNullAndEmptyArrays: true // Retain documents with null user_info
//                 }
//             },
//             {
//                 $lookup: {
//                     from: 'profile_score_master',
//                     localField: 'user_id',
//                     foreignField: 'user_id',
//                     as: 'profile_score'
//                 }
//             },
//             {
//                 $addFields: {
//                     profile_score: {
//                         $sum: [
//                             { $ifNull: [{ $arrayElemAt: ["$profile_score.appearance.score", 0] }, 0] },
//                             { $ifNull: [{ $arrayElemAt: ["$profile_score.followers.score", 0] }, 0] },
//                             { $ifNull: [{ $arrayElemAt: ["$profile_score.engagement.score", 0] }, 0] }
//                         ]
//                     },
//                     additional_guest: { $size: { $ifNull: ["$guest", []] } }
//                 }
//             },
//             {
//                 $project: {
//                     user_id: 1,
//                     VIP_guest_name: 1,
//                     VIP_guest_email: 1,
//                     user_name: {
//                         $cond: [
//                             { $ifNull: ['$user_id', false] }, // If user_id is not null
//                             { $ifNull: ['$user_info.user_name', null] },
//                             null // Otherwise, null
//                         ]
//                     },
//                     last_name: {
//                         $cond: [
//                             { $ifNull: ['$user_id', false] },
//                             { $ifNull: ['$user_info.last_name', null] },
//                             null
//                         ]
//                     },
//                     email: {
//                         $cond: [
//                             { $ifNull: ['$user_id', false] },
//                             { $ifNull: ['$user_info.email', null] },
//                             null
//                         ]
//                     },
//                     profile: {
//                         $cond: [
//                             { $ifNull: ['$user_id', false] },
//                             {
//                                 $cond: {
//                                     if: { $or: [{ $eq: ['$user_info.profile', ''] }, { $eq: ['$user_info.profile', null] }] },
//                                     then: null,
//                                     else: { $concat: [`${APP_URL}/public/profile/`, '$user_info.profile'] }
//                                 }
//                             },
//                             null
//                         ]
//                     },
//                     insta_handler: {
//                         $cond: [
//                             { $ifNull: ['$user_id', false] },
//                             { $ifNull: ['$user_info.instagram_handler', null] },
//                             null
//                         ]
//                     },
//                     followers: {
//                         $cond: [
//                             { $ifNull: ['$user_id', false] },
//                             { $ifNull: ['$user_info.followers', null] },
//                             null
//                         ]
//                     },
//                     country: {
//                         $cond: [
//                             { $ifNull: ['$user_id', false] },
//                             { $ifNull: ['$user_info.country', null] },
//                             null
//                         ]
//                     },
//                     profile_score: {
//                         $cond: [
//                             { $ifNull: ['$user_id', false] },
//                             '$profile_score',
//                             null
//                         ]
//                     },
//                     status: 1,
//                     guest: 1,
//                     is_mark: 1,
//                     additional_guest: 1
//                 }
//             },
//             { $sort: { 'user_info.user_name': 1 } },
//             { $sort: { _id: -1 } },
//             { $skip: skip },
//             { $limit: parseInt(limit) }
//         ]);

//         // Calculate total records
//         let totalRecordsPipeline = [
//             {
//                 $match: baseMatchCriteria
//             },
//             {
//                 $lookup: {
//                     from: 'user_master',
//                     localField: 'user_id',
//                     foreignField: '_id',
//                     as: 'user_info'
//                 }
//             },
//             {
//                 $unwind: {
//                     path: '$user_info',
//                     preserveNullAndEmptyArrays: true
//                 }
//             },
//             {
//                 $match: {
//                     $or: [
//                         {
//                             'user_info.freeze': { $ne: true },
//                             'user_info.deleted_at': null
//                         },
//                         {
//                             user_id: null
//                         }
//                     ],
//                     ...searchMatchCriteria
//                 }
//             },
//             { $count: 'count' }
//         ];

//         let totalRecords = await GuestMaster.aggregate(totalRecordsPipeline);


//         let count = totalRecords.length > 0 ? totalRecords[0].count : 0;

//         return res.send(formatter.formatResponse({ guests, totalRecords: count }, 1, messages.guestsFetched, true));
//     } catch (error) {
//         return res.send(formatter.formatResponse({}, 0, error.message, false));
//     }
// };

guestController.getGuestList = async (req, res) => {
    const { event_id, status, page = 1, limit = 10, search = '' } = req.body;
    const skip = (page - 1) * limit;
    try {
        let event = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null });
        if (!event) {
            return res.send(formatter.formatResponse({}, 0, messages.eventNotFound, false));
        }

        const baseMatchCriteria = {
            event_id: mongoose.Types.ObjectId(event_id),
            status: { $in: status },
            deleted_at: null
        };

        const escapeRegex = (string) => string.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
        const sanitizedSearch = escapeRegex(search);

        const searchMatchCriteria = {
            $or: [
                { 'user_info.user_name': { $regex: sanitizedSearch, $options: 'i' } },
                { 'user_info.email': { $regex: sanitizedSearch, $options: 'i' } }
            ]
        };

        const guests = await GuestMaster.aggregate([
            { $match: baseMatchCriteria },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'user_id',
                    foreignField: '_id',
                    as: 'user_info'
                }
            },
            {
                $unwind: {
                    path: '$user_info',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: 'profile_score_master',
                    localField: 'user_id',
                    foreignField: 'user_id',
                    as: 'profile_score'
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
            {
                $unwind: {
                    path: '$event_info',
                    preserveNullAndEmptyArrays: true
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
                    additional_guest: { $size: { $ifNull: ["$guest", []] } }
                }
            },
            {
                $match: searchMatchCriteria
            },
            {
                $project: {
                    user_id: 1,
                    VIP_guest_name: 1,
                    VIP_guest_email: 1,
                    user_name: {
                        $cond: [
                            { $ifNull: ['$user_id', false] },
                            { $ifNull: ['$user_info.user_name', null] },
                            null
                        ]
                    },
                    last_name: {
                        $cond: [
                            { $ifNull: ['$user_id', false] },
                            { $ifNull: ['$user_info.last_name', null] },
                            null
                        ]
                    },
                    email: {
                        $cond: [
                            { $ifNull: ['$user_id', false] },
                            { $ifNull: ['$user_info.email', null] },
                            null
                        ]
                    },
                    profile: {
                        $cond: [
                            { $ifNull: ['$user_id', false] },
                            {
                                $cond: {
                                    if: {
                                        $or: [
                                            { $eq: ['$user_info.profile', ''] },
                                            { $eq: ['$user_info.profile', null] }
                                        ]
                                    },
                                    then: null,
                                    else: { $concat: [`${APP_URL}/public/profile/`, '$user_info.profile'] }
                                }
                            },
                            null
                        ]
                    },
                    insta_handler: {
                        $cond: [
                            { $ifNull: ['$user_id', false] },
                            { $ifNull: ['$user_info.instagram_handler', null] },
                            null
                        ]
                    },
                    followers: {
                        $cond: [
                            { $ifNull: ['$user_id', false] },
                            { $ifNull: ['$user_info.followers', null] },
                            null
                        ]
                    },
                    country: {
                        $cond: [
                            { $ifNull: ['$user_id', false] },
                            { $ifNull: ['$user_info.country', null] },
                            null
                        ]
                    },
                    profile_score: {
                        $cond: [
                            { $ifNull: ['$user_id', false] },
                            '$profile_score',
                            null
                        ]
                    },
                    status: 1,
                    guest: 1,
                    is_mark: 1,
                    additional_guest: 1,
                    event_date: '$event_info.event_date',
                    start_time: '$event_info.start_time',
                    end_time: '$event_info.end_time',
                }
            },
            { $sort: { event_date: 1 } }, // Sort by event_date descending
            { $skip: skip },
            { $limit: parseInt(limit) }
        ]);

        const { start_time, end_time } = event;
        for (const element of guests) {
            const checkUnfitProfile = await GuestMaster.findOne({
                venue_id: event.venue_id,
                user_id: element.user_id,
                score_status: { $in: ["unfit_profile"] },
                deleted_at: null
            });

            const getBlackListMember = await BlackListMemberMaster.findOne({
                venue_id: event.venue_id,
                user_id: element.user_id,
                deleted_at: null
            });

            element.unfit_profile = !!checkUnfitProfile ? true : getBlackListMember ? true : false

            const conflictingEvent = await GuestMaster.aggregate([
                {
                    $match: {
                        user_id: element.user_id,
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

            element.has_time_conflict = conflictingEvent.length > 0;

            let isOpen = await NotificationMaster.findOne({
                receiver_id: element.user_id,
                notiType: { $in: ["Invited In Event", "Accepted In Event"] },
                event_id: mongoose.Types.ObjectId(event_id),
            });

            element.is_opened = isOpen?.is_opened == "true" ? true : false;
        }

        const totalRecordsPipeline = [
            { $match: baseMatchCriteria },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'user_id',
                    foreignField: '_id',
                    as: 'user_info'
                }
            },
            {
                $unwind: {
                    path: '$user_info',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $match: {
                    $or: [
                        {
                            'user_info.freeze': { $ne: true },
                            'user_info.deleted_at': null
                        },
                        {
                            user_id: null
                        }
                    ],
                    ...searchMatchCriteria
                }
            },
            { $count: 'count' }
        ];

        const totalRecords = await GuestMaster.aggregate(totalRecordsPipeline);
        const count = totalRecords.length > 0 ? totalRecords[0].count : 0;

        return res.send(formatter.formatResponse({ guests, totalRecords: count }, 1, messages.guestsFetched, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// Get Guest List for a specific event with status filter
guestController.messageAllGuest = async (req, res) => {
    let { event_id, msg, senderId } = req.body;
    try {
        let event = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
        if (!event) {
            return res.send(formatter.formatResponse({}, 0, messages.eventNotFound, false));
        }
        let baseMatchCriteria = {
            event_id: mongoose.Types.ObjectId(event_id),
            deleted_at: null,
            status: 'accepted',
        };

        // Fetch all user_ids of guests
        let guests = await GuestMaster.aggregate([
            {
                $match: baseMatchCriteria
            },
            {
                $project: {
                    user_id: 1 // Only keep the user_id field
                }
            }
        ]);
        if (!senderId) {
            senderId = req.user._id;
        }

        const userType = "admin";
        const type = "text";
        let receiverId;
        // Loop through all guests and send a message via socket
        for (let i = 0; i < guests.length; i++) {
            const guest = guests[i];
            if (guest.user_id) {
                receiverId = guest.user_id;

                global.io.emit(
                    "sendMessage",
                    req.user._id, // Sender user_id
                    guest.user_id.toString(), // Receiver user_id
                    msg,
                    "text",
                    "admin"
                );

                try {
                    let sender_id = senderId;
                    if (userType == "admin" && (!senderId || senderId == "" || senderId == null)) {
                        let mainAdminData = await AdminMaster.findOne({ is_sub: false })
                        sender_id = mainAdminData?._id || commonConfig.admin_id
                    }


                    const senderUserDetails = await UserMaster.findOne({ _id: senderId })
                    const receiverUserDetails = await UserMaster.findOne({ _id: receiverId })
                    let messageCreate = await MessageMaster.create({
                        senderId: sender_id,
                        receiverId: receiverId,
                        message: msg,
                        type: type,
                        userType: userType,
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
                        senderId: messageCreate?.senderId,
                        receiverId: messageCreate?.receiverId,
                        message: messageCreate?.type == "image" ? `${global.APP_URL}/public/chat_img/${messageCreate?.message}` : messageCreate?.message,
                        type: messageCreate?.type,
                        userType: messageCreate?.userType,
                        created_at: messageCreate?.created_at,
                        user_data: userDtl.length > 0 ? userDtl[0] : {}
                    };



                    if (receiverUserDetails && receiverUserDetails.device_token != "" && receiverUserDetails.is_on_chat != senderId) {
                        await sendFirebaseNotification(receiverUserDetails.device_token, "La Dolce Vita Entertainment", `Sent You a Message`)
                    }

                    global.io.to(receiverId.toString()).emit("setNewMessage", {
                        resData: msgObj,
                    });

                    let unReadCount = await MessageMaster.find({ receiverId: receiverId, senderId: commonConfig.admin_id, seen: 'false' });
                    if (unReadCount && unReadCount.length > 0) {
                        global.io.to(receiverId.toString()).emit("ChatCount", { unreadNotifi: unReadCount.length });
                    }


                } catch (error) {
                    let errorMsg = error.message ?? "Somethig went wrong";
                    global.io.emit("error", errorMsg);
                }
            }
        }


        return res.send(formatter.formatResponse({}, 1, messages.message_all_guest, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

guestController.approveGuestList = async (req, res) => {
    const { guest_ids, event_id, is_event_close } = req.body;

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

        await EventLogMaster.create({
            event_id: event_id,
            admin_id: req.user._id,
            status: 'Accept Guest'
        });

        if (is_event_close) {
            const remaining = await GuestMaster.find({ event_id, status: 'pending' }).populate('user_id', 'device_token user_name email');
            const msg = `${event.event_name} event is full`;

            await Promise.allSettled(remaining.map(async (guest) => {
                const notifiObj = {
                    receiver_id: guest.user_id._id,
                    event_id: event_id,
                    msg: msg,
                    notiType: 'Event Full',
                };

                try {
                    await sendNotification(notifiObj, true, guest.user_id.device_token, msg);
                    const mailContent = await EventFullMail(guest.user_id.user_name, event);
                    sendMail(guest.user_id.email, " Event Full – Unfortunately, Your Invitation Was Unsuccessful", mailContent);
                } catch (err) {
                    console.error("Notify error:", err);
                }
            }));

            await GuestMaster.updateMany({ event_id, status: 'pending' }, { status: 'rejected' });
            await EventMaster.updateOne({ _id: event_id }, { is_full: true, event_status: "Closed" });

            await EventLogMaster.create({
                event_id: event_id,
                admin_id: req.user._id,
                status: 'Closed Event'
            });
        }

        return res.send(formatter.formatResponse({}, 1, messages.guestsApproved, true));
    } catch (error) {
        console.error("error====", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

guestController.GuestStatusUpdate = async (req, res) => {
    const { event_id, is_mark_guest_ids, is_not_mark_guest_ids } = req.body;
    try {
        let event = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
        if (!event) {
            return res.send(formatter.formatResponse({}, 0, messages.eventNotFound, false));
        }

        await GuestMaster.updateMany({ event_id: event_id, _id: { $in: is_mark_guest_ids } }, { is_mark: true }, { new: true });
        await GuestMaster.updateMany({ event_id: event_id, _id: { $nin: is_mark_guest_ids } }, { is_mark: false }, { new: true });

        //  await GuestMaster.updateMany({ event_id: event_id, _id: { $in: is_not_mark_guest_ids } }, { is_mark: false }, { new: true });

        return res.send(formatter.formatResponse({}, 1, messages.data_updated, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Helper functions
async function checkAvailableSpots(eventId, totalSpots, guestCount) {
    const currentAcceptedGuests = await GuestMaster.aggregate([
        { $match: { event_id: mongoose.Types.ObjectId(eventId), status: 'accepted', deleted_at: null } },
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

    const currentAcceptedCount = currentAcceptedGuests.length > 0 ? currentAcceptedGuests[0].total : 0;
    return (currentAcceptedCount + guestCount) <= totalSpots;
}

async function handleEventFull(eventId, event) {
    await EventMaster.findOneAndUpdate({ _id: eventId }, { is_full: true });

    const pendingGuests = await GuestMaster.find({ event_id: eventId, status: 'pending' })
        .populate('user_id', 'device_token user_name email');

    for (const guest of pendingGuests) {
        const msg = `${event.event_name} event is full`;
        await sendNotification({
            receiver_id: guest.user_id._id,
            event_id: eventId,
            msg: msg,
            notiType: 'Event Full'
        }, true, guest.user_id.device_token, msg);

        const mailContent = await EventFullMail(guest.user_id.user_name, event);
        sendMail(guest.user_id.email, "Event Full – Unfortunately, Your Invitation Was Unsuccessful", mailContent);
    }

    await GuestMaster.updateMany({ event_id: eventId, status: 'pending' }, { status: 'rejected' });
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

    console.log("guestDtl.user_id._id.toString()", guestDtl.user_id._id.toString());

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


module.exports = guestController;
