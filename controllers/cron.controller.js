const cronController = {}
const EventMaster = require("../models/EventMaster");
const GuestMaster = require("../models/GuestMaster");
const UserMaster = require("../models/UserMaster");
const ConfigMaster = require("../models/ConfigMaster");
const moment = require('moment');
const NotificationMaster = require("../models/NotificationMaster");
const ProfileScoreMaster = require("../models/ProfileScoreMaster");
const sendNotification = require("../utils/sendNotification");
const mongoose = require('mongoose');
const commonConfig = require("../config/common.config");
const EventImageMaster = require("../models/EventImageMaster");
const messages = require('../config/messages')
const { ObjectId } = require('mongodb');
const encryptDecrypt = require("../utils/EncryptDecrypt");
const AdminNotificationMaster = require("../models/AdminNotificationMaster");


cronController.eventStartAfterNotifi = async () => {
    try {
        let currentDateTime = moment.utc();
        let twoHoursBefore = currentDateTime.add(2, 'hours');
        let twoHoursBeforeFormatted = twoHoursBefore.format('YYYY-MM-DDTHH:mm');
        // console.log("twoHoursBeforeFormatted===============:", twoHoursBeforeFormatted);

        let events = await EventMaster.aggregate([
            {
                $match: {
                    deleted_at: null,
                    freeze_at: null,
                    is_last: true,
                    is_full: false,
                    status: "publish"
                }
            },
            {
                $addFields: {
                    formattedEventDate: {
                        $dateToString: { format: "%Y-%m-%dT%H:%M", date: "$event_date", timezone: "UTC" }
                    }
                }
            },
            {
                $match: {
                    formattedEventDate: twoHoursBeforeFormatted
                }
            }
        ]);


        for (let event of events) {
            //=============find how many guest add in this event
            let guestCount = 0
            let guestData = await GuestMaster.find({ event_id: event._id, status: 'accepted', deleted_at: null })
            if (guestData.length > 0) {
                for (let data of guestData) {
                    guestCount++
                    if (data.guest.length > 0) {
                        guestCount += data.guest.length
                    }
                }
            }
            if (guestCount < event.number_of_guest) {
                // console.log(`Event ${event.event_name} is available for booking.`);

                let users = await UserMaster.find({
                    deleted_at: null,
                    freeze: false,
                    freeze_at: null,
                    user_type: "member",
                    is_admin_approved: 'approved',
                    _id: { $nin: await GuestMaster.find({ event_id: event._id, deleted_at: null }).distinct('user_id') }
                });
                for (let user of users) {

                    if (user?.is_general_alert) {
                        let notificationSend = await NotificationMaster.findOne({ receiver_id: user._id, sender_id: event.venue_id, event_id: event._id, notiType: 'We Still Have Spaces' });
                        if (!notificationSend) {
                            // let userDetails = await UserMaster.findOne({ _id: user._id })
                            let notifiObj = {
                                receiver_id: user._id,
                                sender_id: event.venue_id,
                                event_id: event._id,
                                msg: `Event ${event.event_name} is available for booking`,
                                notiType: `We Still Have Spaces`
                            }
                            let pushNotification = true
                            let device_token = user ? user.device_token : ""
                            let message = `Event ${event.event_name} is available for booking`

                            await sendNotification(notifiObj, pushNotification, device_token, message)
                        }
                    }
                }
            } else {
                console.log(`Event ${event.event_name} is full.`);
            }
        }
    } catch (error) {
        console.error("Error in eventStartBeforeTwoHoursMessage:", error);
    }
}


