const venueController = {};
const UserMaster = require("../../models/UserMaster");
const ResponseFormatter = require('../../utils/response-formatter');
const formatter = new ResponseFormatter();
const messages = require('../../config/messages');
const { ObjectId } = require("mongodb");

const VenueImageMaster = require("../../models/VenueImageMaster");
const GuestMaster = require("../../models/GuestMaster");
const EventMaster = require("../../models/EventMaster");
const sendNotification = require('../../utils/sendNotification');
const encryptDecrypt = require("../../utils/EncryptDecrypt");
const CustomTemplateMaster = require("../../models/CustomTemplateMaster");
const TemplateMaster = require("../../models/TemplateMaster");
const AdminNotificationMaster = require("../../models/AdminNotificationMaster");
const commonConfig = require("../../config/common.config");
const EventLogMaster = require("../../models/EventLogMaster");
const BlackListMemberMaster = require("../../models/BlackListMemberMaster");
venueController.venueDetails = async (req, res) => {
    const { venue_id } = req.body;
    try {

        let venue = await UserMaster.findOne({ _id: venue_id });
        if (venue && venue.deleted_at != null) {
            return res.send(formatter.formatResponse({}, 0, 'deleted_user', false))
        }
        if (venue && venue.freeze == true) {
            return res.send(formatter.formatResponse({}, 0, 'freeze_user', false))
        }
        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false))
        }

        let venueData = await UserMaster.aggregate([
            { $match: { _id: ObjectId(venue_id) } },
            {
                $lookup: {
                    from: 'venue_image_master',
                    localField: '_id',
                    foreignField: 'user_id',
                    as: 'imageData',
                    pipeline: [
                        { $project: { image: { $concat: [global.APP_URL, '/public/profile/', '$image'] } } }
                    ]
                }
            },
            {
                $project: {
                    user_name: 1,
                    last_name: 1,
                    company_name: 1,
                    description: 1,
                    location: 1,
                    venue_location: 1,
                    what_we_offer: 1,
                    imageData: 1,
                    website: 1,
                    google_review_link: 1,
                    instagram_handler: 1,
                }
            }
        ])


        // let templateMsg;
        // let findVenue = await CustomTemplateMaster.findOne({ venue_id: venue_id, type: "New Venue" })
        // if (findVenue) {
        //     templateMsg = findVenue.description
        // } else {
        //     let findEvent = await TemplateMaster.findOne({ type: "New Venue" });
        //     templateMsg = findEvent.description
        // }
        // venueData[0].description = templateMsg

        return res.send(formatter.formatResponse(venueData.length > 0 ? venueData[0] : {}, 1, 'list_success', true));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
};

