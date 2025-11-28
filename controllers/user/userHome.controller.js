const userHomeController = {};
const fs = require('fs');
const moment = require('moment');
const path = require('path');
const publicPath = basedir + "/public/";
const { ObjectId } = require('mongodb')
const ResponseFormatter = require('../../utils/response-formatter');
const commonConfig = require("../../config/common.config");
const formatter = new ResponseFormatter();
const mongoose = require('mongoose');

const UserMaster = require("../../models/UserMaster");
const EventMaster = require('../../models/EventMaster');
const GuestMaster = require('../../models/GuestMaster');
const encryptDecrypt = require('../../utils/EncryptDecrypt');
const sendNotification = require('../../utils/sendNotification');
const NotificationMaster = require('../../models/NotificationMaster');
const ReviewMaster = require('../../models/ReviewMaster');
const TemplateMaster = require('../../models/TemplateMaster');
const OfferMaster = require('../../models/OfferMaster');
const messages = require('../../config/messages');
const CustomTemplateMaster = require('../../models/CustomTemplateMaster');
const ProfileScoreMaster = require('../../models/ProfileScoreMaster');
const MessageMaster = require('../../models/MessageMaster');
const AdminNotificationMaster = require('../../models/AdminNotificationMaster');
const { sendFirebaseNotification } = require('../../utils/notification');
const BlackListMemberMaster = require('../../models/BlackListMemberMaster');

userHomeController.getUserDetail = async (user_id) => {
    let checkUser = await UserMaster.findOne({ _id: user_id, deleted_at: null }).exec();
    return checkUser;
}

userHomeController.homeOld = async (req, res) => {
    let page = req.body.page || 1;
    let limit = req.body.limit || 10;
    let filter = req.body.filter;
    try {

        let matchCategory = {}
        if (filter && filter != "") {
            matchCategory.category = filter
        }
        let loginUser = ObjectId(req.user._id)
        // let todayDate = new Date()
        let currentDateTime = moment().utc().format('YYYY-MM-DDTHH:mm');
        let upcomingEventCount = await EventMaster.aggregate([
            { $match: matchCategory },
            {
                $addFields: {
                    formattedDate: {
                        $dateToString: { format: "%Y-%m-%dT%H:%M", date: "$event_date", timezone: "UTC" }
                    }
                }
            },
            {
                $match: {
                    deleted_at: null,
                    freeze_at: null,
                    status: 'publish',
                    formattedDate: { $gte: currentDateTime }
                    // event_date: { $gte: todayDate }
                }
            },
            // {
            //     $lookup: {
            //         from: 'guest_master',
            //         let: { eventId: '$_id' },
            //         pipeline: [
            //             {
            //                 $match: {
            //                     $expr: {
            //                         $and: [
            //                             { $eq: ['$event_id', '$$eventId'] },
            //                             { $eq: ['$user_id', loginUser] }
            //                         ]
            //                     }
            //                 }
            //             },
            //             { $project: { _id: 1 } }
            //         ],
            //         as: 'userGuestSignup'
            //     }
            // },
            // {
            //     $match: {
            //         userGuestSignup: { $size: 0 }
            //     }
            // },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'venue_id',
                    foreignField: '_id',
                    as: 'venueDetails',
                    pipeline: [
                        { $project: { profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] } } }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'event_image_master',
                    let: { eventId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ['$event_id', '$$eventId'] }
                            }
                        },
                        {
                            $project: {
                                image: {
                                    $concat: [global.APP_URL, '/public/eventImage/', '$image']
                                }
                            }
                        }
                    ],
                    as: 'eventImages'
                }
            },
            {
                $lookup: {
                    from: "venue_image_master",
                    localField: 'venue_id',
                    foreignField: 'user_id',
                    as: 'venueImages',
                    pipeline: [
                        { $project: { image: { $concat: [global.APP_URL, '/public/profile/', '$image'] } } }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    let: { event_id: "$_id", user_id: req.user._id, deleted_at: null },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$event_id", "$$event_id"] },
                                        { $eq: ["$user_id", "$$user_id"] },
                                        { $eq: ["$deleted_at", null] },
                                        { $ne: ["$status", "rejected"] }
                                    ]
                                }
                            }
                        },
                        { $project: { _id: 1, status: 1 } }
                    ],
                    as: "guest_data"
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    localField: '_id',
                    foreignField: 'event_id',
                    as: 'guests',
                    pipeline: [
                        {
                            $match: { status: { $in: ['accepted', /*'rejected',*/ 'unattended', 'pending'] } }
                        }
                    ]
                }
            },
            {
                $addFields: {
                    isAlreadyGuest: { $gt: [{ $size: "$guest_data" }, 0] },
                    isInvited: {
                        $gt: [
                            {
                                $size: {
                                    $filter: {
                                        input: "$guest_data",
                                        as: "guest",
                                        cond: { $eq: ["$$guest.status", "accepted"] }
                                    }
                                }
                            },
                            0
                        ]
                    },
                    is_event_full: { $gte: [{ $size: "$guests" }, "$number_of_guest"] }
                }
            },
            {
                $project: {
                    venue_id: 1,
                    venueProfile: { $ifNull: [{ $arrayElemAt: ["$venueDetails.profile", 0] }, ""] },
                    category: 1,
                    event_name: 1,
                    event_date: 1,
                    start_time: 1,
                    end_time: 1,
                    event_location: 1,
                    eventImages: 1,
                    venueImages: 1,
                    start_registration_date: 1,
                    // venueDetails: 1,
                    event_status: 1,
                    is_full: 1,
                    event_status: 1,
                    isAlreadyGuest: 1,
                    isInvited: 1,
                    is_event_full: 1 // number of guest is te accepted guest karata vaghare hoy tyare 
                }
            },
            { $sort: { event_date: 1 } }
        ]);

        let upcomingEvent = upcomingEventCount.slice((page - 1) * limit, page * limit);

        let result = {
            totalRecords: upcomingEventCount.length,
            events: upcomingEvent
        }

        let extraData = { totalRecords: 0 }
        if (result.totalRecords) {
            extraData = { totalRecords: result.totalRecords };
            delete result.totalRecords;
        }
        return res.send(formatter.formatResponse(result, 1, "list_success", true, extraData))
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userHomeController.home = async (req, res) => {
    let page = req.body.page || 1;
    let limit = req.body.limit || 10;
    let filter = req.body.filter;
    let search = req.body.search?.trim();
    let date = req.body.date;

    try {
        let matchCategory = { is_full: false };
        if (filter && filter !== "") {
            matchCategory.category = filter;
        }

        let loginUser = ObjectId(req.user._id);
        let currentDateTime = moment().utc().format('YYYY-MM-DDTHH:mm');

        let pipeline = [
            { $match: matchCategory },
            {
                $addFields: {
                    formattedDate: {
                        $dateToString: { format: "%Y-%m-%dT%H:%M", date: "$event_date", timezone: "UTC" }
                    }
                }
            },
            {
                $match: {
                    deleted_at: null,
                    freeze_at: null,
                    status: 'publish',
                    formattedDate: { $gte: currentDateTime }
                }
            }
        ];

        if (date) {
            const onlyDate = moment.utc(date).format('YYYY-MM-DD');
            pipeline.push({
                $match: {
                    $expr: {
                        $eq: [
                            {
                                $dateToString: {
                                    format: "%Y-%m-%d",
                                    date: "$event_date",
                                    timezone: "UTC"
                                }
                            },
                            onlyDate
                        ]
                    }
                }
            });
        }

        pipeline.push(
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'venue_id',
                    foreignField: '_id',
                    as: 'venueDetails',
                    pipeline: [
                        {
                            $project: {
                                company_name: 1,
                                profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] }
                            }
                        }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'event_image_master',
                    let: { eventId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ['$event_id', '$$eventId'] }
                            }
                        },
                        {
                            $project: {
                                image: {
                                    $concat: [global.APP_URL, '/public/eventImage/', '$image']
                                }
                            }
                        }
                    ],
                    as: 'eventImages'
                }
            },
            {
                $lookup: {
                    from: "venue_image_master",
                    localField: 'venue_id',
                    foreignField: 'user_id',
                    as: 'venueImages',
                    pipeline: [
                        {
                            $project: {
                                image: { $concat: [global.APP_URL, '/public/profile/', '$image'] }
                            }
                        }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    let: { event_id: "$_id", user_id: req.user._id, deleted_at: null },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$event_id", "$$event_id"] },
                                        { $eq: ["$user_id", "$$user_id"] },
                                        { $eq: ["$deleted_at", null] },
                                        { $ne: ["$status", "rejected"] }
                                    ]
                                }
                            }
                        },
                        {
                            $project: { _id: 1, status: 1 }
                        }
                    ],
                    as: "guest_data"
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    localField: '_id',
                    foreignField: 'event_id',
                    as: 'guests',
                    pipeline: [
                        {
                            $match: {
                                status: { $in: ['accepted', 'unattended', 'pending'] }
                            }
                        }
                    ]
                }
            },
            {
                $addFields: {
                    isAlreadyGuest: { $gt: [{ $size: "$guest_data" }, 0] },
                    isInvited: {
                        $gt: [
                            {
                                $size: {
                                    $filter: {
                                        input: "$guest_data",
                                        as: "guest",
                                        cond: { $eq: ["$$guest.status", "accepted"] }
                                    }
                                }
                            },
                            0
                        ]
                    },
                    is_event_full: { $gte: [{ $size: "$guests" }, "$number_of_guest"] }
                }
            },
            {
                $project: {
                    venue_id: 1,
                    venueProfile: { $ifNull: [{ $arrayElemAt: ["$venueDetails.profile", 0] }, ""] },
                    venueName: { $ifNull: [{ $arrayElemAt: ["$venueDetails.company_name", 0] }, ""] },
                    category: 1,
                    event_name: 1,
                    event_date: 1,
                    start_time: 1,
                    end_time: 1,
                    event_location: 1,
                    eventImages: 1,
                    venueImages: 1,
                    start_registration_date: 1,
                    event_status: 1,
                    is_full: 1,
                    isAlreadyGuest: 1,
                    isInvited: 1,
                    is_event_full: 1,
                    show_status: {
                        $switch: {
                            branches: [
                                { case: { $eq: ["$isInvited", true] }, then: "Invited" },
                                { case: { $eq: ["$is_full", true] }, then: "Fully Booked" },
                                { case: { $eq: ["$event_status", "Closed"] }, then: "Closed" },
                                { case: { $eq: ["$isAlreadyGuest", true] }, then: "Request Pending" }
                            ],
                            default: "Apply"
                        }
                    }
                }
            }
        );

        if (search) {
            pipeline.push({
                $match: {
                    $or: [
                        { event_name: { $regex: search, $options: "i" } },
                        { event_location: { $regex: search, $options: "i" } },
                        { venueName: { $regex: search, $options: "i" } }
                    ]
                }
            });
        }

        pipeline.push({ $sort: { event_date: 1 } });

        let upcomingEventCount = await EventMaster.aggregate(pipeline);
        let upcomingEvent = upcomingEventCount.slice((page - 1) * limit, page * limit);

        let result = {
            totalRecords: upcomingEventCount.length,
            events: upcomingEvent
        };

        let extraData = { totalRecords: 0 };
        if (result.totalRecords) {
            extraData = { totalRecords: result.totalRecords };
            delete result.totalRecords;
        }

        return res.send(formatter.formatResponse(result, 1, "list_success", true, extraData));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
};