cronController.reviewNotifi = async () => {
    try {
        let currentDateTime = moment.utc();
        let twoHoursBefore = currentDateTime.subtract(1 / 2, 'hours');
        // let twoHoursBefore = currentDateTime.subtract(1, 'minute');

        let oneHoursBeforeFormatted = twoHoursBefore.format('YYYY-MM-DDTHH:mm');

        let events = await EventMaster.aggregate([
            {
                $match: {
                    deleted_at: null,
                    freeze_at: null,
                    status: "publish"
                }
            },
            {
                $addFields: {
                    formattedEventEndDate: {
                        $dateToString: { format: "%Y-%m-%dT%H:%M", date: "$end_time", timezone: "UTC" }
                    }
                }
            },
            {
                $match: {
                    formattedEventEndDate: oneHoursBeforeFormatted
                }
            }
        ]);

        for (let event of events) {
            let attendedUsers = await GuestMaster.find({ event_id: event._id, status: "attended", deleted_at: null });

            if (attendedUsers.length > 0) {

                for (let guestData of attendedUsers) {
                    let user = await UserMaster.findOne({ _id: guestData.user_id }, { device_token: 1 })
                    let notifiObj = {
                        receiver_id: guestData.user_id,
                        sender_id: event.venue_id,
                        event_id: event._id,
                        msg: `We hope you enjoyed the ${event.event_name} event. Please leave a review!`,
                        notiType: `Review`
                    }
                    let pushNotification = true
                    let device_token = user ? user.device_token : ""
                    let message = `We hope you enjoyed the ${event.event_name} event. Please leave a review!`

                    await sendNotification(notifiObj, pushNotification, device_token, message)

                    let unReadCount = await NotificationMaster.countDocuments({ receiver_id: guestData.user_id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });
                    let generalCount = await NotificationMaster.countDocuments({ receiver_id: guestData.user_id, is_read: 'false', notiType: { $in: ["We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });
                    let personalCount = await NotificationMaster.countDocuments({ receiver_id: guestData.user_id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event", "We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });

                    global.io.to(user._id.toString()).emit('setNotifiCount', { resData: { unReadCount, generalCount, personalCount } });

                }
            } else {
                console.log(`reviewNotifi :: No attended users found for event ${event.event_name}.`);
            }
        }
    } catch (error) {
        console.error("Error in reviewNotifi:", error);
    }
}

cronController.autoSelectMember = async () => {
    try {
        let config = await ConfigMaster.findOne()

        if (config) {
            let currentData = moment().format("YYYY-MM-DD");
            let targetDate = moment().utc().add(config.auto_approve_day, 'days').format("YYYY-MM-DD");

            let baseMatchCriteria = {
                deleted_at: null,
                freeze_at: null,
                status: "publish",
                is_full: false
            };

            if (config.auto_select_member == false) {
                baseMatchCriteria = {
                    deleted_at: null,
                    freeze_at: null,
                    status: "publish",
                    auto_select_member: true,
                    is_full: false
                };
            }

            let events = await EventMaster.aggregate([
                {
                    $match: baseMatchCriteria
                },
                {
                    $addFields: {
                        formattedEventDate: {
                            $dateToString: { format: "%Y-%m-%d", date: "$event_date", timezone: "UTC" }
                        }
                    }
                },
                {
                    $match: {
                        formattedEventDate: {
                            $gte: currentData,
                            $lte: targetDate
                        }
                    }
                }
                // {
                //     $match: {
                //         formattedEventDate: targetDate
                //     }
                // }
            ]);



            for (let event of events) {

                let totalSpots = event.number_of_guest;

                let acceptedSpots = await GuestMaster.aggregate([
                    { $match: { event_id: mongoose.Types.ObjectId(event._id), status: 'accepted' } },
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

                let currentAcceptedCount = 0;
                if (acceptedSpots.length > 0) {
                    currentAcceptedCount = acceptedSpots[0].total ? acceptedSpots[0].total : 0
                } else {
                    currentAcceptedCount = 0
                }


                let availableSpots = totalSpots - currentAcceptedCount;

                // // console.log("availableSpots====="+availableSpots);

                if (availableSpots > 0) {

                    let pendingGuests = await GuestMaster.aggregate([
                        { $match: { event_id: ObjectId(event._id), status: 'pending' } },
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
                                        { $ifNull: [{ $arrayElemAt: ['$profile_score.appearance.score', 0] }, 0] },
                                        { $ifNull: [{ $arrayElemAt: ['$profile_score.followers.score', 0] }, 0] },
                                        { $ifNull: [{ $arrayElemAt: ['$profile_score.engagement.score', 0] }, 0] },
                                    ]
                                },
                                total_guest_count: {
                                    $add: [1, { $size: '$guest' }] // Count the main guest + additional guests
                                }
                            }
                        },
                        { $sort: { profile_score: -1 } } // Sort by highest profile score
                    ]);

                    for (const guestId of pendingGuests) {
                        const guestDtl = await GuestMaster.findOne({ _id: ObjectId(guestId._id) }).populate('user_id', 'device_token');
                        if (guestDtl) {
                            const parsedStartTime = new Date(event.start_time);
                            const parsedEndTime = new Date(event.end_time);

                            let overlappingEvents = await EventMaster.find(
                                {
                                    deleted_at: null,
                                    freeze_at: null,
                                    _id: { $ne: ObjectId(guestDtl.event_id) },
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

                                    // await GuestMaster.findOneAndUpdate({ _id: guestId, event_id: event_id }, { status: "rejected" })

                                    let msg = `${event.event_name} event is full`;

                                    for (let guest of findRejected) {
                                        let notifiObj = {
                                            receiver_id: guest.user_id._id,
                                            event_id: event._id,
                                            msg: msg,
                                            notiType: 'Event Full',
                                        }
                                        let pushNotification = true
                                        let device_token = guest.user_id.device_token
                                        await sendNotification(notifiObj, pushNotification, device_token, msg)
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
                                            event_id: event._id,
                                            msg: msg1,
                                            notiType: 'Event Full',
                                        }
                                        let pushNotification = true
                                        let device_token = guest.user_id.device_token
                                        await sendNotification(notifiObj, pushNotification, device_token, msg)
                                    }


                                    let currentAcceptedGuests = await GuestMaster.aggregate([
                                        { $match: { event_id: ObjectId(event._id), status: 'accepted', deleted_at: null } },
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
                                        await EventMaster.findOneAndUpdate({ _id: event._id }, { is_full: true });

                                        let remaining = await GuestMaster.find({ event_id: event._id, status: 'pending' }).populate('user_id', 'device_token');


                                        let msg = `${event.event_name} event is full`;

                                        for (let guest of remaining) {
                                            let notifiObj = {
                                                receiver_id: guest.user_id._id,
                                                event_id: event._id,
                                                msg: msg,
                                                notiType: 'Event Full',
                                            }
                                            let pushNotification = true
                                            let device_token = guest.user_id.device_token
                                            await sendNotification(notifiObj, pushNotification, device_token, msg)
                                        }

                                        await GuestMaster.updateMany({ event_id: event._id, status: 'pending' }, { status: 'rejected' });

                                        continue;
                                        // return
                                    }


                                    let qr_code = `${guestDtl._id}_${event._id}_${event.venue_id}`;
                                    let encrypted_qr_code = await encryptDecrypt('encrypt', qr_code.toString());


                                    let msg = `${messages.you_have_been_accepted} ${event.event_name} event`

                                    let notificationObj = {
                                        receiver_id: guestDtl.user_id._id,
                                        event_id: event._id,
                                        qr_code: encrypted_qr_code,
                                        is_status: "accept",
                                        msg: msg,
                                        notiType: messages.accepted_in_event,
                                    };

                                    let pushNotification = true;
                                    let device_token = guestDtl?.user_id._id;
                                    await sendNotification(notificationObj, pushNotification, device_token, msg);

                                    await GuestMaster.findOneAndUpdate({ _id: guestId, event_id: event._id }, { status: "accepted" })
                                }

                            } else {
                                let currentAcceptedGuests = await GuestMaster.aggregate([
                                    { $match: { event_id: ObjectId(event._id), status: 'accepted', deleted_at: null } },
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
                                    await EventMaster.findOneAndUpdate({ _id: event._id }, { is_full: true });

                                    let remaining = await GuestMaster.find({ event_id: event._id, status: 'pending' }).populate('user_id', 'device_token');


                                    let msg = `${event.event_name} event is full`;

                                    for (let guest of remaining) {
                                        let notifiObj = {
                                            receiver_id: guest.user_id._id,
                                            event_id: event._id,
                                            msg: msg,
                                            notiType: 'Event Full',
                                        }
                                        let pushNotification = true
                                        let device_token = guest.user_id.device_token
                                        await sendNotification(notifiObj, pushNotification, device_token, msg)
                                    }

                                    await GuestMaster.updateMany({ event_id: event._id, status: 'pending' }, { status: 'rejected' });

                                    // return
                                }


                                let qr_code = `${guestDtl._id}_${event._id}_${event.venue_id}`;
                                let encrypted_qr_code = await encryptDecrypt('encrypt', qr_code.toString());


                                let msg = `${messages.you_have_been_accepted} ${event.event_name} event`

                                let notificationObj = {
                                    receiver_id: guestDtl.user_id._id,
                                    event_id: event._id,
                                    qr_code: encrypted_qr_code,
                                    is_status: "accept",
                                    msg: msg,
                                    notiType: messages.accepted_in_event,
                                };

                                let pushNotification = true;
                                let device_token = guestDtl?.user_id._id;
                                await sendNotification(notificationObj, pushNotification, device_token, msg);

                                await GuestMaster.findOneAndUpdate({ _id: guestId, event_id: event._id }, { status: "accepted" })
                            }
                        }
                    }

                    //     let acceptedGuestIds = [];
                    //     let totalCount = 0;

                    //     for (let guest of pendingGuests) {
                    //         // Check if the current guest can be accommodated within available spots
                    //         if (guest.total_guest_count <= availableSpots) {
                    //             totalCount += guest.total_guest_count;

                    //             if (totalCount > availableSpots) {
                    //                 break;
                    //             }

                    //             acceptedGuestIds.push(guest._id);
                    //         }
                    //     }

                    //     if (acceptedGuestIds.length > 0) {
                    //         await GuestMaster.updateMany(
                    //             { _id: { $in: acceptedGuestIds } },
                    //             { $set: { status: 'accepted' } }
                    //         );

                    //         for (let ids of guest_id) {

                    //             let guestDetails = await GuestMaster.findOne({ _id: ids, deleted_at: null }).populate('event_id', 'event_name')


                    //             if (guestDetails) {

                    //                 let msg = `${messages.you_have_been_accepted} ${guestDetails?.event_id?.event_name} event`

                    //                 let userDetails = await UserMaster.findOne({ _id: guestDetails.user_id })
                    //                 let notifiObj = {
                    //                     receiver_id: guestDetails.user_id,
                    //                     sender_id: guestDetails.venue_id,
                    //                     event_id: guestDetails.event_id,
                    //                     qr_code: guestDetails.qr_code,
                    //                     msg: msg,
                    //                     notiType: messages.accepted_in_event,
                    //                 }
                    //                 let pushNotification = true
                    //                 let device_token = userDetails ? userDetails.device_token : ""
                    //                 let message = msg

                    //                 await sendNotification(notifiObj, pushNotification, device_token, message)
                    //             }

                    //         }


                    //     }
                }
            }
        }



        // console.log('Successfully processed event registrations.');
    } catch (error) {
        console.error('Error processing event registrations:', error);
    }
};
// cronController.autoSelectMember = async () => {
//     try {
//         let config = await ConfigMaster.findOne()

//         if (config) {
//             let targetDate = moment().utc().add(config.auto_approve_day, 'days').format("YYYY-MM-DD");

//             let baseMatchCriteria = {
//                 deleted_at: null,
//                 freeze_at: null,
//                 status: "publish",
//                 is_full: 'false'
//             };

//             if (config.auto_select_member == false) {
//                 baseMatchCriteria = {
//                     deleted_at: null,
//                     freeze_at: null,
//                     status: "publish",
//                     auto_select_member: true,
//                     is_full: 'false'
//                 };
//             }

//             let events = await EventMaster.aggregate([
//                 {
//                     $match: baseMatchCriteria
//                 },
//                 {
//                     $addFields: {
//                         formattedEventDate: {
//                             $dateToString: { format: "%Y-%m-%d", date: "$event_date", timezone: "UTC" }
//                         }
//                     }
//                 },
//                 {
//                     $match: {
//                         formattedEventDate: targetDate
//                     }
//                 }
//             ]);

//             for (let event of events) {
//                 let totalSpots = event.number_of_guest;

//                 let acceptedSpots = await GuestMaster.aggregate([
//                     { $match: { event_id: mongoose.Types.ObjectId(event._id), status: 'accepted' } },
//                     {
//                         $project: {
//                             guestSize: {
//                                 $cond: {
//                                     if: { $gt: [{ $size: '$guest' }, 0] },
//                                     then: { $add: [1, { $size: '$guest' }] }, // Main guest + additional guests
//                                     else: 1 // Only main guest
//                                 }
//                             }
//                         }
//                     },
//                     { $group: { _id: null, total: { $sum: '$guestSize' } } }
//                 ]);

//                 let currentAcceptedCount = 0;
//                 if (acceptedSpots.length > 0) {
//                     currentAcceptedCount = acceptedSpots[0].total ? acceptedSpots[0].total : 0
//                 } else {
//                     currentAcceptedCount = 0
//                 }


//                 let availableSpots = totalSpots - currentAcceptedCount;

//                 // console.log("availableSpots====="+availableSpots);

//                 if (availableSpots > 0) {
//                     let pendingGuests = await GuestMaster.aggregate([
//                         { $match: { event_id: event._id, status: 'pending' } },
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
//                                         { $ifNull: [{ $arrayElemAt: ['$profile_score.appearance', 0] }, 0] },
//                                         { $ifNull: [{ $arrayElemAt: ['$profile_score.followers', 0] }, 0] },
//                                         { $ifNull: [{ $arrayElemAt: ['$profile_score.engagement', 0] }, 0] },
//                                     ]
//                                 },
//                                 total_guest_count: {
//                                     $add: [1, { $size: '$guest' }] // Count the main guest + additional guests
//                                 }
//                             }
//                         },
//                         { $sort: { profile_score: -1 } } // Sort by highest profile score
//                     ]);

//                     let acceptedGuestIds = [];
//                     let totalCount = 0;

//                     for (let guest of pendingGuests) {
//                         // Check if the current guest can be accommodated within available spots
//                         if (guest.total_guest_count <= availableSpots) {
//                             totalCount += guest.total_guest_count;

//                             if (totalCount > availableSpots) {
//                                 break;
//                             }

//                             acceptedGuestIds.push(guest._id);
//                         }
//                     }

//                     if (acceptedGuestIds.length > 0) {
//                         await GuestMaster.updateMany(
//                             { _id: { $in: acceptedGuestIds } },
//                             { $set: { status: 'accepted' } }
//                         );

//                         for (let ids of guest_id) {

//                             let guestDetails = await GuestMaster.findOne({ _id: ids, deleted_at: null }).populate('event_id', 'event_name')


//                             if (guestDetails) {

//                                 let msg = `${messages.you_have_been_accepted} ${guestDetails?.event_id?.event_name} event`

//                                 let userDetails = await UserMaster.findOne({ _id: guestDetails.user_id })
//                                 let notifiObj = {
//                                     receiver_id: guestDetails.user_id,
//                                     sender_id: guestDetails.venue_id,
//                                     event_id: guestDetails.event_id,
//                                     qr_code: guestDetails.qr_code,
//                                     msg: msg,
//                                     notiType: messages.accepted_in_event,
//                                 }
//                                 let pushNotification = true
//                                 let device_token = userDetails ? userDetails.device_token : ""
//                                 let message = msg

//                                 await sendNotification(notifiObj, pushNotification, device_token, message)
//                             }

//                         }


//                     }
//                 }
//             }
//         }



//         // console.log('Successfully processed event registrations.');
//     } catch (error) {
//         console.error('Error processing event registrations:', error);
//     }
// };

// cronController.checkRecurringEvents = async () => {
//     try {
//         console.log("Running recurring event check...");

//         console.log(moment().utc().toISOString())
//         let pastEvents = await EventMaster.find({
//             deleted_at: null,
//             freeze_at: null,
//             reoccurrence: { $nin: ['None', 'Monthly'] },
//             is_last: true,
//             status: "publish",
//             event_date: { $lt: moment().utc().toISOString() }
//         });
//         for (let event of pastEvents) {
//             if (moment(event.until).isAfter(moment().utc())) {
//                 let intervalDays = event.interval || 1;
//                 let newEventDate;

//                 switch (event.reoccurrence) {
//                     case 'Daily':
//                         newEventDate = moment.utc(event.event_date).add(intervalDays, 'days').toISOString();
//                         break;
//                     case 'Weekly':
//                         newEventDate = moment.utc(event.event_date).add(intervalDays * 7, 'days').toISOString();
//                         break;
//                     default:
//                         continue;
//                 }

//                 let update = await EventMaster.findOneAndUpdate({ _id: event._id }, { $set: { is_last: false } }, { new: true });

//                 delete event._doc._id;

//                 let newEvent = new EventMaster({
//                     ...event.toObject(),
//                     event_date: newEventDate,
//                     created_at: new Date(),
//                     updated_at: new Date(),
//                     is_last: true
//                 });
//                 await newEvent.save()


//                 if (update) {
//                     await EventImageMaster.updateMany({ event_id: update._id }, { event_id: newEvent._id }, { new: true })
//                 }


//                 let users = await UserMaster.find({
//                     deleted_at: null,
//                     freeze: false,
//                     user_type: "member",
//                     is_admin_approved: 'approved',
//                 });
//                 for (let user of users) {
//                     let notifiObj = {
//                         receiver_id: user._id,
//                         sender_id: newEvent.venue_id,
//                         event_id: newEvent._id,
//                         msg: `${newEvent.event_name} event organize`,
//                         notiType: `New Event`
//                     }
//                     let pushNotification = true
//                     let device_token = user ? user.device_token : ""
//                     let message = `${newEvent.event_name} event organize`

//                     await sendNotification(notifiObj, pushNotification, device_token, message)
//                 }

//                 console.log(`Recurring event created for ${event.event_name} with new date: ${newEventDate}`);
//             }
//         }


//         // console.log("Recurring event check completed.");
//     } catch (error) {
//         console.error("Error processing recurring events:", error);
//     }
// };

cronController.checkRecurringEvents = async () => {
    try {
        console.log("Running recurring event check...");

        let currentDate = moment().utc();
        console.log(currentDate.toISOString());

        let pastEvents = await EventMaster.find({
            deleted_at: null,
            freeze_at: null,
            reoccurrence: { $nin: ['None', 'Monthly'] },
            is_last: true,
            status: "publish",
            event_date: { $lt: currentDate.toISOString() }
        });

        for (let event of pastEvents) {
            if (moment(event.until).isAfter(currentDate)) {
                let newEventDate;
                let newStartTime;
                let newEndTime;

                switch (event.reoccurrence) {
                    case 'Daily':
                        newEventDate = moment.utc(event.event_date).add(Number(event.interval) || 1, 'days').toISOString();
                        newStartTime = moment.utc(event.start_time).add(Number(event.interval) || 1, 'days').toISOString();
                        newEndTime = moment.utc(event.end_time).add(Number(event.interval) || 1, 'days').toISOString();
                        break;

                    case 'Weekly':
                        let onDays = Number(event.on_days);
                        let today = currentDate.day();
                        let daysToAdd = (onDays - today + 7) % 7;

                        if (daysToAdd === 0) {
                            daysToAdd = 7;
                        }

                        newEventDate = moment(currentDate).add(daysToAdd, 'days');

                        const eventMomentDate = moment.utc(event.event_date);
                        const isSameWeek = eventMomentDate.isSame(newEventDate, 'week');

                        if (isSameWeek) {
                            newEventDate.add(7, 'days');
                        }


                        newEventDate = newEventDate.toISOString();
                        break;

                    default:
                        continue;
                }

                let update = await EventMaster.findOneAndUpdate({ _id: event._id }, { $set: { is_last: false } }, { new: true });

                delete event._doc._id;

                let newEvent = new EventMaster({
                    ...event.toObject(),
                    event_date: newEventDate,
                    start_time: newStartTime,
                    end_time: newEndTime,
                    created_at: new Date(),
                    updated_at: new Date(),
                    is_last: true
                });

                await newEvent.save();

                if (update) {
                    await EventImageMaster.updateMany({ event_id: update._id }, { event_id: newEvent._id }, { new: true });
                }

                let users = await UserMaster.find({
                    deleted_at: null,
                    freeze: false,
                    user_type: "member",
                    is_admin_approved: 'approved',
                });

                // for (let user of users) {
                //     let notifiObj = {
                //         receiver_id: user._id,
                //         sender_id: newEvent.venue_id,
                //         event_id: newEvent._id,
                //         msg: `${newEvent.event_name} event organized`,
                //         notiType: `New Event`
                //     };

                //     let pushNotification = true;
                //     let device_token = user ? user.device_token : "";
                //     let message = `${newEvent.event_name} event organized`;

                //     await sendNotification(notifiObj, pushNotification, device_token, message);
                // }

                console.log(`Recurring event created for ${event.event_name} with new date: ${newEventDate}`);
            }
        }
    } catch (error) {
        console.error("Error processing recurring events:", error);
    }
};

cronController.checkMonthlyRecurringEvents = async () => {
    try {
        console.log("Monthly Running recurring event check...");

        let pastEvents = await EventMaster.find({
            deleted_at: null,
            freeze_at: null,
            reoccurrence: 'Monthly',
            is_last: true,
            status: "publish",
            date_of_month: { $lt: moment().utc().toISOString() }
        });

        for (let event of pastEvents) {
            if (moment(event.until).isAfter(moment().utc())) {
                let intervalDays = Number(event.interval) || 1;
                let newEventDate;
                let newStartTime;
                let newEndTime;
                let newDateOfMonth;

                if (event.reoccurrence === 'Monthly') {
                    newEventDate = moment.utc(event.event_date).add(intervalDays, 'months').toISOString();
                    newStartTime = moment.utc(event.start_time).add(intervalDays, 'months').toISOString();
                    newEndTime = moment.utc(event.end_time).add(intervalDays, 'months').toISOString();
                    newDateOfMonth = moment.utc(event.date_of_month).add(intervalDays, 'months').toISOString();
                } else {
                    continue;
                }

                let update = await EventMaster.findOneAndUpdate({ _id: event._id }, { $set: { is_last: false } });

                delete event._doc._id;

                let newEvent = new EventMaster({
                    ...event.toObject(),
                    event_date: newEventDate,
                    start_time: newStartTime,
                    end_time: newEndTime,
                    date_of_month: newDateOfMonth,
                    created_at: new Date(),
                    updated_at: new Date(),
                    is_last: true
                });
                await newEvent.save()


                if (update) {
                    await EventImageMaster.updateMany({ event_id: update._id }, { event_id: newEvent._id }, { new: true })
                }


                let users = await UserMaster.find({
                    deleted_at: null,
                    freeze: false,
                    user_type: "member",
                    is_admin_approved: 'approved',
                });
                // for (let user of users) {
                //     let notifiObj = {
                //         receiver_id: user._id,
                //         sender_id: newEvent.venue_id,
                //         event_id: newEvent._id,
                //         msg: `${newEvent.event_name} event organize`,
                //         notiType: `New Event`
                //     }
                //     let pushNotification = true
                //     let device_token = user ? user.device_token : ""
                //     let message = `${newEvent.event_name} event organize`

                //     await sendNotification(notifiObj, pushNotification, device_token, message)
                // }

                // console.log(`Monthly======>>>>>> : recurring event created for ${event.event_name} with new date: ${newEventDate}`);
            }
        }


        console.log("Monthly recurring event check completed.");
    } catch (error) {
        console.error("Error processing recurring events:", error);
    }
};

// nagative value convert in positive value
cronController.nagativeNumConvertZero = async () => {
    try {
        let profileScores = await ProfileScoreMaster.find({});

        for (let profile of profileScores) {
            let updateRequired = false;

            if (profile.appearance.score < 0) {
                profile.appearance.score = 0;
                updateRequired = true;
            }
            if (profile.engagement.score < 0) {
                profile.engagement.score = 0;
                updateRequired = true;
            }
            if (profile.followers.score < 0) {
                profile.followers.score = 0;
                updateRequired = true;
            }

            if (updateRequired) {
                await ProfileScoreMaster.updateOne(
                    { _id: profile._id },
                    {
                        $set: {
                            "appearance.score": profile.appearance.score,
                            "engagement.score": profile.engagement.score,
                            "followers.score": profile.followers.score
                        }
                    }
                );
            }
        }

        // console.log("Negative scores converted to zero successfully.");
    } catch (error) {
        console.error("Error processing recurring events:", error);
    }
};

// cronController.profileScoreUpdate = async () => {
//     try {

//         let guests = await GuestMaster.find({ is_last: 'true', status: { $ne: "pending" } }).populate('venue_id', 'is_profile_score_update');
//         for (let guest of guests) {
//             let scoreChange = 0;

//             if (guest.venue_id.is_profile_score_update == true) {
//                 if (guest.status == "attended") {

//                     guest.score_status.forEach((status) => {
//                         if (status === "late") scoreChange -= 2;
//                         else if (status === "left_early") scoreChange -= 2;
//                         else if (status === "bad_behavior") scoreChange -= 3;
//                         else if (status === "model_guest") scoreChange += 4;
//                     });

//                     if (scoreChange !== 0) {
//                         const userProfile = await ProfileScoreMaster.findOne(
//                             { user_id: guest.user_id },
//                             { "engagement.score": 1 }
//                         );

//                         if (userProfile && userProfile.engagement.score > 0) {
//                             await ProfileScoreMaster.updateOne({ user_id: guest.user_id }, { $inc: { "engagement.score": scoreChange } });

//                             await GuestMaster.findOneAndUpdate({ _id: guest._id }, { is_last: 'false' }, { new: true })
//                             // console.log(`Processed guest ${guest.user_id}: Score change ${scoreChange}`);
//                         } else {
//                             // console.log(`Guest ${guest.user_id} not updated because engagement score is 0 or does not exist.`);
//                         }
//                     }
//                 }
//                 else if (guest.status == "unattended") {

//                     guest.score_status.forEach((status) => {
//                         if (status === "late") scoreChange -= 2;
//                         else if (status === "left_early") scoreChange -= 2;
//                         else if (status === "bad_behavior") scoreChange -= 3;
//                         else if (status === "model_guest") scoreChange += 4;
//                     });

//                     if (scoreChange !== 0) {
//                         // if (scoreChange > 0) {
//                         const userProfile = await ProfileScoreMaster.findOne(
//                             { user_id: guest.user_id },
//                             { "engagement.score": 1 }
//                         );

//                         if (userProfile && userProfile.engagement.score > 0) {
//                             await ProfileScoreMaster.updateOne({ user_id: guest.user_id }, { $inc: { "engagement.score": scoreChange } });

//                             await GuestMaster.findOneAndUpdate({ _id: guest._id }, { is_last: 'false' }, { new: true })
//                             // console.log(`Processed guest ${guest.user_id}: Score change ${scoreChange}`);
//                         } else {
//                             // console.log(`Guest ${guest.user_id} not updated because engagement score is 0 or does not exist.`);
//                         }
//                     } else {
//                         await ProfileScoreMaster.updateOne({ user_id: guest.user_id }, { $inc: { "engagement.score": -3 } });

//                         await GuestMaster.findOneAndUpdate({ _id: guest._id }, { is_last: 'false' }, { new: true })
//                     }
//                 }
//                 else if (guest.status == "accepted") {
//                     await ProfileScoreMaster.updateOne({ user_id: guest.user_id }, { $inc: { "engagement.score": -3 } });

//                     await GuestMaster.findOneAndUpdate({ _id: guest._id }, { is_last: 'false' }, { new: true })
//                 }
//             }
//         }
//     } catch (error) {
//         console.error("Error processing recurring events:", error);
//     }
// };

// cronController.profileScoreUpdate = async () => {
//     try {
//         let guests = await GuestMaster.find({ is_last: 'true', status: { $ne: "pending" } }).populate('venue_id', 'is_profile_score_update');
//         for (let guest of guests) {
//             // console.log("🚀 ~ cronController.profileScoreUpdate= ~ guest:", guest)
//             let scoreChange = 0;

//             if (guest.venue_id.is_profile_score_update == true) {
//                 console.log("🚀 ~ cronController.profileScoreUpdate= ~ guest:", guest)
//                 console.log("🚀 ~ guest.score_status.forEach ~ guest.score_status:", guest.score_status)
//                 guest.score_status.forEach((status) => {
//                     if (status === "late") scoreChange -= 2;
//                     else if (status === "left_early") scoreChange -= 2;
//                     else if (status === "bad_behavior") scoreChange -= 3;
//                     else if (status === "model_guest") scoreChange += 4;
//                 });

//                 const userProfile = await ProfileScoreMaster.findOne(
//                     { user_id: guest.user_id },
//                     { "engagement.score": 1 }
//                 );

//                 if (guest.score_status.includes("model_guest") || userProfile && userProfile.engagement.score > 0) {
//                     const currentScore = userProfile.engagement.score || 0;

//                     // if (scoreChange > 0 || (scoreChange < 0 && currentScore > 0)) {
//                     if (scoreChange > 0) {
//                         const adjustedScoreChange = scoreChange < 0 && currentScore + scoreChange < 0
//                             ? -currentScore
//                             : scoreChange;

//                         let update = await ProfileScoreMaster.findOneAndUpdate(
//                             { user_id: guest.user_id },
//                             { $inc: { "engagement.score": adjustedScoreChange } }
//                         );
//                         console.log("🚀 ~ cronController.profileScoreUpdate= ~ update:", update)

//                     } else {
//                         let update = await ProfileScoreMaster.findOneAndUpdate(
//                             { user_id: guest.user_id },
//                             { $inc: { "engagement.score": -3 } }
//                         );
//                         console.log("🚀 ~ update:", update)
//                     }
//                     await GuestMaster.findOneAndUpdate({ _id: guest._id }, { is_last: 'false' }, { new: true });
//                 } else {
//                     await GuestMaster.findOneAndUpdate({ _id: guest._id }, { is_last: 'false' }, { new: true });
//                 }

//                 // Handle specific statuses
//                 if (guest.status === "accepted") {
//                     const userProfile = await ProfileScoreMaster.findOne(
//                         { user_id: guest.user_id },
//                         { "engagement.score": 1 }
//                     );

//                     if (userProfile) {
//                         const currentScore = userProfile.engagement.score || 0;

//                         if (currentScore > 0) {
//                             let update = await ProfileScoreMaster.findOneAndUpdate(
//                                 { user_id: guest.user_id },
//                                 { $inc: { "engagement.score": -3 } }
//                             );
//                             console.log("🚀 ~ cronController.profileScoreUpdate= ~ update in accep[ted]:==========", update)

//                             await GuestMaster.findOneAndUpdate(
//                                 { _id: guest._id },
//                                 { is_last: 'false' },
//                                 { new: true }
//                             );
//                         }
//                     }
//                 }
//             }
//         }
//     } catch (error) {
//         console.error("Error processing recurring events:", error);
//     }
// };

cronController.profileScoreUpdate = async () => {
    try {
        let guests = await GuestMaster.find({ is_last: 'true', status: { $ne: "pending" } }).populate('venue_id', 'is_profile_score_update');

        for (let guest of guests) {
            let scoreChange = 0;

            if (guest.venue_id.is_profile_score_update === true) {
                guest.score_status.forEach((status) => {
                    if (status === "late") scoreChange -= 2;
                    else if (status === "left_early") scoreChange -= 2;
                    else if (status === "bad_behavior") scoreChange -= 3;
                    else if (status === "model_guest") scoreChange += 4;
                });

                const userProfile = await ProfileScoreMaster.findOne(
                    { user_id: guest.user_id },
                    { "engagement.score": 1 }
                );

                if (userProfile) {
                    let currentScore = userProfile.engagement.score || 0;

                    // Ensure the score is between 0 and 40
                    if (scoreChange != 0) {
                        if (scoreChange > 0 && currentScore < 40) {
                            const adjustedScoreChange = Math.min(scoreChange, 40 - currentScore);

                            await ProfileScoreMaster.findOneAndUpdate(
                                { user_id: guest.user_id },
                                { $inc: { "engagement.score": adjustedScoreChange } }
                            );
                        } else if (scoreChange < 0 && currentScore > 0) {
                            const adjustedScoreChange = Math.min(scoreChange, 40 - currentScore);

                            await ProfileScoreMaster.findOneAndUpdate(
                                { user_id: guest.user_id },
                                { $inc: { "engagement.score": adjustedScoreChange } }
                            );

                        }
                    } else if (scoreChange != 0) {

                        if (scoreChange > 0 && currentScore < 40) {
                            const adjustedScoreChange = Math.max(scoreChange, 40 - currentScore);

                            await ProfileScoreMaster.findOneAndUpdate(
                                { user_id: guest.user_id },
                                { $inc: { "engagement.score": adjustedScoreChange } }
                            );
                        } else if (scoreChange < 0 && currentScore > 0) {
                            const adjustedScoreChange = Math.max(scoreChange, 40 - currentScore);

                            await ProfileScoreMaster.findOneAndUpdate(
                                { user_id: guest.user_id },
                                { $inc: { "engagement.score": adjustedScoreChange } }
                            );
                        }
                    } else if (scoreChange == 0) {
                        await ProfileScoreMaster.findOneAndUpdate(
                            { user_id: guest.user_id },
                            { $inc: { "engagement.score": -3 } }
                        );
                    }
                }

                // Update the guest's `is_last` field
                await GuestMaster.updateMany({ event_id: guest.event_id }, { is_last: 'false' }, { new: true });

                // Handle specific statuses
                if (guest.status === "accepted") {
                    if (userProfile) {
                        let currentScore = userProfile.engagement.score || 0;

                        if (currentScore > 0) {
                            await ProfileScoreMaster.findOneAndUpdate(
                                { user_id: guest.user_id },
                                { $inc: { "engagement.score": -3 } }
                            );
                            await GuestMaster.findOneAndUpdate(
                                { _id: guest._id },
                                { is_last: 'false' },
                                { new: true }
                            );
                        }
                    }
                }
            }
        }
    } catch (error) {
        console.error("Error processing recurring events:", error);
    }
};

cronController.notificationDeleteCron = async () => {
    try {
        let currentDateTime = moment.utc();
        let oneMonthBefore = currentDateTime.subtract(1, 'month');
        let oneMonthBeforeFormatted = oneMonthBefore.format('YYYY-MM-DD');
        // console.log("cronController.notificationDeleteCron ~ oneMonthBeforeFormatted:", new Date(oneMonthBeforeFormatted))

        let notifiList = await NotificationMaster.deleteMany({ created_at: { $lt: new Date(oneMonthBeforeFormatted) } });
        console.log(" cronController.notificationDeleteCron ~ notifiList:", notifiList);

    } catch (error) {
        console.error("Error processing recurring events:", error);
    }
};

cronController.inviteNotificationBefore24 = async () => {
    try {
        const currentMoment = moment.utc().seconds(0).milliseconds(0); // Keep as a Moment object
        const currentDateTime = currentMoment.toDate();

        const upcomingEvents = await EventMaster.aggregate([
            {
                $match: {
                    event_date: { $gte: currentDateTime },
                    status: "publish",
                    deleted_at: null,
                },
            },
            {
                $lookup: {
                    from: "guest_master",
                    localField: "_id",
                    foreignField: "event_id",
                    as: "guest_list",
                },
            },
            {
                $addFields: {
                    guest_list: {
                        $filter: {
                            input: "$guest_list",
                            as: "guest",
                            cond: {
                                $and: [
                                    { $eq: ["$$guest.status", "accepted"] },
                                    { $eq: ["$$guest.deleted_at", null] },
                                ],
                            },
                        },
                    },
                },
            },
            {
                $match: {
                    "guest_list.0": { $exists: true },
                },
            },
            {
                $unwind: "$guest_list",
            },
            {
                $lookup: {
                    from: "user_master",
                    let: { userId: "$guest_list.user_id" },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $eq: ["$_id", "$$userId"],
                                },
                            },
                        },
                        {
                            $project: {
                                _id: 1,
                                device_token: 1,
                            },
                        },
                    ],
                    as: "guest_list.user_data",
                },
            },
            {
                $unwind: {
                    path: "$guest_list.user_data",
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $group: {
                    _id: "$_id",
                    event: { $first: "$$ROOT" },
                    guest_list: {
                        $push: "$guest_list",
                    },
                },
            },
            {
                // Deduplicate guest_list based on user_id
                $addFields: {
                    guest_list: {
                        $reduce: {
                            input: "$guest_list",
                            initialValue: [],
                            in: {
                                $cond: [
                                    {
                                        $in: [
                                            "$$this.user_id",
                                            {
                                                $map: {
                                                    input: "$$value",
                                                    as: "g",
                                                    in: "$$g.user_id",
                                                },
                                            },
                                        ],
                                    },
                                    "$$value", // skip duplicate
                                    { $concatArrays: ["$$value", ["$$this"]] }, // add if not duplicate
                                ],
                            },
                        },
                    },
                },
            },
            {
                $replaceRoot: {
                    newRoot: {
                        $mergeObjects: ["$event", { guest_list: "$guest_list" }],
                    },
                },
            },
        ]);

        for (const eventElement of upcomingEvents) {
            const eventDateBefore24 = moment.utc(eventElement.event_date).subtract(24, 'hours').second(0).milliseconds(0);

            const checkCurrentAndEventDate = currentMoment.isSame(eventDateBefore24);

            if (checkCurrentAndEventDate) {

                for (const guestElement of eventElement?.guest_list) {
                    // console.log("guestElement?.user_id:", guestElement);

                    const notifiObj = {
                        receiver_id: guestElement?.user_id,
                        sender_id: eventElement?.venue_id,
                        event_id: eventElement?._id,
                        msg: `${eventElement.event_name} Reminder`,
                        notiType: `Event Reminder`
                    }
                    let pushNotification = true
                    let device_token = guestElement?.user_data?.device_token
                    let message = `${eventElement.event_name} Reminder`
                    await sendNotification(notifiObj, pushNotification, device_token, message)

                    let unReadCount = await NotificationMaster.countDocuments({ receiver_id: guestElement?.user_id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });
                    let generalCount = await NotificationMaster.countDocuments({ receiver_id: guestElement?.user_id, is_read: 'false', notiType: { $in: ["We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });
                    let personalCount = await NotificationMaster.countDocuments({ receiver_id: guestElement?.user_id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event", "We Still Have Spaces", "New Venue", "Custom Template", 'Other Options!'] } });

                    global.io.to(guestElement?.user_id.toString()).emit('setNotifiCount', { resData: { unReadCount, generalCount, personalCount } });
                }
            }
        }

    } catch (error) {
        console.error("Error processing invite notification before 24:", error);
    }
}

cronController.invetedMemberLogAfter24 = async () => {
    try {
        let invitesList = await NotificationMaster.aggregate([
            {
                $match: {
                    notiType: { $in: ["Invited In Event", "Accepted In Event"] }
                }
            },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'sender_id',
                    foreignField: '_id',
                    as: 'senderDetails',
                    pipeline: [
                        {
                            $project: {
                                user_name: 1,
                                profile: {
                                    $concat: [global.APP_URL, '/public/profile/', '$profile']
                                }
                            }
                        }
                    ]
                }
            },
            {
                $unwind: {
                    path: '$senderDetails',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: 'event_master',
                    localField: 'event_id',
                    foreignField: '_id',
                    as: 'eventDetails',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'user_master',
                                localField: 'venue_id',
                                foreignField: '_id',
                                as: 'venueDetails',
                                pipeline: [
                                    {
                                        $project: {
                                            user_name: '$company_name',
                                            profile: {
                                                $concat: [global.APP_URL, '/public/profile/', '$profile']
                                            }
                                        }
                                    }
                                ]
                            }
                        },
                        {
                            $unwind: {
                                path: '$venueDetails',
                                preserveNullAndEmptyArrays: true
                            }
                        },
                        {
                            $project: {
                                event_name: 1,
                                event_date: 1,
                                venueDetails: 1
                            }
                        }
                    ]
                }
            },
            {
                $unwind: {
                    path: '$eventDetails',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    let: {
                        user_id: '$receiver_id',
                        event_id: '$event_id'
                    },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$user_id', '$$user_id'] },
                                        { $eq: ['$event_id', '$$event_id'] }
                                    ]
                                }
                            }
                        },
                        {
                            $project: {
                                is_seen: 1,
                                event_id: 1,
                                user_id: 1,
                            }
                        }
                    ],
                    as: 'guestDetails'
                }
            },
            {
                $unwind: {
                    path: '$guestDetails',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $sort: {
                    _id: -1
                }
            },
        ]);

        for (const element of invitesList) {
            if (element?.guestDetails?.is_seen === false) {
                const isOlderThan24Hours = moment().diff(moment(element?.created_at), 'hours') >= 24;
                if (isOlderThan24Hours) {
                    const checkNotification = await AdminNotificationMaster.findOne({
                        receiver_id: commonConfig.admin_id,
                        sender_id: element?.receiver_id,
                        event_id: element?.event_id,
                        msg: "Unopened Invites",
                        notiType: 'Unopened Invites',
                    });

                    if (!checkNotification) {
                        await AdminNotificationMaster.create({
                            receiver_id: commonConfig.admin_id,
                            sender_id: element?.receiver_id,
                            event_id: element?.event_id,
                            msg: "Unopened Invites",
                            notiType: 'Unopened Invites',
                        })

                        let unReadNotifi = await AdminNotificationMaster.find({ receiver_id: commonConfig.admin_id, is_read: 'false' });

                        global.io.to(commonConfig.admin_id.toString()).emit("setAdminNotifi", { resAdminNotifiData: unReadNotifi.length });
                    }
                }
            }
        }

        console.log("Invite notification after 24 hours processed successfully");

    } catch (error) {
        console.error("Error processing invite notification after 24:", error);
    }
}



module.exports = cronController