venueController.accessToApproveMember = async (req, res) => {
    const { venue_id, event_id } = req.body;
    try {

        let event = await EventMaster.findOne({ _id: event_id });
        if (event) {
            return res.send(formatter.formatResponse({}, 0, 'permission_denied', false));
        } else {
            return res.send(formatter.formatResponse({}, 4, 'event_not_found', false));
        }

    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
};

// venueController.approvalList = async (req, res) => {
//     const { page = 1, limit = 10, event_id, profile_score } = req.body;
//     try {
//         let checkEvent = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
//         if (!checkEvent || checkEvent == null) {
//             return res.send(formatter.formatResponse({}, 4, 'event_not_found', false));
//         }

//         if (checkEvent.approve_member == 'LDV' /*|| checkEvent.approve_member == 'open'*/) {
//             return res.send(formatter.formatResponse({}, 1, 'permission_denied', true));
//         }

//         let sortByScore = { totalScore: 1 };
//         if (profile_score == 'true') {
//             sortByScore = { totalScore: -1 };
//         }

//         let event_is_start;
//         if (checkEvent) {
//             const is_start = new Date() >= new Date(checkEvent.event_date);
//             checkEvent = checkEvent.toObject();
//             event_is_start = is_start;
//         }

//         // let totalData = await GuestMaster.countDocuments({ event_id: ObjectId(event_id), status: "pending", deleted_at: null })
//         let totalData = await GuestMaster.aggregate([
//             { $match: { event_id: ObjectId(event_id), status: "pending", deleted_at: null } },
//             {
//                 $lookup: {
//                     from: 'user_master',
//                     localField: 'user_id',
//                     foreignField: '_id',
//                     as: 'userDetails',
//                     pipeline: [
//                         { $match: { deleted_at: null, freeze: false } },
//                         {
//                             $project: {
//                                 user_name: 1,
//                                 last_name: 1,
//                                 followers: 1,
//                                 instagram_handler: 1,
//                                 is_instagram_access: 1,
//                                 profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] }
//                             }
//                         },
//                     ]
//                 }
//             },
//             { $unwind: '$userDetails' },
//             {
//                 $lookup: {
//                     from: 'profile_score_master',
//                     localField: 'user_id',
//                     foreignField: 'user_id',
//                     as: 'userScore',
//                 }
//             },
//             { $unwind: '$userScore' },
//             {
//                 $addFields: {
//                     totalScore: {
//                         $sum: [
//                             '$userScore.appearance.score',
//                             '$userScore.followers.score',
//                             '$userScore.engagement.score',
//                         ]
//                     }
//                 }
//             },
//             {
//                 $project: {
//                     guest: 1,
//                     status: 1,
//                     created_at: 1,
//                     userDetails: 1,
//                     userScore: 1,
//                     totalScore: 1
//                 }
//             },
//             { $sort: sortByScore },
//         ])

//         let findGuest = totalData.slice((page - 1) * limit, page * limit);

//         let totalAcceptedCount = 0

//         let guestList = await GuestMaster.find({ event_id: event_id, status: "accepted", deleted_at: null });
//         for (i of guestList) {
//             let guestData = await GuestMaster.findOne({ _id: i._id, status: "accepted", deleted_at: null });
//             if (guestData) {
//                 totalAcceptedCount++
//                 if (guestData.guest.length > 0) {
//                     totalAcceptedCount += guestData.guest.length
//                 }
//             }
//         }




//         let result = {
//             totalRecords: totalData.length,
//             guestList: findGuest,
//             capacity: checkEvent.number_of_guest,
//             totalPendingCount: checkEvent.number_of_guest - totalAcceptedCount,
//             event_is_start: event_is_start
//         }

//         let extraData = { totalRecords: 0 }
//         if (result.totalRecords) {
//             extraData = { totalRecords: result.totalRecords };
//             delete result.totalRecords;
//         }

//         return res.send(formatter.formatResponse(result, 1, 'list_success', true, extraData));
//     } catch (errorCode) {
//         return res.send(formatter.formatResponse({}, 0, errorCode, false));
//     }
// };

venueController.approvalList = async (req, res) => {
    const { page = 1, limit = 10, event_id, profile_score } = req.body;

    try {
        let checkEvent = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null });
        if (!checkEvent) {
            return res.send(formatter.formatResponse({}, 4, 'event_not_found', false));
        }

        if (checkEvent.approve_member === 'LDV') {
            return res.send(formatter.formatResponse({}, 1, 'permission_denied', true));
        }

        let sortByScore = { totalScore: 1 };
        if (profile_score === 'true') {
            sortByScore = { totalScore: -1 };
        }

        let event_is_start = new Date() >= new Date(checkEvent.event_date);
        checkEvent = checkEvent.toObject(); // to access venue_id

        const totalData = await GuestMaster.aggregate([
            { $match: { event_id: ObjectId(event_id), status: "pending", deleted_at: null } },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'user_id',
                    foreignField: '_id',
                    as: 'userDetails',
                    pipeline: [
                        { $match: { deleted_at: null, freeze: false } },
                        {
                            $project: {
                                user_name: 1,
                                last_name: 1,
                                followers: 1,
                                instagram_handler: 1,
                                is_instagram_access: 1,
                                profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] }
                            }
                        },
                    ]
                }
            },
            { $unwind: '$userDetails' },
            {
                $lookup: {
                    from: 'profile_score_master',
                    localField: 'user_id',
                    foreignField: 'user_id',
                    as: 'userScore'
                }
            },
            { $unwind: '$userScore' },
            {
                $addFields: {
                    totalScore: {
                        $sum: [
                            '$userScore.appearance.score',
                            '$userScore.followers.score',
                            '$userScore.engagement.score'
                        ]
                    },
                }
            },
            {
                $project: {
                    guest: 1,
                    status: 1,
                    created_at: 1,
                    userDetails: 1,
                    userScore: 1,
                    totalScore: 1,
                    unfit_profile: 1
                }
            },
            { $sort: sortByScore },
        ]);

        const findGuest = totalData.slice((page - 1) * limit, page * limit);

        for (const element of findGuest) {
            const checkUnfitProfile = await GuestMaster.findOne({ venue_id: checkEvent.venue_id, user_id: element.userDetails._id, score_status: { $in: ["unfit_profile"] }, deleted_at: null });
            const getBlackListMember = await BlackListMemberMaster.findOne({
                venue_id: checkEvent.venue_id,
                user_id: element.userDetails._id,
                deleted_at: null
            });

            element.unfit_profile = checkUnfitProfile ? true : getBlackListMember ? true : false;
        }

        let totalAcceptedCount = 0;
        const guestList = await GuestMaster.find({ event_id: event_id, status: "accepted", deleted_at: null });

        for (const i of guestList) {
            const guestData = await GuestMaster.findOne({ _id: i._id, status: "accepted", deleted_at: null });
            if (guestData) {
                totalAcceptedCount++;
                if (guestData.guest.length > 0) {
                    totalAcceptedCount += guestData.guest.length;
                }
            }
        }

        const result = {
            totalRecords: totalData.length,
            guestList: findGuest,
            capacity: checkEvent.number_of_guest,
            totalPendingCount: checkEvent.number_of_guest - totalAcceptedCount,
            event_is_start: event_is_start
        };

        const extraData = result.totalRecords ? { totalRecords: result.totalRecords } : { totalRecords: 0 };
        if (result.totalRecords) delete result.totalRecords;

        return res.send(formatter.formatResponse(result, 1, 'list_success', true, extraData));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode.toString(), false));
    }
};
venueController.acceptGuest = async (req, res) => {
    const { event_id, guest_id, type } = req.body;
    try {

        let venueDetails = await UserMaster.findOne({ _id: req.user._id })
        if (!venueDetails) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_venue', false))
        }

        let event = await EventMaster.findOne({ _id: event_id, freeze_at: null, deleted_at: null })
        if (!event) {
            return res.send(formatter.formatResponse({}, 4, 'event_not_found', false));
        }
        if (event && event.approve_member == 'LDV') {
            return res.send(formatter.formatResponse({}, 0, 'permission_denied', false))
        }
        if (event.is_full) {
            return res.send(formatter.formatResponse({}, 0, 'event_full', false));
        }

        // let currentAcceptedGuests = await GuestMaster.aggregate([
        //     { $match: { event_id: ObjectId(event_id), status: 'accepted', deleted_at: null } },
        //     { $project: { guestSize: { $add: [1, { $size: '$guest' }] } } },
        //     { $group: { _id: null, total: { $sum: '$guestSize' } } }
        // ]);
        // if (currentAcceptedGuests.length > 0) {
        //     if (currentAcceptedGuests[0].total >= event.number_of_guest) {
        //         return res.send(formatter.formatResponse({}, 0, 'event_full', false))
        //     }
        // }

        // let totalGuest = 0
        // let currentGuest = 0
        // for (i of guest_id) {
        //     let guestData = await GuestMaster.findOne({ _id: i, status: "accepted", deleted_at: null })
        //     let currentguestData = await GuestMaster.findOne({ _id: i, status: "pending", deleted_at: null })
        //     if (currentguestData) {
        //         currentGuest++
        //         if (currentguestData.guest.length > 0) {
        //             currentGuest += currentguestData.guest.length
        //         }
        //     }
        //     if (guestData) {
        //         totalGuest++
        //         if (guestData.guest.length > 0) {
        //             totalGuest += guestData.guest.length
        //         }
        //     }
        // }

        for (const guestId of guest_id) {
            const guestDtl = await GuestMaster.findOne({ _id: ObjectId(guestId) }).populate('user_id', 'device_token');
            if (guestDtl) {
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



                if (overlappingEvents.length > 0) {

                    let overlappingEventIds = overlappingEvents.map(e => e._id);

                    let accpted = await GuestMaster.findOne({ user_id: guestDtl.user_id._id, status: "accepted", event_id: { $in: overlappingEvents } });

                    if (accpted) {
                        let findRejected = await GuestMaster.find({ user_id: guestDtl.user_id._id, event_id: { $in: overlappingEventIds, $ne: accpted.event_id }, status: 'pending' }).populate('user_id', 'device_token');
                        await GuestMaster.updateMany(
                            {
                                user_id: guestDtl.user_id._id,
                                event_id: {
                                    $in: overlappingEventIds,
                                    $ne: accpted.event_id
                                },
                                status: 'pending'
                            },
                            { status: 'rejected', updated_at: new Date() }
                        );
                        await GuestMaster.findOneAndUpdate({ _id: guestId, event_id: event_id }, { status: "rejected" })

                        let msg = `${event.event_name} event is full`;

                        for (let guest of findRejected) {
                            let notifiObj = {
                                receiver_id: guest.user_id._id,
                                event_id: event_id,
                                msg: msg,
                                notiType: 'Event Full',
                            }
                            let pushNotification = true
                            let device_token = guest.user_id.device_token
                            await sendNotification(notifiObj, pushNotification, device_token, msg)

                            // await AdminNotificationMaster.create({
                            //     receiver_id: commonConfig.admin_id,
                            //     sender_id: guest.user_id._id,
                            //     event_id: event_id,
                            //     msg: "cancel by venue",
                            //     notiType: 'Cancel Guest',
                            // })
                        }

                    } else {
                        let findRejected = await GuestMaster.find({ user_id: guestDtl.user_id._id, event_id: { $in: overlappingEventIds }, status: 'pending' }).populate('user_id', 'device_token');

                        await GuestMaster.updateMany(
                            {
                                user_id: guestDtl.user_id._id,
                                event_id: { $in: overlappingEventIds },
                                status: 'pending'
                            },
                            { status: 'rejected', updated_at: new Date() }
                        );


                        let msg1 = `${event.event_name} event is full`;

                        for (let guest of findRejected) {
                            let notifiObj = {
                                receiver_id: guest.user_id._id,
                                event_id: event_id,
                                msg: msg1,
                                notiType: 'Event Full',
                            }
                            let pushNotification = true
                            let device_token = guest.user_id.device_token
                            await sendNotification(notifiObj, pushNotification, device_token, msg)

                            // await AdminNotificationMaster.create({
                            //     receiver_id: commonConfig.admin_id,
                            //     sender_id: guest.user_id._id,
                            //     event_id: event_id,
                            //     msg: "cancel by venue",
                            //     notiType: 'Cancel Guest',
                            // })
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

                        let guestCount = guestDtl.guest.length + 1;

                        if (guestCount > availableSpot) {
                            await EventMaster.findOneAndUpdate({ _id: event_id }, { is_full: true });

                            let remaining = await GuestMaster.find({ event_id: event_id, status: 'pending' }).populate('user_id', 'device_token');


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
                            }

                            await GuestMaster.updateMany({ event_id: event_id, status: 'pending' }, { status: 'rejected' });

                            return res.send(formatter.formatResponse({}, 0, messages.guestsApproved, false));
                        }


                        let qr_code = `${guestDtl._id}_${event_id}_${event.venue_id}`;
                        let encrypted_qr_code = await encryptDecrypt('encrypt', qr_code.toString());


                        let msg = `${messages.you_have_been_accepted} ${event.event_name} event`

                        let notificationObj = {
                            receiver_id: guestDtl.user_id._id,
                            event_id: event_id,
                            qr_code: encrypted_qr_code,
                            is_status: "accept",
                            msg: msg,
                            notiType: messages.accepted_in_event,
                        };

                        let pushNotification = true;
                        let device_token = guestDtl?.user_id.device_token;
                        await sendNotification(notificationObj, pushNotification, device_token, msg);

                        await GuestMaster.findOneAndUpdate({ _id: guestId, event_id: event_id }, { status: "accepted" })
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

                    let guestCount = guestDtl.guest.length + 1;

                    if (guestCount > availableSpot) {
                        await EventMaster.findOneAndUpdate({ _id: event_id }, { is_full: true });

                        let remaining = await GuestMaster.find({ event_id: event_id, status: 'pending' }).populate('user_id', 'device_token');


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
                        }

                        await GuestMaster.updateMany({ event_id: event_id, status: 'pending' }, { status: 'rejected' });

                        return res.send(formatter.formatResponse({}, 0, messages.guestsApproved, false));
                    }


                    let qr_code = `${guestDtl._id}_${event_id}_${event.venue_id}`;
                    let encrypted_qr_code = await encryptDecrypt('encrypt', qr_code.toString());


                    let msg = `${messages.you_have_been_accepted} ${event.event_name} event`

                    let notificationObj = {
                        receiver_id: guestDtl.user_id._id,
                        event_id: event_id,
                        qr_code: encrypted_qr_code,
                        is_status: "accept",
                        msg: msg,
                        notiType: messages.accepted_in_event,
                    };

                    let pushNotification = true;
                    let device_token = guestDtl?.user_id.device_token;
                    await sendNotification(notificationObj, pushNotification, device_token, msg);

                    await GuestMaster.findOneAndUpdate({ _id: guestId, event_id: event_id }, { status: "accepted" })
                }
            }
        }

        // await EventLogMaster.create({
        //     event_id: event_id,
        //     user_id: req.user._id,
        //     status: 'Accept Guest'
        // });

        let remaining = await GuestMaster.find({ event_id: event_id, status: 'pending' }).populate('user_id', 'device_token');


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

            // let notifi = await AdminNotificationMaster.create({
            //     receiver_id: commonConfig.admin_id,
            //     sender_id: guest.user_id._id,
            //     event_id: event_id,
            //     msg: "cancel by venue",
            //     notiType: 'Cancel Guest',
            // })
        }

        await GuestMaster.updateMany({ event_id: event_id, status: 'pending' }, { status: 'rejected' });

        await EventMaster.findOneAndUpdate({ _id: event_id }, { is_full: true });

        // await EventLogMaster.create({
        //     event_id: event_id,
        //     user_id: req.user._id,
        //     status: 'Closed Event'
        // });

        // if (event.number_of_guest >= totalGuest && event.number_of_guest >= currentGuest) {

        // for (const guestId of guest_id) {
        //     const guestDtl = await GuestMaster.findOne({ _id: ObjectId(guestId) });

        //     if (guestDtl) {

        //         const overlappingEvents = await EventMaster.find(
        //             {
        //                 deleted_at: null,
        //                 freeze_at: null,
        //                 _id: { $ne: ObjectId(event_id) },
        //                 $expr: {
        //                     $and: [
        //                         { $gte: ["$start_time", event.start_time] },
        //                         { $lte: ["$end_time", event.end_time] }
        //                     ]
        //                 }
        //             },
        //             { _id: 1, event_name: 1, start_time: 1, end_time: 1 }
        //         );


        //         if (overlappingEvents.length > 0) {
        //             const overlappingEventIds = overlappingEvents.map(e => e._id);
        //             await GuestMaster.updateMany(
        //                 {
        //                     user_id: guestDtl.user_id,
        //                     event_id: { $in: overlappingEventIds },
        //                     status: 'pending'
        //                 },
        //                 { status: 'rejected', updated_at: new Date() }
        //             );
        //         }
        //     }
        // }

        // await GuestMaster.updateMany({ _id: guest_id, deleted_at: null }, { status: "accepted" }, { new: true })

        // await EventMaster.findOneAndUpdate({ _id: event_id }, { is_full: true }, { new: true })

        // for (let ids of guest_id) {

        //     let guestDetails = await GuestMaster.findOne({ _id: ids, deleted_at: null })

        //     if (guestDetails) {

        //         let userDetails = await UserMaster.findOne({ _id: guestDetails.user_id })
        //         let notifiObj = {
        //             receiver_id: guestDetails.user_id,
        //             sender_id: guestDetails.venue_id,
        //             event_id: guestDetails.event_id,
        //             qr_code: guestDetails.qr_code,
        //             msg: `You have been accepted for ${event?.event_name} event`,
        //             notiType: 'Accepted In Event',
        //         }
        //         let pushNotification = true
        //         let device_token = userDetails ? userDetails.device_token : ""
        //         let message = `You have been accepted for ${event?.event_name} event`

        //         await sendNotification(notifiObj, pushNotification, device_token, message)
        //     }
        // }

        // if (type == "close") {

        //     let pendignGuestList = await GuestMaster.find({ event_id: event_id, status: "pending" });
        //     for (let ids of pendignGuestList) {

        //         let guestDetails = await GuestMaster.findOne({ _id: ids, deleted_at: null })

        //         if (guestDetails) {

        //             let userDetails = await UserMaster.findOne({ _id: guestDetails.user_id })
        //             let notifiObj = {
        //                 receiver_id: guestDetails.user_id,
        //                 sender_id: guestDetails.venue_id,
        //                 event_id: guestDetails.event_id,
        //                 qr_code: guestDetails.qr_code,
        //                 msg: `You have been rejected for ${event?.event_name} event`,
        //                 notiType: 'Rejected For The Event',
        //             }
        //             let pushNotification = true
        //             let device_token = userDetails ? userDetails.device_token : ""
        //             let message = `You have been rejected for ${event?.event_name} event`

        //             await sendNotification(notifiObj, pushNotification, device_token, message)
        //         }
        //     }
        //     await GuestMaster.deleteMany({ event_id: event_id, status: "pending" });
        // }
        // } else {
        //     return res.send(formatter.formatResponse({}, 0, 'guest_limit_reached', false));
        // }

        return res.send(formatter.formatResponse({}, 1, 'accept_guest', true));
    } catch (errorCode) {
        console.log("🚀 ~ venueController.acceptGuest= ~ errorCode:", errorCode)
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
};