userHomeController.signMeUp = async (req, res) => {
    let { user_id, event_id, venue_id, guest } = req.body
    try {

        //check user
        let User = await UserMaster.findOne({ _id: user_id })
        if (User && User.deleted_at != null) {
            return res.send(formatter.formatResponse({}, 0, 'deleted_user', false));
        }
        if (User && User.freeze == true) {
            return res.send(formatter.formatResponse({}, 0, 'freeze_user', false));
        }
        if (!User || User == null) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
        }

        //check venue
        let venue = await UserMaster.findOne({ _id: venue_id });
        if (venue && venue.deleted_at != null) {
            return res.send(formatter.formatResponse({}, 0, 'deleted_user', false))
        }
        if (venue && venue.freeze == true) {
            return res.send(formatter.formatResponse({}, 0, 'freeze_user', false))
        }
        if (!venue || venue == null) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
        }

        let alreadyAttend = await GuestMaster.findOne({ user_id: user_id, event_id: event_id, deleted_at: null, status: { $ne: "rejected" } })
        if (alreadyAttend) {
            return res.send(formatter.formatResponse({}, 0, 'already_attend', false))
        }

        let eventCheck = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
        if (!eventCheck) {
            return res.send(formatter.formatResponse({}, 4, 'event_not_found', false))
        }


        if (eventCheck) {

            const eventDate = new Date(eventCheck.event_date);
            const startOfDay = new Date(eventDate.setHours(0, 0, 0, 0));
            const endOfDay = new Date(eventDate.setHours(23, 59, 59, 999));
            console.log('before');

            // 1. Find overlapping events (same date and category)
            const overlappingEvents = await EventMaster.find({
                deleted_at: null,
                freeze_at: null,
                _id: { $ne: mongoose.Types.ObjectId(event_id) },
                event_date: { $gte: startOfDay, $lte: endOfDay },
                category: eventCheck.category
            }, { _id: 1, event_name: 1 });

            // 2. Handle overlapping events
            if (overlappingEvents.length > 0) {
                console.log('overlapped events');
                const overlappingEventIds = overlappingEvents.map(e => e._id);

                // Check if guest has already accepted any overlapping event
                const acceptedEvent = await GuestMaster.findOne({
                    user_id: user_id,
                    status: "accepted",
                    event_id: { $in: overlappingEventIds }
                });
                if (acceptedEvent) {
                    return res.send(formatter.formatResponse({}, 0, 'already_accepted_same_event', false))
                }
            }

            // if (eventCheck.start_registration_date > new Date()) {
            //     // return res.send(formatter.formatResponse({}, 0, 'Registration is open after' + " " + eventCheck.start_registration_date.toISOString(), false));
            //     const utcDate = new Date(eventCheck.start_registration_date);

            //     const localDate = utcDate.toLocaleString('en-IN', {
            //         timeZone: 'Asia/Kolkata', // Set to IST
            //         day: '2-digit',
            //         month: '2-digit',
            //         year: 'numeric',
            //         hour: '2-digit',
            //         minute: '2-digit',
            //         hour12: true,
            //     });

            //     const formattedDate = localDate.replace(',', '');

            //     let msg = `${messages.the_registration_is_open_after} ${formattedDate}`
            //     return res.send(formatter.formatResponse({}, 0, msg, false));
            // }
            if (eventCheck.start_registration_date > new Date()) {
                // const utcDate = new Date(eventCheck.start_registration_date);

                // // Check if the time part is exactly 00:00:00
                // const isMidnightUTC = utcDate.getUTCHours() === 0 && utcDate.getUTCMinutes() === 0 && utcDate.getUTCSeconds() === 0;

                // let formattedDate;

                // if (isMidnightUTC) {
                //     // If the time is midnight, set static time to 12:01 AM IST
                //     formattedDate = utcDate.toLocaleDateString('en-IN', {
                //         day: '2-digit',
                //         month: '2-digit',
                //         year: 'numeric',
                //     }) + " 12:01 am";
                // } else {
                //     // Convert to IST and format dynamically
                //     const localDate = utcDate.toLocaleString('en-IN', {
                //         timeZone: 'Asia/Kolkata',
                //         day: '2-digit',
                //         month: '2-digit',
                //         year: 'numeric',
                //         hour: '2-digit',
                //         minute: '2-digit',
                //         hour12: true,
                //     });

                //     formattedDate = localDate.replace(',', '');
                // }
                console.log('date before events');
                let msg = `${messages.the_registration_is_open_after} ${eventCheck.start_registration_date}`;
                return res.send(formatter.formatResponse({}, 77, msg, false));
            }


        }

        let currentAcceptedGuests = await GuestMaster.aggregate([
            { $match: { event_id: ObjectId(event_id), status: 'accepted', deleted_at: null } },
            { $project: { guestSize: { $add: [1, { $size: '$guest' }] } } },
            { $group: { _id: null, total: { $sum: '$guestSize' } } }
        ]);
        if (currentAcceptedGuests.length > 0) {
            if (currentAcceptedGuests[0].total >= eventCheck.number_of_guest) {
                return res.send(formatter.formatResponse({}, 3, 'event_full', false))
            }
        }

        let qr_code = `${user_id}_${event_id}_${venue_id}`;
        let encript_qr_code = await encryptDecrypt('encrypt', qr_code.toString());

        let eventDetails = await EventMaster.findOne({ _id: event_id });


        // const overlappingEvents = await EventMaster.find(
        //     {
        //         deleted_at: null,
        //         freeze_at: null,
        //         _id: { $ne: ObjectId(event_id) },
        //         $expr: {
        //             $and: [
        //                 { $gte: ["$start_time", eventDetails.start_time] },
        //                 { $lte: ["$end_time", eventDetails.end_time] }
        //             ]
        //         }
        //     },
        //     { _id: 1, event_name: 1, start_time: 1, end_time: 1 }
        // );

        // if (overlappingEvents.length > 0) {
        //     const overlappingEventIds = overlappingEvents.map(e => e._id);
        //     let alreadyAddEvent = await GuestMaster.findOne({ user_id: user_id, event_id: { $in: overlappingEventIds }, status: 'accepted' });
        //     if (alreadyAddEvent) {
        //         return res.send(formatter.formatResponse({}, 0, 'event_is_overlapping', false))
        //     }
        // }

        let totalAcceptedCount = 0;
        let guestList = await GuestMaster.find({ event_id: event_id, status: "accepted", deleted_at: null });
        for (i of guestList) {
            let guestData = await GuestMaster.findOne({ _id: i._id, status: "accepted", deleted_at: null });
            if (guestData) {
                totalAcceptedCount++
                if (guestData.guest.length > 0) {
                    totalAcceptedCount += guestData.guest.length
                }
            }
        }

        let guestCreate;
        if (guest && guest.length + 1 <= eventCheck.number_of_guest - totalAcceptedCount) {
            guestCreate = await GuestMaster.create({
                user_id: user_id,
                event_id: event_id,
                venue_id: venue_id,
                guest: guest,
                qr_code: encript_qr_code,
                // status: eventDetails.approve_member == "open" ? 'accepted' : 'pending'
                status: 'pending',
                is_seen: false
            });
        } else {
            await GuestMaster.deleteMany({ event_id: event_id, user_id, status: "rejected" });

            guestCreate = await GuestMaster.create({
                user_id: user_id,
                event_id: event_id,
                venue_id: venue_id,
                guest: guest,
                qr_code: encript_qr_code,
                status: 'pending',
                is_seen: false
            });
            // let avalibleSpot = eventCheck.number_of_guest - totalAcceptedCount
            // let msg = `The event has ${avalibleSpot} spots available for guest members`
            // return res.send(formatter.formatResponse({}, 0, msg, true))
        }

        if (eventCheck.approve_member == "venue & LDV") {
            let venueDtl = await UserMaster.findOne({ _id: eventCheck.venue_id })
            if (venueDtl.device_token && venueDtl.device_token != "") {
                await sendFirebaseNotification(venueDtl.device_token, 'La Dolce Vita Entertainment', `${User.user_name} has signed up for ${eventCheck.event_name} event`);
            }
        }

        // if (guestCreate.status == "pending") {
        //     //=======================sent notification
        //     let notifiObj = {
        //         receiver_id: venue_id,
        //         sender_id: user_id,
        //         event_id: event_id,
        //         msg: `please click here to approve`,
        //         notiType: 'Approval',
        //     }
        //     let pushNotification = true
        //     let device_token = venue?.device_token
        //     let message = `User ${ User?.user_name } is sign me up for ${ eventCheck?.event_name } event`

        //     await sendNotification(notifiObj, pushNotification, device_token, message)
        // }

        return res.send(formatter.formatResponse(guestCreate, 1, "sign_me_up_event", true))
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userHomeController.unRegisterEvent = async (req, res) => {
    let { user_id, event_id } = req.body;
    try {
        // Check if user exists
        let User = await UserMaster.findOne({ _id: user_id });
        if (!User || User.deleted_at != null) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_or_deleted_user', false));
        }
        if (User.freeze == true) {
            return res.send(formatter.formatResponse({}, 0, 'freeze_user', false));
        }

        // Check if event exists
        let eventCheck = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null });
        if (!eventCheck) {
            return res.send(formatter.formatResponse({}, 4, 'event_not_found', false));
        }

        // Find guest entry
        let guestEntry = await GuestMaster.findOne({ user_id: user_id, event_id: event_id, deleted_at: null });
        if (!guestEntry) {
            return res.send(formatter.formatResponse({}, 0, 'not_registered_for_event', false));
        }

        //Check Guset is already accepted
        let guestData = await GuestMaster.findOne({ user_id: user_id, event_id: event_id, status: 'accepted', deleted_at: null });
        if (guestData) {
            return res.send(formatter.formatResponse({}, 0, 'guest_already_accepted', false));
        }

        // Soft delete guest entry
        await GuestMaster.updateOne({ _id: guestEntry._id }, { deleted_at: new Date(), status: 'rejected' });

        return res.send(formatter.formatResponse({}, 1, 'unregistered_successfully', true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


//===============================================if event is full that time call this function
userHomeController.eventFullTemplate = async (req, res) => {
    let { user_id, event_id } = req.body
    try {
        let userDetails = await UserMaster.findOne({ _id: user_id, deleted_at: null, freeze: false })
        if (!userDetails) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
        }

        // let template = await TemplateMaster.findOne({ type: "Event Full" });
        // if (!template) {
        //     return res.send(formatter.formatResponse({}, 0, 'template_not_found', false));
        // }
        let eventDetails = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null });
        if (!eventDetails) {
            return res.send(formatter.formatResponse({}, 4, 'event_not_found', false));
        }


        let templateMsg;
        let findVenue = await CustomTemplateMaster.aggregate([
            { $match: { venue_id: ObjectId(eventDetails.venue_id), type: "Event Full" } },
            {
                $lookup: {
                    from: 'template_media_master',
                    localField: '_id',
                    foreignField: 'custom_template_id',
                    as: 'media'
                }
            }
        ])
        if (findVenue.length > 0) {
            templateMsg = findVenue
        } else {
            let findEvent = await TemplateMaster.aggregate([
                { $match: { type: "Event Full" } },
                {
                    $lookup: {
                        from: 'template_media_master',
                        localField: '_id',
                        foreignField: 'template_id',
                        as: 'media'
                    }
                }
            ])
            templateMsg = findEvent
        }
        const baseUrl = global.APP_URL + '/public/template_image/';

        let result = {
            _id: templateMsg.length > 0 ? templateMsg[0]._id : '',
            type: templateMsg.length > 0 ? templateMsg[0].type : '',
            title: templateMsg.length > 0 ? templateMsg[0].title : '',
            description: templateMsg.length > 0 ? templateMsg[0].description : '',
            event_id: event_id,
            event_name: eventDetails.event_name,
            event_date: eventDetails.event_date,
            event_start_time: eventDetails.start_time,
            event_end_time: eventDetails.end_time,
            media: templateMsg.length > 0
                ? templateMsg[0].media
                    .filter(item => item.type == "image" || item.type == "video")
                    .map(item => ({
                        ...item,
                        image: `${baseUrl}${item.image}`
                    }))
                : []
        };

        // let description = template.description
        //     .replace('@userName', userDetails.user_name)

        return res.send(formatter.formatResponse(result, 1, "list_success", true))
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

// userHomeController.inboxList = async (req, res) => {
//     let page = req.body.page || 1;
//     let limit = req.body.limit || 10;
//     let search = req.body.search;

//     try {
//         let skip = (page - 1) * limit;

//         // Get date for 2 weeks ago
//         let twoWeeksAgo = new Date();
//         twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

//         const getAllTemplate = await TemplateMaster.find({ deleted_at: null });
//         // Match query with 2-week filter
//         let matchQuery = {
//             receiver_id: req.user._id,
//             notiType: { $nin: ["Invited In Event", "Accepted In Event"] },
//             created_at: { $gte: twoWeeksAgo } // Only last 2 weeks data
//         };

//         // Apply search filter if present
//         if (search) {
//             matchQuery.$or = [
//                 { notiType: { $regex: search, $options: 'i' } }
//             ];
//         }

//         // Get total count
//         let totalData = await NotificationMaster.countDocuments(matchQuery);

//         // Get paginated inbox list
//         let inboxList = await NotificationMaster.aggregate([
//             { $match: matchQuery },
//             {
//                 $lookup: {
//                     from: 'event_master',
//                     localField: 'event_id',
//                     foreignField: '_id',
//                     as: 'eventDetails',
//                     pipeline: [
//                         {
//                             $project: {
//                                 event_name: 1,
//                             }
//                         }
//                     ]
//                 }
//             },
//             { $unwind: { path: '$eventDetails', preserveNullAndEmptyArrays: true } },
//             { $sort: { _id: -1 } },
//             { $skip: skip },
//             { $limit: Number(limit) },
//         ]);

//         // Format response
//         let result = {
//             inboxList: inboxList
//         };

//         let extraData = { totalRecords: 0 };
//         if (totalData) {
//             extraData.totalRecords = totalData;
//         }

//         return res.send(formatter.formatResponse(result, 1, "list_success", true, extraData));
//     } catch (errorCode) {
//         return res.send(formatter.formatResponse({}, 0, errorCode, false));
//     }
// };

userHomeController.inboxList = async (req, res) => {
    let page = req.body.page || 1;
    let limit = req.body.limit || 10;
    let search = req.body.search;

    try {
        let skip = (page - 1) * limit;

        let todaysStartDate = moment().startOf('day').toDate();

        let matchQuery;

        const baseMatchQuery = {
            receiver_id: req.user._id,
            notiType: { $nin: ["Invited In Event", "Accepted In Event"] },
            $or: [
                {
                    $and: [
                        { sender_id: { $in: [null, undefined] } },
                        { created_at: { $gte: todaysStartDate } }
                    ]
                },
                {
                    sender_id: { $nin: [null, undefined] }
                }
            ]
        };

        if (search) {
            matchQuery = {
                $and: [
                    baseMatchQuery,
                    {
                        notiType: { $regex: search, $options: 'i' } // ✅ single field, no $or needed
                    }
                ]
            };
        } else {
            matchQuery = baseMatchQuery;
        }

        // Common aggregation pipeline
        const basePipeline = [
            { $match: matchQuery },
            {
                $lookup: {
                    from: 'event_master',
                    let: { eventId: '$event_id', notiType: '$notiType', senderId: '$sender_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$_id', '$$eventId'] },
                                        { $gte: ['$event_date', todaysStartDate] }
                                    ]
                                }
                            }
                        },
                        {
                            $project: {
                                event_name: 1,
                                event_date: 1
                            }
                        }
                    ],
                    as: 'eventDetails'
                }
            },
            // Keep only records where eventDetails is not empty
            {
                $match: {
                    $or: [
                        // Case 1: sender_id doesn't exist → pass without checking eventDetails
                        { sender_id: { $in: [null, undefined] } },

                        // Case 2: sender_id exists → eventDetails must not be empty
                        {
                            $and: [
                                { sender_id: { $nin: [null, undefined] } },
                                { 'eventDetails.0': { $exists: true } }
                            ]
                        }
                    ]
                }
            }
        ];

        // Total count
        const totalData = await NotificationMaster.aggregate([
            ...basePipeline,
            { $count: "total" }
        ]);
        const totalRecords = totalData.length > 0 ? totalData[0].total : 0;

        // Paginated data
        const inboxList = await NotificationMaster.aggregate([
            ...basePipeline,
            { $unwind: { path: '$eventDetails', preserveNullAndEmptyArrays: true } },
            { $sort: { _id: -1 } },
            { $skip: skip },
            { $limit: Number(limit) }
        ]);

        let result = { inboxList };
        let extraData = { totalRecords };

        return res.send(formatter.formatResponse(result, 1, "list_success", true, extraData));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
};