venueController.acceptGuestList = async (req, res) => {
    const { event_id } = req.body;
    let page = req.body.page || 1;
    let limit = req.body.limit || 10;
    try {
        let checkEvent = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
        if (!checkEvent) {
            return res.send(formatter.formatResponse({}, 4, 'event_not_found', false));
        }

        let event_is_start;
        if (checkEvent) {
            // const is_start = new Date() >= new Date(checkEvent.event_date);
            const is_start = new Date() <= new Date(checkEvent.end_time);
            checkEvent = checkEvent.toObject();
            event_is_start = is_start;
        }

        let skip = (page - 1) * limit
        // let totalData = await GuestMaster.countDocuments({ event_id: event_id, status: "accepted", deleted_at: null })
        let totalData = await GuestMaster.aggregate([
            { $match: { event_id: ObjectId(event_id), status: { $in: ["accepted", "attended", "unattended"] }, deleted_at: null } },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'user_id',
                    foreignField: '_id',
                    as: 'userDetails',
                    pipeline: [
                        { $match: { deleted_at: null, freeze: false } },
                        {
                            $project: {
                                user_name: 1,
                                last_name: 1,
                                followers: 1,
                                instagram_handler: 1,
                                is_instagram_access: 1,
                                profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] }
                            }
                        },
                    ]
                }
            },
            // { $unwind: '$userDetails' },
            { $unwind: { path: '$userDetails', preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: 'profile_score_master',
                    localField: 'user_id',
                    foreignField: 'user_id',
                    as: 'userScore',
                }
            },
            // { $unwind: '$userScore' },
            { $unwind: { path: '$userScore', preserveNullAndEmptyArrays: true } },
            {
                $addFields: {
                    totalScore: {
                        $sum: [
                            '$userScore.appearance.score',
                            '$userScore.followers.score',
                            '$userScore.engagement.score',
                        ]
                    }
                }
            },
            {
                $project: {
                    VIP_guest_name: 1,
                    VIP_guest_email: 1,
                    guest: 1,
                    status: 1,
                    qr_code: 1,
                    created_at: 1,
                    userDetails: 1,
                    totalScore: 1,
                    score_status: 1
                }
            },
            { $sort: { totalScore: -1 } },
        ])

        // let findGuest = totalData.slice((page - 1) * limit, page * limit);
        let findGuest = totalData.slice(skip, skip + limit);

        let result = {
            totalRecords: totalData.length,
            guestList: findGuest,
            event_is_start: event_is_start
        }

        let extraData = { totalRecords: 0 }
        if (result.totalRecords) {
            extraData = { totalRecords: result.totalRecords };
            delete result.totalRecords;
        }

        return res.send(formatter.formatResponse(result, 1, 'list_success', true, extraData));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
};

venueController.attendSingleMember = async (req, res) => {
    const { qr_code, /*type*/ } = req.body;
    try {

        let descryptQRcode = await encryptDecrypt('decrypt', qr_code.toString());
        let split_qr_code = descryptQRcode.split('_')

        let checkQr_code = await GuestMaster.findOne({ user_id: split_qr_code[0], event_id: split_qr_code[1], venue_id: split_qr_code[2], status: "accepted", deleted_at: null })
        if (!checkQr_code) {
            return res.send(formatter.formatResponse({}, 0, 'qr_code_not_found', false));
        }

        checkQr_code.status = 'attended';
        // if (type) checkQr_code.type = type;
        await checkQr_code.save()

        return res.send(formatter.formatResponse(checkQr_code, 1, 'qr_code_match', true));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, 'qr_code_not_found', false));
    }
};

venueController.GuestData = async (req, res) => {
    const { qr_code, event_id } = req.body;
    try {

        let descryptQRcode = await encryptDecrypt('decrypt', qr_code.toString());
        let split_qr_code = descryptQRcode.split('_')

        let alreadyScanCheck = await GuestMaster.findOne({ user_id: split_qr_code[0], event_id: split_qr_code[1], venue_id: split_qr_code[2], status: { $in: ["attended"/*, "unattended"*/] }, deleted_at: null })
        if (alreadyScanCheck) {
            return res.send(formatter.formatResponse({}, 0, 'already_scanned', false));
        }


        let checkQr_code = await GuestMaster.findOne({ user_id: split_qr_code[0], event_id: split_qr_code[1], venue_id: split_qr_code[2], status: { $in: ["accepted", "unattended"] }, deleted_at: null })

        if (!checkQr_code) {
            return res.send(formatter.formatResponse({}, 0, 'qr_code_not_found', false));
        }
        if (event_id.toString() != checkQr_code.event_id.toString()) {
            return res.send(formatter.formatResponse({}, 0, 'qr_code_not_found', false));
        }

        checkQr_code.status = 'attended';
        await checkQr_code.save()
        return res.send(formatter.formatResponse(checkQr_code, 1, 'data_success', true));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, 'qr_code_not_found', false));
    }
};