userHomeController.unReadCount = async (req, res) => {
    try {
        let unReadCount = await NotificationMaster.find({ receiver_id: req.user._id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } });

        return res.send(formatter.formatResponse({ unReadCount: unReadCount.length }, 1, "data_success", true))
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userHomeController.readInbox = async (req, res) => {
    try {
        await NotificationMaster.updateMany({ receiver_id: req.user._id, is_read: 'false', notiType: { $nin: ["Invited In Event", "Accepted In Event"] } }, { is_read: 'true' }, { new: true });

        return res.send(formatter.formatResponse({}, 1, "read_notification", true))
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userHomeController.openNotification = async (req, res) => {
    try {
        await NotificationMaster.updateMany({ _id: req.body.notification_id }, { is_opened: 'true' }, { new: true });

        return res.send(formatter.formatResponse({}, 1, "open_notification", true))
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userHomeController.addReview = async (req, res) => {
    let { inbox_id, user_id, event_id, description, status } = req.body
    try {
        let addReview = await ReviewMaster.create({
            user_id,
            event_id,
            description,
            status
        })

        if (status == "Forgot") {
            await ProfileScoreMaster.findOneAndUpdate({ user_id: user_id }, { $inc: { 'engagement.score': -3 } }, { new: true });
        } else {
            await ProfileScoreMaster.findOneAndUpdate({ user_id: user_id }, { $inc: { 'engagement.score': 1 } }, { new: true });
        }


        await NotificationMaster.findOneAndUpdate({ _id: inbox_id }, { is_status: "accept" }, { new: true });

        return res.send(formatter.formatResponse(addReview, 1, "review_added", true))
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userHomeController.showReviewTemplate = async (req, res) => {
    let { user_id, event_id, inbox_id } = req.body;
    try {
        let userDetails = await UserMaster.findOne({ _id: user_id, deleted_at: null, freeze: false });
        if (!userDetails) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
        }

        let eventDetails = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null });
        if (!eventDetails) {
            return res.send(formatter.formatResponse({}, 4, 'event_not_found', false));
        }

        let venueDetail = await UserMaster.findOne({ _id: eventDetails.venue_id })
        if (!venueDetail) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
        }

        // let template = await TemplateMaster.findOne({ type: "Review" });
        // if (!template) {
        //     return res.send(formatter.formatResponse({}, 0, 'template_not_found', false));
        // }


        // let templateMsg;
        // let findVenue = await CustomTemplateMaster.findOne({ venue_id: venueDetail._id, type: "Review" })
        // if (findVenue) {
        //     templateMsg = findVenue
        // } else {
        //     let findEvent = await TemplateMaster.findOne({ type: "Review" });
        //     templateMsg = findEvent
        // }

        let templateMsg;
        let findVenue = await CustomTemplateMaster.aggregate([
            { $match: { venue_id: ObjectId(eventDetails.venue_id), type: "Review" } },
            {
                $lookup: {
                    from: 'template_media_master',
                    localField: '_id',
                    foreignField: 'custom_template_id',
                    as: 'media'
                }
            }
        ])
        if (findVenue.length > 0) {
            templateMsg = findVenue
        } else {
            let findEvent = await TemplateMaster.aggregate([
                { $match: { type: "Review" } },
                {
                    $lookup: {
                        from: 'template_media_master',
                        localField: '_id',
                        foreignField: 'template_id',
                        as: 'media'
                    }
                }
            ])
            templateMsg = findEvent
        }
        const baseUrl = global.APP_URL + '/public/template_image/';

        let inboxData = await NotificationMaster.findOne({ _id: inbox_id });
        let result = {
            _id: templateMsg.length > 0 ? templateMsg[0]._id : '',
            type: templateMsg.length > 0 ? templateMsg[0].type : '',
            title: templateMsg.length > 0 ? templateMsg[0].title : '',
            description: templateMsg.length > 0 ? templateMsg[0].description : '',
            event_id: event_id,
            venue_id: venueDetail._id,
            google_review_link: venueDetail.google_review_link,
            instagram_handler: venueDetail.instagram_handler,
            inboxStatus: inboxData?.is_status,
            media: templateMsg.length > 0
                ? templateMsg[0].media
                    .filter(item => item.type == "image" || item.type == "video")
                    .map(item => ({
                        ...item,
                        image: `${baseUrl}${item.image}`
                    }))
                : []
        };

        // let description = template.description
        //     .replace('@userName', userDetails.user_name)
        //     // .replace('@VenueLink', venueDetail.user_name)
        //     .replace('@Evening', eventDetails.category)
        //     .replace('@LDVLink', commonConfig.LDV_website);


        // let result = {
        //     type: templateMsg.type,
        //     title: templateMsg.title,
        //     description: templateMsg.description,
        //     venue_id: venueDetail._id,
        //     google_review_link: venueDetail.google_review_link,
        //     inboxStatus: inboxData?.is_status
        // }
        // return res.send(formatter.formatResponse({ template: { ...template.toObject(), description: templateMsg, venue_id: venueDetail._id, google_review_link: venueDetail.google_review_link } }, 1, "template_fetched", true));
        return res.send(formatter.formatResponse({ template: result }, 1, "template_fetched", true));
    } catch (error) {
        console.error("Error in showReviewTemplate:", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


userHomeController.invitesList = async (req, res) => {
    let page = req.body.page || 1
    let limit = req.body.limit || 10
    try {
        let skip = (page - 1) * limit

        let totalData = await NotificationMaster.countDocuments({
            receiver_id: req.user._id,
            notiType: { $in: ["Invited In Event", "Accepted In Event"] }
        });

        let invitesList = await NotificationMaster.aggregate([
            {
                $match: {
                    receiver_id: req.user._id,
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
                                profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] }
                            }
                        }
                    ]
                }
            },
            { $unwind: { path: '$senderDetails', preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: 'event_master',
                    localField: 'event_id',
                    foreignField: '_id',
                    as: 'eventDetails',
                    pipeline: [
                        {
                            $match: {
                                end_time: { $gte: new Date() }, // Exclude past events
                                deleted_at: null,
                                freeze_at: null
                            }
                        },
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
                        { $unwind: { path: '$venueDetails', preserveNullAndEmptyArrays: true } },
                        {
                            $project: {
                                event_name: 1,
                                event_date: 1,
                                venueDetails: 1,
                                end_time: 1
                            }
                        }
                    ]
                }
            },
            {
                $unwind: {
                    path: '$eventDetails',
                    preserveNullAndEmptyArrays: false // remove null events (i.e. past events)
                }
            },
            { $sort: { _id: -1 } },
            { $skip: skip },
            { $limit: Number(limit) },
        ]);

        await NotificationMaster.updateMany(
            {
                receiver_id: req.user._id,
                notiType: { $in: ["Invited In Event", "Accepted In Event"] },
                is_read: "false"
            },
            { is_read: "true" },
            { new: true }
        );

        let result = {
            totalRecords: totalData,
            invitesList: invitesList
        };

        let extraData = { totalRecords: 0 };
        if (result.totalRecords) {
            extraData = { totalRecords: result.totalRecords };
            delete result.totalRecords;
        }

        return res.send(formatter.formatResponse(result, 1, "list_success", true, extraData));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

// figma in page num 36 by member side
// userHomeController.inviteDetails = async (req, res) => {
//     let { event_id } = req.body
//     try {
//         let eventExist = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
//         if (!eventExist) {
//             return res.send(formatter.formatResponse({}, 4, 'event_not_found', false))
//         }

//         let inviteDetail = await GuestMaster.aggregate([
//             { $match: { event_id: ObjectId(event_id), user_id: ObjectId(req.user._id), /*status: "accepted",*/ deleted_at: null } },
//             {
//                 $lookup: {
//                     from: 'event_master',
//                     localField: 'event_id',
//                     foreignField: '_id',
//                     as: 'eventDetails',
//                     pipeline: [
//                         {
//                             $project: {
//                                 event_date: 1,
//                                 start_time: 1,
//                                 end_time: 1
//                             }
//                         }]
//                 }
//             },
//             {
//                 $lookup: {
//                     from: 'user_master',
//                     localField: 'user_id',
//                     foreignField: '_id',
//                     as: 'userDetails',
//                     pipeline: [
//                         {
//                             $project: {
//                                 user_name: 1,
//                                 profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] },
//                             }
//                         }]
//                 }
//             },
//             {
//                 $lookup: {
//                     from: 'user_master',
//                     localField: 'venue_id',
//                     foreignField: '_id',
//                     as: 'venueDetails',
//                     pipeline: [
//                         {
//                             $project: {
//                                 user_name: 1,
//                             }
//                         }]
//                 }
//             },
//             { $unwind: { path: '$eventDetails', preserveNullAndEmptyArrays: true } },
//             { $unwind: { path: '$userDetails', preserveNullAndEmptyArrays: true } },
//             { $unwind: { path: '$venueDetails', preserveNullAndEmptyArrays: true } },
//             {
//                 $project: {
//                     event_id: 1,
//                     guest: 1,
//                     qr_code: 1,
//                     status: 1,
//                     approved_by: 1,
//                     userDetails: 1,
//                     venueDetails: 1,
//                     eventDetails: 1
//                 }
//             }
//         ])

//         if (inviteDetail.length > 0) {
//             const invite = inviteDetail[0];
//             const isCancel = await GuestMaster.findOne({
//                 _id: invite._id,
//                 user_id: invite.userDetails?._id,
//                 event_id: invite.eventDetails?._id,
//                 status: "pending"
//             });

//             invite.is_cancel = isCancel ? false : true;

//             // let desc = await TemplateMaster.findOne({ title: "Invite" });
//             // invite.description = desc?.description

//             // let templateMsg;
//             // let findVenue = await CustomTemplateMaster.findOne({ venue_id: eventExist.venue_id, type: 'Invite' })
//             // if (findVenue) {
//             //     templateMsg = findVenue?.description
//             // } else {
//             //     let findEvent = await TemplateMaster.findOne({ type: "Invite" });
//             //     templateMsg = findEvent?.description
//             // }
//             let templateMsg;
//             let findVenue = await CustomTemplateMaster.aggregate([
//                 { $match: { venue_id: ObjectId(eventDetails.venue_id), type: "Invite" } },
//                 {
//                     $lookup: {
//                         from: 'template_media_master',
//                         localField: '_id',
//                         foreignField: 'custom_template_id',
//                         as: 'media'
//                     }
//                 }
//             ])
//             if (findVenue.length > 0) {
//                 templateMsg = findVenue
//             } else {
//                 let findEvent = await TemplateMaster.aggregate([
//                     { $match: { type: "Invite" } },
//                     {
//                         $lookup: {
//                             from: 'template_media_master',
//                             localField: '_id',
//                             foreignField: 'template_id',
//                             as: 'media'
//                         }
//                     }
//                 ])
//                 templateMsg = findEvent
//             }

//             invite.description = templateMsg.length > 0 ? templateMsg[0].description : '',
//         }
//         return res.send(formatter.formatResponse(inviteDetail.length > 0 ? inviteDetail[0] : {}, 1, "data_success", true))

//     } catch (errorCode) {
//         return res.send(formatter.formatResponse({}, 0, errorCode, false))
//     }
// }

userHomeController.inviteDetails = async (req, res) => {
    const { event_id } = req.body;

    try {
        // Check if the event exists and is valid
        const eventExist = await EventMaster.findOne({
            _id: ObjectId(event_id),
            deleted_at: null,
            freeze_at: null
        });

        if (!eventExist) {
            return res.send(formatter.formatResponse({}, 4, 'event_not_found', false));
        }

        // Retrieve invite details
        const inviteDetail = await GuestMaster.aggregate([
            {
                $match: {
                    event_id: ObjectId(event_id),
                    user_id: ObjectId(req.user._id),
                    deleted_at: null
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
                            $project: {
                                event_date: 1,
                                start_time: 1,
                                end_time: 1,
                                event_name: 1,
                            }
                        }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'user_id',
                    foreignField: '_id',
                    as: 'userDetails',
                    pipeline: [
                        {
                            $project: {
                                user_name: 1,
                                profile: { $concat: [global.APP_URL, '/public/profile/', '$profile'] }
                            }
                        }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'venue_id',
                    foreignField: '_id',
                    as: 'venueDetails',
                    pipeline: [
                        {
                            $project: {
                                user_name: "$company_name",
                                company_name: 1
                            }
                        }
                    ]
                }
            },
            { $unwind: { path: '$eventDetails', preserveNullAndEmptyArrays: true } },
            { $unwind: { path: '$userDetails', preserveNullAndEmptyArrays: true } },
            { $unwind: { path: '$venueDetails', preserveNullAndEmptyArrays: true } },
            {
                $project: {
                    event_id: 1,
                    guest: 1,
                    qr_code: 1,
                    status: 1,
                    approved_by: 1,
                    userDetails: 1,
                    venueDetails: 1,
                    eventDetails: 1
                }
            }
        ]);

        if (inviteDetail.length > 0) {
            const invite = inviteDetail[0];

            // Check if invite can be canceled
            const isCancel = await GuestMaster.findOne({
                _id: invite._id,
                user_id: invite.userDetails?._id,
                event_id: invite.eventDetails?._id,
                status: "pending"
            });

            invite.is_cancel = isCancel ? false : true;

            // Fetch template description
            let templateMsg;
            const findVenue = await CustomTemplateMaster.aggregate([
                { $match: { venue_id: ObjectId(invite.venueDetails?._id), type: "Invite" } },
                {
                    $lookup: {
                        from: 'template_media_master',
                        localField: '_id',
                        foreignField: 'custom_template_id',
                        as: 'media'
                    }
                }
            ]);

            if (findVenue.length > 0) {
                templateMsg = findVenue[0];
            } else {
                const findEvent = await TemplateMaster.aggregate([
                    { $match: { type: "Invite" } },
                    {
                        $lookup: {
                            from: 'template_media_master',
                            localField: '_id',
                            foreignField: 'template_id',
                            as: 'media'
                        }
                    }
                ]);

                templateMsg = findEvent.length > 0 ? findEvent[0] : null;
            }

            if (templateMsg?.description) {
                invite.description = templateMsg.description.replace(
                    '[Venue Name]',
                    invite.venueDetails?.company_name || 'Venue'
                );
            } else {
                invite.description = '';
            }

            // invite.description = templateMsg?.description || '';
        } else {
            await NotificationMaster.deleteOne({ event_id: event_id, receiver_id: req.user._id });
            return res.send(formatter.formatResponse({}, 0, 'remove_invitation', false));
        }

        await GuestMaster.updateOne({
            event_id: ObjectId(event_id),
            user_id: ObjectId(req.user._id),
            deleted_at: null
        }, { $set: { is_seen: true } });

        await AdminNotificationMaster.deleteMany({ event_id: event_id, sender_id: req.user._id, notiType: "Unopened Invites" });

        return res.send(formatter.formatResponse(inviteDetail.length > 0 ? inviteDetail[0] : {}, 1, "data_success", true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

userHomeController.cancelInvitation = async (req, res) => {
    let { user_id, event_id, invitation_id } = req.body;
    try {
        let eventExist = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null });
        if (!eventExist) {
            return res.send(formatter.formatResponse({}, 4, 'event_not_found', false));
        }

        let userDetails = await UserMaster.findOne({ _id: user_id, deleted_at: null, freeze: false });
        if (!userDetails) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
        }

        let inviteData = await GuestMaster.findOne({ user_id: ObjectId(user_id), event_id: ObjectId(event_id) });
        if (!inviteData) {
            return res.send(formatter.formatResponse({}, 0, 'invitation_not_found', false));
        }

        // let sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        // if (new Date(inviteData.created_at) < sixHoursAgo) {
        //     return res.send(formatter.formatResponse({}, 0, 'you_are_late', false));
        // }

        await GuestMaster.deleteMany({ user_id: ObjectId(user_id), event_id: ObjectId(event_id) });

        await NotificationMaster.deleteOne({ _id: invitation_id });

        await NotificationMaster.deleteOne({ event_id: event_id, receiver_id: req.user._id, notiType: "Invited" });

        let eventUpdated = await EventMaster.findOneAndUpdate({ _id: event_id }, { is_full: false, event_status: "" });

        await AdminNotificationMaster.create({
            receiver_id: commonConfig.admin_id,
            sender_id: user_id,
            event_id: event_id,
            msg: "cancel by member",
            notiType: 'Cancel Guest',
        })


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

        let availableSpot = eventExist.number_of_guest - currentAcceptedCount;
        // console.log("userHomeController.cancelInvitation= ~ availableSpot:", availableSpot)
        // console.log("userHomeController.cancelInvitation= ~ eventExist.is_full:", eventExist.is_full)
        if (availableSpot > 0 && eventExist.is_full == true && eventExist.event_status == "") {
            await EventMaster.findOneAndUpdate({ _id: event_id }, { is_full: false })
        }

        await ProfileScoreMaster.findOneAndUpdate({ user_id: user_id }, { $inc: { 'engagement.score': -2 } }, { new: true });

        return res.send(formatter.formatResponse({}, 1, "cancel_invitation", true));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
};

userHomeController.getAllOffer = async (req, res) => {
    const { page = 1, limit = 10, search } = req.body;
    let skip = (page - 1) * limit;

    try {
        let searchCriteria;
        if (search) {
            searchCriteria = {
                $or: [
                    { brand_name: { $regex: search, $options: 'i' } },
                    { offer_code: { $regex: search, $options: 'i' } },
                    { offer_description: { $regex: search, $options: 'i' } }
                ]
            }
        };

        let totalRecords = await OfferMaster.countDocuments(searchCriteria);
        let offers = await OfferMaster.find(searchCriteria).sort({ created_at: -1 }).skip(skip).limit(parseInt(limit));

        let result = {
            totalRecords: totalRecords,
            events: offers
        }

        let extraData = { totalRecords: 0 }
        if (result.totalRecords) {
            extraData = { totalRecords: result.totalRecords };
            delete result.totalRecords;
        }


        return res.send(formatter.formatResponse(result, 1, 'list_success', true, extraData));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

userHomeController.customTemplate = async (req, res) => {
    const { template_id } = req.body;

    try {

        let findTemplate = await TemplateMaster.findOne({ _id: ObjectId(template_id) });
        if (!findTemplate) {
            return res.send(formatter.formatResponse({}, 0, 'template_not_found', false));
        }

        let templateDtl = await TemplateMaster.aggregate([
            { $match: { _id: ObjectId(template_id) } },
            {
                $lookup: {
                    from: 'template_media_master',
                    localField: '_id',
                    foreignField: 'template_id',
                    as: 'media_details',
                    pipeline: [
                        {
                            $project: {
                                image: { $concat: [global.APP_URL, '/public/template_image/', '$image'] },
                                type: 1
                            }
                        }]
                }
            }
        ]);


        return res.send(formatter.formatResponse(templateDtl.length > 0 ? templateDtl[0] : {}, 1, 'data_success', true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

userHomeController.cancelEventTemplate = async (req, res) => {
    let { event_id } = req.body;
    try {

        let eventDetails = await EventMaster.findOne({ _id: event_id });
        // if (!eventDetails) {
        //     return res.send(formatter.formatResponse({}, 4, 'event_not_found', false));
        // }

        let templateMsg;
        let findVenue = await CustomTemplateMaster.aggregate([
            { $match: { venue_id: ObjectId(eventDetails.venue_id), type: "Cancel Event" } },
            {
                $lookup: {
                    from: 'template_media_master',
                    localField: '_id',
                    foreignField: 'custom_template_id',
                    as: 'media'
                }
            }
        ])
        if (findVenue.length > 0) {
            templateMsg = findVenue
        } else {
            let findEvent = await TemplateMaster.aggregate([
                { $match: { type: "Cancel Event" } },
                {
                    $lookup: {
                        from: 'template_media_master',
                        localField: '_id',
                        foreignField: 'template_id',
                        as: 'media'
                    }
                }
            ])
            templateMsg = findEvent
        }

        const result = {
            templateMsg: templateMsg.length > 0 ? templateMsg[0] : {},
            reason: eventDetails?.reason,
            description: eventDetails?.description
        }
        return res.send(formatter.formatResponse(result, 1, 'data_success', true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

userHomeController.unReadChatCount = async (req, res) => {
    let { user_id } = req.body
    try {

        let unReadCount = await MessageMaster.find({ receiverId: user_id, senderId: commonConfig.admin_id, seen: 'false' });

        return res.send(formatter.formatResponse({ unReadCount: unReadCount.length }, 1, 'data_success', true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}
userHomeController.readChat = async (req, res) => {
    let { user_id } = req.body
    try {
        await MessageMaster.updateMany({ receiverId: user_id, senderId: commonConfig.admin_id, seen: 'false' }, { seen: 'true' }, { new: true });

        return res.send(formatter.formatResponse({}, 1, "read_notification", true))
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userHomeController.eventReminderData = async (req, res) => {
    try {
        const { event_id } = req.body;

        const eventDetails = await EventMaster.findOne({ _id: event_id })
            .select('event_name event_date start_time end_time end_date venue_id')
            .populate({
                path: 'venue_id',
                match: { deleted_at: null },
                select: 'user_name last_name company_name'
            })
            .lean();

        if (!eventDetails) {
            return res.send(formatter.formatResponse({}, 0, 'Event not found', false));
        }

        // Rename `venue_id` to `venue_data`
        eventDetails.venue_data = eventDetails.venue_id;
        delete eventDetails.venue_id;

        return res.send(formatter.formatResponse(eventDetails, 1, 'Event details fetched successfully', true));

    } catch (error) {
        console.error(error);
        return res.send(formatter.formatResponse({}, 0, 'Something went wrong', false));
    }
}

userHomeController.notifyRejectedData = async (req, res) => {
    try {
        const { notificationId } = req.body;

        const notification = await NotificationMaster.findOne(
            { _id: notificationId },
            { sugest_event: 1 }
        ).lean();

        if (!notification || !notification.sugest_event || notification.sugest_event.length === 0) {
            return res.send(formatter.formatResponse({}, 0, 'No suggested events found', false));
        }

        const matchCategory = {
            _id: { $in: notification.sugest_event },
        };

        const eventList = await EventMaster.aggregate([
            { $match: matchCategory },
            {
                $addFields: {
                    formattedDate: {
                        $dateToString: {
                            format: "%Y-%m-%dT%H:%M",
                            date: "$event_date",
                            timezone: "UTC"
                        }
                    }
                }
            },
            {
                $match: {
                    deleted_at: null,
                    freeze_at: null,
                    status: 'publish'
                }
            },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'venue_id',
                    foreignField: '_id',
                    as: 'venueDetails',
                    pipeline: [
                        {
                            $project: {
                                profile: {
                                    $cond: {
                                        if: { $ifNull: ["$profile", false] },
                                        then: { $concat: [global.APP_URL, '/public/profile/', '$profile'] },
                                        else: ''
                                    }
                                }
                            }
                        }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'event_image_master',
                    let: { eventId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ['$event_id', '$$eventId'] }
                            }
                        },
                        {
                            $project: {
                                image: {
                                    $concat: [global.APP_URL, '/public/eventImage/', '$image']
                                }
                            }
                        }
                    ],
                    as: 'eventImages'
                }
            },
            {
                $lookup: {
                    from: 'venue_image_master',
                    localField: 'venue_id',
                    foreignField: 'user_id',
                    as: 'venueImages',
                    pipeline: [
                        {
                            $project: {
                                image: {
                                    $concat: [global.APP_URL, '/public/profile/', '$image']
                                }
                            }
                        }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    let: { event_id: "$_id", user_id: req.user._id },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$event_id", "$$event_id"] },
                                        { $eq: ["$user_id", "$$user_id"] },
                                        { $eq: ["$deleted_at", null] },
                                        { $ne: ["$status", "rejected"] }
                                    ]
                                }
                            }
                        },
                        {
                            $project: {
                                _id: 1,
                                status: 1
                            }
                        }
                    ],
                    as: "guest_data"
                }
            },
            {
                $lookup: {
                    from: 'guest_master',
                    localField: '_id',
                    foreignField: 'event_id',
                    as: 'guests',
                    pipeline: [
                        {
                            $match: {
                                status: { $in: ['accepted', 'unattended', 'pending'] }
                            }
                        }
                    ]
                }
            },
            {
                $addFields: {
                    isAlreadyGuest: { $gt: [{ $size: "$guest_data" }, 0] },
                    isInvited: {
                        $gt: [
                            {
                                $size: {
                                    $filter: {
                                        input: "$guest_data",
                                        as: "guest",
                                        cond: { $eq: ["$$guest.status", "accepted"] }
                                    }
                                }
                            },
                            0
                        ]
                    },
                    is_event_full: {
                        $gte: [{ $size: "$guests" }, "$number_of_guest"]
                    }
                }
            },
            {
                $project: {
                    venue_id: 1,
                    venueProfile: {
                        $ifNull: [{ $arrayElemAt: ["$venueDetails.profile", 0] }, ""]
                    },
                    category: 1,
                    event_name: 1,
                    event_date: 1,
                    start_time: 1,
                    end_time: 1,
                    event_location: 1,
                    eventImages: 1,
                    venueImages: 1,
                    start_registration_date: 1,
                    event_status: 1,
                    isAlreadyGuest: 1,
                    isInvited: 1,
                    is_event_full: 1,
                    show_status: {
                        $switch: {
                            branches: [
                                { case: { $eq: ["$isInvited", true] }, then: "Invited" },
                                { case: { $eq: ["$is_event_full", true] }, then: "Fully Booked" },
                                { case: { $eq: ["$event_status", "Closed"] }, then: "Closed" },
                                { case: { $eq: ["$isAlreadyGuest", true] }, then: "Request Pending" }
                            ],
                            default: "Apply"
                        }
                    }
                }
            },
            { $sort: { event_date: 1 } }
        ]);

        return res.send(formatter.formatResponse({ events: eventList }, 1, 'Suggested events fetched successfully', true));
    } catch (error) {
        console.error(error);
        return res.send(formatter.formatResponse({}, 0, 'Something went wrong', false));
    }
};


userHomeController.getDashboardMetrics = async (req, res) => {
    try {
        const user_id = req?.user?._id;
        const { from, to, is_overall } = req.body;

        // 1. Find all matching event_ids based on venue and event_date range
        let eventMatch = {
            venue_id: user_id,
            deleted_at: null
        };

        if (is_overall) {
            eventMatch = {
                deleted_at: null
            };
        }

        if (from && to) {
            eventMatch.event_date = {
                $gte: new Date(from),
                $lte: new Date(to)
            };
        }

        const eventIds = await EventMaster.distinct('_id', eventMatch);

        // 2. Prepare base match for GuestMaster using those eventIds
        let guestMatch = {
            venue_id: user_id,
            deleted_at: null,
            event_id: { $in: eventIds }
        };

        if (is_overall) {
            guestMatch = {
                deleted_at: null,
                event_id: { $in: eventIds }
            };
        }

        // 3. Hosted Guests (status: accepted, attended, unattended)
        const hostedGuestsCount = await GuestMaster.distinct('user_id', {
            ...guestMatch,
            status: { $in: ['accepted', 'attended', 'unattended'] }
        });

        // 4. Guests Declined (status: rejected)
        const guestsDeclinedCountaa = await GuestMaster.distinct('user_id', {
            ...guestMatch,
            status: 'rejected'
        });

        // 5. Potential Reach (all guest records in those events)
        const potentialReachCountaa = await GuestMaster.distinct('user_id', guestMatch);

        const potentialReachCountarr = await UserMaster.find({
            _id: { $in: potentialReachCountaa },
            followers: { $ne: null }
        }).select('followers');

        const potentialReachCount = potentialReachCountarr.reduce((acc, user) => {
            const followers = parseInt(user.followers) || 0;
            return acc + followers;
        }, 0);

        // 7. Social Reach (followers from those users)
        const socialUsers = await UserMaster.find({
            _id: { $in: hostedGuestsCount },
            followers: { $ne: null }
        }).select('followers');

        const socialReach = socialUsers.reduce((acc, user) => {
            const followers = parseInt(user.followers) || 0;
            return acc + followers;
        }, 0);

        // 8. Global Reach (distinct countries of these users)
        const countries = await UserMaster.distinct('country', {
            _id: { $in: hostedGuestsCount },
        });

        const globalReach = countries.length;

        // 9. Imposter Profiles (hardcoded or your logic here)
        const imposterProfilesCount = await GuestMaster.distinct('user_id', {
            ...guestMatch,
            score_status: { $in: ["imposter_profile"] }
        });

        // 10. Blacklisted Guests in these events
        let blacklistedUserIds;

        if (is_overall) {
            blacklistedUserIds = await BlackListMemberMaster.distinct('user_id', {
                deleted_at: null,
            });
        } else {
            blacklistedUserIds = await BlackListMemberMaster.distinct('user_id', {
                venue_id: user_id,
                deleted_at: null,
            });
        }

        // Final Response
        return res.status(200).json({
            success: true,
            data: {
                hostedGuests: hostedGuestsCount.length,
                guestsDeclined: guestsDeclinedCountaa.length,
                potentialReach: potentialReachCount,
                socialReach,
                globalReach,
                imposterProfiles: imposterProfilesCount.length,
                blacklisted: blacklistedUserIds.length
            }
        });

    } catch (error) {
        console.error("Dashboard Metrics Error:", error);
        return res.status(500).json({ success: false, message: "Server Error" });
    }
};

userHomeController.getCompletedEvents = async (req, res) => {
    try {
        const {
            venue_id = req?.user?._id,
            page,
            limit,
            from,
            to,
            is_overall
        } = req.body;

        if (!is_overall && !venue_id) {
            return res.status(400).json({
                status: false,
                message: "venue_id is required"
            });
        }

        const currentDate = new Date();

        let matchStage = {
            deleted_at: null,
            freeze_at: null,
            status: "publish",
            ...(is_overall ? {} : { venue_id: new mongoose.Types.ObjectId(venue_id) })
        };

        // Always filter only completed events
        if (from && to) {
            matchStage.event_date = {
                $gte: new Date(from),
                $lte: new Date(to),
                $lt: currentDate
            };
        } else {
            matchStage.event_date = { $lt: currentDate };
        }

        const aggregationPipeline = [
            { $match: matchStage },
            {
                $lookup: {
                    from: "guest_master",
                    let: { eventId: "$_id" },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$event_id", "$$eventId"] },
                                deleted_at: null,
                                status: { $in: ["accepted", "attended", "unattended", "rejected"] }
                            }
                        },
                        {
                            $group: {
                                _id: "$status",
                                count: { $sum: 1 }
                            }
                        }
                    ],
                    as: "guestStats"
                }
            },
            {
                $addFields: {
                    number_of_guests: {
                        $reduce: {
                            input: "$guestStats",
                            initialValue: 0,
                            in: {
                                $cond: [
                                    { $in: ["$$this._id", ["accepted", "attended", "unattended"]] },
                                    { $add: ["$$value", "$$this.count"] },
                                    "$$value"
                                ]
                            }
                        }
                    },
                    number_declined: {
                        $reduce: {
                            input: "$guestStats",
                            initialValue: 0,
                            in: {
                                $cond: [
                                    { $eq: ["$$this._id", "rejected"] },
                                    { $add: ["$$value", "$$this.count"] },
                                    "$$value"
                                ]
                            }
                        }
                    },
                    date_time: {
                        $dateToString: {
                            format: "%Y-%m-%d %H:%M",
                            date: "$event_date"
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    event_id: "$_id",
                    event_name: 1,
                    number_of_guests: 1,
                    number_declined: 1,
                    date_time: 1
                }
            },
            { $sort: { event_date: -1 } }
        ];

        // Optional pagination
        if (page && limit) {
            const skip = (parseInt(page) - 1) * parseInt(limit);
            aggregationPipeline.push({ $skip: skip });
            aggregationPipeline.push({ $limit: parseInt(limit) });
        }

        const events = await EventMaster.aggregate(aggregationPipeline);

        const total = await EventMaster.countDocuments(matchStage);

        return res.status(200).json({
            status: true,
            message: "Completed events fetched successfully",
            data: events,
            pagination: page && limit
                ? {
                    total,
                    page: Number(page),
                    limit: Number(limit),
                    pages: Math.ceil(total / limit)
                }
                : undefined
        });

    } catch (err) {
        console.error("Error in getCompletedEvents:", err);
        return res.status(500).json({
            status: false,
            message: "Internal server error"
        });
    }
};

userHomeController.getGuestsByEventId = async (req, res) => {
    try {
        const { event_id, page = 1, limit = 10 } = req.body;

        if (!event_id) {
            return res.status(400).json({
                status: false,
                message: "event_id is required"
            });
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const guestList = await GuestMaster.aggregate([
            {
                $match: {
                    event_id: mongoose.Types.ObjectId(event_id),
                    deleted_at: null
                }
            },
            {
                $lookup: {
                    from: "user_master",
                    localField: "user_id",
                    foreignField: "_id",
                    as: "userDetails"
                }
            },
            { $unwind: "$userDetails" },
            {
                $project: {
                    _id: 0,
                    name: "$userDetails.user_name",
                    last_name: "$userDetails.last_name",
                    followers: "$userDetails.followers",
                    profile: {
                        $cond: {
                            if: { $ifNull: ["$userDetails.profile", false] },
                            then: { $concat: [APP_URL, "/public/profile/", "$userDetails.profile"] },
                            else: ""
                        }
                    },
                    status: "$status"
                }
            },
            { $skip: skip },
            { $limit: parseInt(limit) }
        ]);

        const totalCount = await GuestMaster.countDocuments({
            event_id: mongoose.Types.ObjectId(event_id),
            deleted_at: null
        });

        return res.status(200).json({
            status: true,
            message: "Guest list fetched successfully",
            data: guestList,
            pagination: {
                total: totalCount,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(totalCount / limit)
            }
        });
    } catch (err) {
        console.error("Error in getGuestsByEventId:", err);
        return res.status(500).json({
            status: false,
            message: "Something went wrong",
            error: err.message
        });
    }
};

userHomeController.getGloblereachList = async (req, res) => {
    try {

        const { user_id = req?.user?._id, from, to, is_overall } = req?.body;

        let eventMatch = {
            venue_id: user_id,
            deleted_at: null
        };

        if (is_overall) {
            eventMatch = {
                deleted_at: null
            };
        }


        if (from && to) {
            eventMatch.event_date = {
                $gte: new Date(from),
                $lte: new Date(to)
            };
        }

        const eventIds = await EventMaster.distinct('_id', eventMatch);

        let guestMatch = {
            venue_id: user_id,
            deleted_at: null,
            event_id: { $in: eventIds }
        };

        if (is_overall) {
            guestMatch = {
                deleted_at: null
            };
        }

        const attendedGuestUserIds = await GuestMaster.distinct('user_id', {
            ...guestMatch,
            status: { $in: ['accepted', 'attended', 'unattended'] }
        });

        const countries = await UserMaster.distinct('country', {
            _id: { $in: attendedGuestUserIds },
            deleted_at: null,
            freeze: false
        });

        // Final Response
        return res.status(200).json({
            success: true,
            data: countries
        });
    } catch (error) {
        console.error("Error in getGloblereachList:", err);
        return res.status(500).json({
            status: false,
            message: "Internal server error"
        });
    }
}

userHomeController.getImposterProfileList = async (req, res) => {
    try {
        const { user_id = req?.user?._id, from, to, is_overall } = req?.body;

        let eventMatch = {
            venue_id: user_id,
            deleted_at: null
        };

        if (is_overall) {
            eventMatch = {
                deleted_at: null
            };
        }

        if (from && to) {
            eventMatch.event_date = {
                $gte: new Date(from),
                $lte: new Date(to)
            };
        }

        const eventIds = await EventMaster.distinct('_id', eventMatch);

        let guestMatch = {
            venue_id: mongoose.Types.ObjectId(user_id),
            deleted_at: null,
            event_id: { $in: eventIds },
            score_status: { $in: ["imposter_profile"] }
        };

        if (is_overall) {
            guestMatch = {
                deleted_at: null,
                event_id: { $in: eventIds },
                score_status: { $in: ["imposter_profile"] }
            };
        }

        const imposterList = await GuestMaster.aggregate([
            { $match: guestMatch },
            {
                $group: {
                    _id: "$user_id",
                    doc: { $first: "$$ROOT" }
                }
            },
            {
                $lookup: {
                    from: 'user_master',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            { $unwind: '$user' },
            {
                $project: {
                    _id: 0,
                    name: {
                        $concat: [
                            { $substrCP: ["$user.user_name", 0, 1] },
                            {
                                $cond: {
                                    if: { $gt: [{ $strLenCP: "$user.last_name" }, 0] },
                                    then: { $substrCP: ["$user.last_name", 0, 1] },
                                    else: ""
                                }
                            }
                        ]
                    },
                    pictures: {
                        $cond: {
                            if: { $ne: ["$user.profile", ""] },
                            then: { $concat: [APP_URL, "/public/profile/", "$user.profile"] },
                            else: ""
                        }
                    },
                    followers: {
                        $cond: {
                            if: { $eq: [{ $type: "$user.followers" }, "string"] },
                            then: "$user.followers",
                            else: { $toString: "$user.followers" }
                        }
                    }
                }
            }
        ]);

        return res.status(200).json({
            status: true,
            message: "Imposter profile list fetched successfully",
            data: imposterList
        });

    } catch (error) {
        console.error("getImposterProfileList Error:", error);
        return res.status(500).json({ success: false, message: "Server Error" });
    }
};

userHomeController.getExportData = async (req, res) => {
    try {
        const { user_id = req?.user?._id, from, to } = req?.body;

        // 1. Find all matching event_ids based on venue and event_date range
        let eventMatch = {
            deleted_at: null
        };

        if (from && to) {
            eventMatch.event_date = {
                $gte: new Date(from),
                $lte: new Date(to)
            };
        }

        const eventIds = await EventMaster.distinct('_id', eventMatch);

        // 2. Prepare base match for GuestMaster using those eventIds
        let guestMatch = {
            venue_id: user_id,
            deleted_at: null,
            event_id: { $in: eventIds }
        };

        // 3. Hosted Guests (status: accepted, attended, unattended)
        const hostedGuestsCount = await GuestMaster.distinct('user_id', {
            ...guestMatch,
            status: { $in: ['accepted', 'attended', 'unattended'] }
        });

        // 4. Guests Declined (status: rejected)
        const guestsDeclinedCountaa = await GuestMaster.distinct('user_id', {
            ...guestMatch,
            status: 'rejected'
        });

        // 5. Potential Reach (all guest records in those events)
        const potentialReachCountaa = await GuestMaster.distinct('user_id', guestMatch);

        const potentialReachCountarr = await UserMaster.find({
            _id: { $in: potentialReachCountaa },
            followers: { $ne: null }
        }).select('followers');

        const potentialReachCount = potentialReachCountarr.reduce((acc, user) => {
            const followers = parseInt(user.followers) || 0;
            return acc + followers;
        }, 0);

        // 7. Social Reach (followers from those users)
        const socialUsers = await UserMaster.find({
            _id: { $in: hostedGuestsCount },
            followers: { $ne: null }
        }).select('followers');

        const socialReach = socialUsers.reduce((acc, user) => {
            const followers = parseInt(user.followers) || 0;
            return acc + followers;
        }, 0);

        // 8. Global Reach (distinct countries of these users)
        const countries = await UserMaster.distinct('country', {
            _id: { $in: hostedGuestsCount },
        });

        const globalReach = countries.length;

        // 9. Imposter Profiles (hardcoded or your logic here)
        const imposterProfilesCount = await GuestMaster.distinct('user_id', {
            ...guestMatch,
            score_status: { $in: ["imposter_profile"] }
        });

        // 10. Blacklisted Guests in these events
        const blacklistedUserIds = await BlackListMemberMaster.distinct('user_id', {
            venue_id: user_id,
            deleted_at: null,
        });

        const currentDate = new Date();

        let matchStage = {
            deleted_at: null,
            freeze_at: null,
            status: "publish",
            venue_id: new mongoose.Types.ObjectId(user_id)
        };

        // Always filter only completed events
        if (from && to) {
            matchStage.event_date = {
                $gte: new Date(from),
                $lte: new Date(to),
                $lt: currentDate
            };
        } else {
            matchStage.event_date = { $lt: currentDate };
        }

        const aggregationPipeline = [
            { $match: matchStage },
            {
                $lookup: {
                    from: "guest_master",
                    let: { eventId: "$_id" },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$event_id", "$$eventId"] },
                                deleted_at: null,
                                status: { $in: ["accepted", "attended", "unattended", "rejected"] }
                            }
                        },
                        {
                            $group: {
                                _id: "$status",
                                count: { $sum: 1 }
                            }
                        }
                    ],
                    as: "guestStats"
                }
            },
            {
                $addFields: {
                    number_of_guests: {
                        $reduce: {
                            input: "$guestStats",
                            initialValue: 0,
                            in: {
                                $cond: [
                                    { $in: ["$$this._id", ["accepted", "attended", "unattended"]] },
                                    { $add: ["$$value", "$$this.count"] },
                                    "$$value"
                                ]
                            }
                        }
                    },
                    number_declined: {
                        $reduce: {
                            input: "$guestStats",
                            initialValue: 0,
                            in: {
                                $cond: [
                                    { $eq: ["$$this._id", "rejected"] },
                                    { $add: ["$$value", "$$this.count"] },
                                    "$$value"
                                ]
                            }
                        }
                    },
                    date_time: {
                        $dateToString: {
                            format: "%Y-%m-%d %H:%M",
                            date: "$event_date"
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    event_id: "$_id",
                    event_name: 1,
                    number_of_guests: 1,
                    number_declined: 1,
                    date_time: 1
                }
            },
            { $sort: { event_date: -1 } }
        ];

        const events = await EventMaster.aggregate(aggregationPipeline);

        let eventMatchForImporter = {
            venue_id: user_id,
            deleted_at: null
        };

        if (from && to) {
            eventMatchForImporter.event_date = {
                $gte: new Date(from),
                $lte: new Date(to)
            };
        }

        const eventIdsForImporter = await EventMaster.distinct('_id', eventMatchForImporter);

        let guestMatchForImporter = {
            venue_id: mongoose.Types.ObjectId(user_id),
            deleted_at: null,
            event_id: { $in: eventIdsForImporter },
            score_status: { $in: ["imposter_profile"] }
        };

        const imposterList = await GuestMaster.aggregate([
            { $match: guestMatchForImporter },
            {
                $group: {
                    _id: "$user_id",
                    doc: { $first: "$$ROOT" }
                }
            },
            {
                $lookup: {
                    from: 'user_master',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            { $unwind: '$user' },
            {
                $project: {
                    _id: 0,
                    name: {
                        $concat: [
                            { $substrCP: ["$user.user_name", 0, 1] },
                            {
                                $cond: {
                                    if: { $gt: [{ $strLenCP: "$user.last_name" }, 0] },
                                    then: { $substrCP: ["$user.last_name", 0, 1] },
                                    else: ""
                                }
                            }
                        ]
                    },
                    pictures: {
                        $cond: {
                            if: { $ne: ["$user.profile", ""] },
                            then: { $concat: [APP_URL, "/public/profile/", "$user.profile"] },
                            else: ""
                        }
                    },
                    followers: {
                        $cond: {
                            if: { $eq: [{ $type: "$user.followers" }, "string"] },
                            then: "$user.followers",
                            else: { $toString: "$user.followers" }
                        }
                    }
                }
            }
        ]);

        let eventMatchForCountry = {
            venue_id: user_id,
            deleted_at: null
        };

        if (from && to) {
            eventMatchForCountry.event_date = {
                $gte: new Date(from),
                $lte: new Date(to)
            };
        }

        const eventIdsForCountry = await EventMaster.distinct('_id', eventMatchForCountry);

        let guestMatchForCountry = {
            venue_id: user_id,
            deleted_at: null,
            event_id: { $in: eventIdsForCountry }
        };

        const attendedGuestUserIds = await GuestMaster.distinct('user_id', {
            ...guestMatchForCountry,
            status: { $in: ['accepted', 'attended', 'unattended'] }
        });

        const countrie = await UserMaster.distinct('country', {
            _id: { $in: attendedGuestUserIds },
            deleted_at: null,
            freeze: false
        });

        const matchCondition = {
            deleted_at: null,
            venue_id: new mongoose.Types.ObjectId(user_id)
        };

        const [blockedMembers] = await Promise.all([
            BlackListMemberMaster.aggregate([
                { $match: matchCondition },
                { $sort: { created_at: -1 } },
                {
                    $group: {
                        _id: '$user_id',
                        doc: { $first: '$$ROOT' }
                    }
                },
                { $replaceRoot: { newRoot: "$doc" } },
                {
                    $lookup: {
                        from: 'user_master',
                        localField: 'user_id',
                        foreignField: '_id',
                        as: 'member_details'
                    }
                },
                { $unwind: '$member_details' },
                {
                    $project: {
                        _id: 1,
                        user_id: 1,
                        venue_id: 1,
                        created_at: 1,
                        member_details: {
                            _id: '$member_details._id',
                            user_name: '$member_details.user_name',
                            last_name: '$member_details.last_name',
                            email: '$member_details.email',
                            phone: '$member_details.phone',
                            ccode: '$member_details.ccode',
                            followers: '$member_details.followers',
                            profile: {
                                $cond: {
                                    if: { $gt: ['$member_details.profile', ''] },
                                    then: { $concat: [publicPath, '$member_details.profile'] },
                                    else: ''
                                }
                            }
                        }
                    }
                }
            ])
        ]);

        const resData = {
            dashboard: {
                hostedGuests: hostedGuestsCount.length,
                guestsDeclined: guestsDeclinedCountaa.length,
                potentialReach: potentialReachCount,
                socialReach,
                globalReach,
                imposterProfiles: imposterProfilesCount.length,
                blacklisted: blacklistedUserIds.length
            },
            upcommingEvents: events,
            imposterList: imposterList,
            countries: countrie,
            blockedMembers
        }

        // Final Response
        return res.status(200).json({
            success: true,
            data: resData
        });
    } catch (error) {
        console.error("getExportData Error:", error);
        return res.status(500).json({ success: false, message: "Server Error" });
    }
}

module.exports = userHomeController;