venueController.attendMember = async (req, res) => {
    const { qr_code, /*type*/ } = req.body;

    try {
        const results = await Promise.allSettled(qr_code.map(async (code) => {
            const decryptedQRcode = await encryptDecrypt('decrypt', code.toString());
            const split_qr_code = decryptedQRcode.split('_');

            const checkQr_code = await GuestMaster.findOne({
                user_id: split_qr_code[0],
                event_id: split_qr_code[1],
                venue_id: split_qr_code[2],
                status: "accepted",
                // type: type,
                deleted_at: null
            });

            if (!checkQr_code) {
                return null;
            }

            checkQr_code.status = 'attended';
            await checkQr_code.save();
            return checkQr_code;
        }));

        const successfulUpdates = results
            .filter(result => result.status === 'fulfilled' && result.value)
            .map(result => result.value);

        if (successfulUpdates.length > 0) {
            return res.send(formatter.formatResponse(successfulUpdates, 1, 'qr_code_match', true));
        } else {
            return res.send(formatter.formatResponse({}, 0, 'no_valid_qr_codes', false));
        }
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode.message || 'An error occurred', false));
    }
};

venueController.attendMemberInEvent = async (req, res) => {
    const { array } = req.body;

    try {
        const updatePromises = array.map(async ({ guest_id, is_mark, score_status }) => {
            const updateResult = await GuestMaster.findOneAndUpdate(
                { _id: guest_id },
                {
                    $set: {
                        status: is_mark == true ? 'attended' : 'unattended',
                        score_status: score_status || [],
                        is_last: "true"
                    },
                }
            );

            const getGuest = await GuestMaster.findOne({ _id: guest_id });

            if (!getGuest) {
                throw new Error("Guest not found");
            }

            const query = {
                sender_id: getGuest.user_id,
                event_id: getGuest.event_id,
            };

            if (score_status.includes("unfit_profile")) {
                await BlackListMemberMaster.create({
                    user_id: getGuest.user_id,
                    event_id: getGuest.event_id,
                });

            } else {
                await BlackListMemberMaster.deleteMany({
                    user_id: getGuest.user_id,
                    event_id: getGuest.event_id,
                });
            }

            if ((score_status.length > 0 && score_status[0] !== "") || is_mark == false) {
                const existingNotification = await AdminNotificationMaster.findOne(query);

                if (!existingNotification) {
                    await AdminNotificationMaster.create({
                        receiver_id: commonConfig.admin_id,
                        sender_id: getGuest.user_id,
                        event_id: getGuest.event_id,
                        msg: "Reviewed by venue",
                        notiType: is_mark == false ? "Unattended" : "Reviewed by venue",
                        is_read: false,
                    });
                }
            } else {
                await AdminNotificationMaster.deleteMany(query);
            }

            return updateResult;
        });

        // Wait for all updates to complete
        const results = await Promise.all(updatePromises);
        return res.send(formatter.formatResponse(results, 1, 'updates_successful', true));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode.message, false));
    }
};

venueController.venueList = async (req, res) => {
    let { page = 1, limit = 10 } = req.body
    try {
        let skip = (page - 1) * limit;

        let totalData = await UserMaster.countDocuments({ deleted_at: null, freeze: false, is_admin_approved: "approved", freeze_at: null, user_type: 'venue' })
        let venue = await UserMaster.find({ deleted_at: null, freeze: false, is_admin_approved: "approved", freeze_at: null, user_type: 'venue' }, { company_name: 1, profile: 1, order: 1 }).skip(skip).limit(limit).sort({ order: 1 });

        let result = {
            totalRecords: totalData,
            venueList: venue,
        }

        let extraData = { totalRecords: 0 }
        if (result.totalRecords) {
            extraData = { totalRecords: result.totalRecords };
            delete result.totalRecords;
        }
        // Wait for all updates to complete
        return res.send(formatter.formatResponse(venue, 1, 'list_success', true, extraData));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode.message, false));
    }
};




module.exports = venueController