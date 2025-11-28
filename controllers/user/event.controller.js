const eventController = {};
const fs = require('fs');
const path = require('path');
const moment = require('moment');
const ResponseFormatter = require('../../utils/response-formatter');
const commonConfig = require("../../config/common.config");
const { ObjectId } = require('mongodb')
const formatter = new ResponseFormatter();
const publicPath = basedir + "/public/";

const UserMaster = require("../../models/UserMaster");
const EventImageMaster = require('../../models/EventImageMaster');
const EventMaster = require('../../models/EventMaster');
const OfferEventMaster = require('../../models/OfferEventMaster');
const ConfigMaster = require('../../models/ConfigMaster');
const sendNotification = require('../../utils/sendNotification');
const GuestMaster = require('../../models/GuestMaster');
const CustomTemplateMaster = require('../../models/CustomTemplateMaster');
const TemplateMaster = require('../../models/TemplateMaster');
const encryptDecrypt = require('../../utils/EncryptDecrypt');
const EventLogMaster = require('../../models/EventLogMaster');
const { default: mongoose } = require('mongoose');
const messages = require('../../config/messages');
// const sendSMS = require('../utils/sendSMS');

eventController.getUserDetail = async (user_id) => {
    let checkUser = await UserMaster.findOne({ _id: user_id, deleted_at: null }).exec();
    return checkUser;
}

eventController.eventOfferList = async function (req, res) {
    try {
        let eventOffer = await OfferEventMaster.find({}, { offer_name: 1 }).sort({ created_at: -1 })
        return res.send(formatter.formatResponse({ eventOffer }, 1, "list_success", true));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

// function for date_of_month date find
eventController.convertMonthlyDate = (event_date, intervalMonths, targetDay) => {
    const eventDate = new Date(event_date);
    let targetMonth = eventDate.getMonth() + intervalMonths;
    let targetYear = eventDate.getFullYear();

    if (targetMonth > 11) {
        targetYear += Math.floor(targetMonth / 12);
        targetMonth = targetMonth % 12;
    }

    let targetDate = new Date(Date.UTC(targetYear, targetMonth, targetDay, 1, 30, 0));

    if (targetDate.getUTCDate() !== targetDay) {
        targetMonth += 1;
        if (targetMonth > 11) {
            targetYear += 1;
            targetMonth = 0;
        }
        targetDate = new Date(Date.UTC(targetYear, targetMonth, targetDay, 1, 30, 0));
    }

    return targetDate.toISOString();
}


eventController.createEvent = async function (req, res) {
    let { event_name, category, event_date, start_time, end_time, event_location, lat, long, reoccurrence, interval, on_days, week, day_of_week, date_of_month, month_date,
        is_selected_date, until, offering, number_of_guest, special_instructions, special_event, status, event_open_for_Registration, auto_select_member, dress_code, category_img } = req.body;
    try {

        let venueDtl = await UserMaster.findOne({ _id: req.user._id });
        if (venueDtl.create_event == false) {
            return res.send(formatter.formatResponse({}, 0, "Not_Allowed_to_create_event", false));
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
        if (date_of_month && date_of_month != "" && event_date && event_date != "") {
            reoccurenceMonthlyDate = eventController.convertMonthlyDate(event_date, interval ? Number(interval) : Number(1), date_of_month ? Number(date_of_month) : Number(1))
        } else {
            reoccurenceMonthlyDate = dateInUTC
        }


        let registrationDay = await ConfigMaster.findOne({})

        let fiveDaysBefore;
        if (event_open_for_Registration > 0 || !event_open_for_Registration || event_open_for_Registration == null) {
            if (event_date) {
                let eventDateMoment = moment.utc(event_date);

                fiveDaysBefore = eventDateMoment.subtract(Number(event_open_for_Registration ? event_open_for_Registration : registrationDay.event_open_registration_date), 'days').format('YYYY-MM-DDTHH:mm:ss.SSS[Z]');
            }
        } else {
            fiveDaysBefore = moment.utc(event_date).startOf('day').toISOString();
        }

        let eventCreate = await EventMaster.create({
            // venue_id: req.user._id,
            venue_id: venueDtl.super_venue_id == null ? req.user._id : venueDtl.super_venue_id,
            event_name,
            category,
            event_date,
            start_time,
            end_time,
            event_location,
            reoccurrence,
            interval,
            on_days,
            week,
            day_of_week,
            date_of_month: date_of_month ? reoccurenceMonthlyDate : dateInUTC,
            is_selected_date,
            month_date,
            until,
            location: {
                type: "Point",
                coordinates: [long, lat],
            },
            is_last: true,
            offering,
            number_of_guest,
            special_instructions,
            special_event,
            status,
            start_registration_date: fiveDaysBefore,
            event_open_for_Registration,
            auto_select_member,
            dress_code,
            category_img
        })

        // let imageIds = []
        // if (req.files.length > 0) {
        //     for (url of req.files) {
        //         if (url.fieldname == "event_image")
        //             let createdImage = await EventImageMaster.create({
        //                 event_id: eventCreate._id,
        //                 image: url.filename
        //             })
        //         imageIds.push(createdImage._id);
        //     }
        // }
        let imageIds = [];
        if (req.files.length > 0) {
            for (const url of req.files) {
                if (url.fieldname === "event_image") {
                    const createdImage = await EventImageMaster.create({
                        event_id: eventCreate._id,
                        image: url.filename,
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

        eventCreate._doc.category_img = `${global.APP_URL}/public/category/${eventCreate.category_img}`

        if (reoccurrence == "Daily" || reoccurrence == "Weekly") {
            await eventController.reoccurrenceEvent(eventCreate, imageIds)
        }

        // if (status == "publish") {
        //     let memberList = await UserMaster.find({ user_type: "member", deleted_at: null, freeze: false, is_admin_approved: 'approved' })

        //     for (member of memberList) {
        //         let notifiObj = {
        //             sender_id: req.user._id,
        //             receiver_id: member._id,
        //             event_id: eventCreate._id,
        //             msg: `${event_name} event organize`,
        //             notiType: 'New Event',
        //         }
        //         let pushNotification = true
        //         let device_token = member?.device_token
        //         let message = `${event_name} event organize`

        //         await sendNotification(notifiObj, pushNotification, device_token, message)
        //     }
        // }

        let resMsg = status == "publish" ? "event_create_success" : "event_saveDraft";
        return res.send(formatter.formatResponse(eventCreate, 1, resMsg, true));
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
    let { event_id, deleted_images, event_name, category, event_date, start_time, end_time, event_location, lat, long, reoccurrence, interval, on_days, week, day_of_week,
        date_of_month, month_date, is_selected_date, until, offering, number_of_guest, special_instructions, special_event, status, event_open_for_Registration,
        auto_select_member, dress_code, category_img } = req.body;
    try {

        let event = await EventMaster.findOne({ _id: event_id })
        if (!event) {
            return res.send(formatter.formatResponse({}, 4, "event_not_found", false));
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
            reoccurenceMonthlyDate = eventController.convertMonthlyDate(event_date ? event_date : event.event_date, interval ? Number(interval) : Number(event.interval), date_of_month ? Number(date_of_month) : Number(1))
        } else {
            reoccurenceMonthlyDate = dateInUTC
        }

        let existEvent = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
        if (!existEvent) {
            return res.send(formatter.formatResponse({}, 0, "event_not_found", false));
        }

        if (offering && offering.length > 0) {
            await EventMaster.findOneAndUpdate({ _id: event_id }, { offering: [] }, { new: true })
        }

        if (moment().utc().isAfter(existEvent.event_date)) {
            return res.send(formatter.formatResponse({}, 0, "past_event_not_edit", false));
        }

        let registrationDay = await ConfigMaster.findOne({})

        // let fiveDaysBefore;
        // if (event_date) {
        //     let eventDateMoment = moment.utc(event_date);

        //     fiveDaysBefore = eventDateMoment.subtract(Number(event_open_for_Registration && event_open_for_Registration != 0 ? event_open_for_Registration : registrationDay?.event_open_registration_date), 'days').format('YYYY-MM-DDTHH:mm:ss.SSS[Z]');
        // }
        let fiveDaysBefore;
        if (event_open_for_Registration > 0 || !event_open_for_Registration || event_open_for_Registration == null) {
            if (event_date) {
                let eventDateMoment = moment.utc(event_date);

                fiveDaysBefore = eventDateMoment.subtract(Number(event_open_for_Registration ? event_open_for_Registration : registrationDay.event_open_registration_date), 'days').format('YYYY-MM-DDTHH:mm:ss.SSS[Z]');
            }
        } else {
            fiveDaysBefore = moment.utc(event_date).startOf('day').toISOString();
        }

        let editEvent = await EventMaster.findOneAndUpdate({ _id: event_id }, {
            event_name,
            category,
            event_date,
            start_time,
            end_time,
            event_location,
            reoccurrence,
            interval,
            on_days,
            week,
            day_of_week,
            date_of_month: date_of_month ? reoccurenceMonthlyDate : dateInUTC,
            is_selected_date,
            month_date,
            until,
            location: {
                type: "Point",
                coordinates: [long, lat],
            },
            offering,
            number_of_guest,
            special_instructions,
            special_event,
            status,
            start_registration_date: fiveDaysBefore,
            event_open_for_Registration: event_open_for_Registration ? event_open_for_Registration : null,
            auto_select_member,
            dress_code,
            category_img,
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
            editEvent._doc.category_img = `${global.APP_URL}/public/category/${editEvent.category_img}`
        }
        // if (existEvent.status != "publish" && status == "publish") {
        //     let memberList = await UserMaster.find({ user_type: "member", deleted_at: null, freeze: false, is_admin_approved: 'approved' })

        //     for (member of memberList) {
        //         let notifiObj = {
        //             sender_id: req.user._id,
        //             receiver_id: member._id,
        //             event_id: event_id,
        //             msg: `${event_name} event organize`,
        //             notiType: 'New Event',
        //         }
        //         let pushNotification = true
        //         let device_token = member?.device_token
        //         let message = `${event_name} event organize`

        //         await sendNotification(notifiObj, pushNotification, device_token, message)
        //     }
        // }

        let resMsg = "event_update_success";
        if (event.status == "save_draft" && status == "publish") {
            resMsg = "event_published"
        }

        return res.send(formatter.formatResponse(editEvent, 1, resMsg, true));
    } catch (errorCode) {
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

eventController.eventDetailsOld = async function (req, res) {
    let { event_id } = req.body;
    try {

        let existEvent = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
        if (!existEvent) {
            return res.send(formatter.formatResponse({}, 4, "event_not_found", false));
        }

        let eventDtl = await EventMaster.aggregate([
            { $match: { _id: ObjectId(event_id) } },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'venue_id',
                    foreignField: '_id',
                    as: 'venueDetail',
                    pipeline: [
                        { $project: { user_name: 1, website: 1, instagram_handler: 1 } }
                    ]
                }
            },
            { $unwind: { path: '$venueDetail', preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: 'event_image_master',
                    localField: '_id',
                    foreignField: 'event_id',
                    as: 'eventImages',
                    pipeline: [
                        { $project: { image: { $concat: [global.APP_URL, '/public/eventImage/', '$image'] } } }
                    ]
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
            }
        ]);


        // let templateMsg;
        // let findVenue = await CustomTemplateMaster.findOne({ venue_id: existEvent.venue_id, type: "New Event" })
        // if (findVenue) {
        //     templateMsg = findVenue?.description
        // } else {
        //     let findEvent = await TemplateMaster.findOne({ type: "New Event" });
        //     templateMsg = findEvent?.description
        // }

        let memberDtl = await UserMaster.findOne({ _id: req.user._id });
        let is_already_signup = false;
        let isInvited = false;
        if (memberDtl.user_type == "member") {
            let alreadySignMeUp = await GuestMaster.findOne({ event_id: event_id, user_id: req.user._id, deleted_at: null, status: { $ne: "rejected" } });
            if (alreadySignMeUp) {
                is_already_signup = true;
                if (alreadySignMeUp.status === "accepted") {
                    isInvited = true
                }
            }

        }

        // let currentAcceptedGuests = await GuestMaster.aggregate([
        //     { $match: { event_id: ObjectId(event_id), status: 'accepted', deleted_at: null } },
        //     { $project: { guestSize: { $add: [1, { $size: '$guest' }] } } },
        //     { $group: { _id: null, total: { $sum: '$guestSize' } } }
        // ]);
        let currentAcceptedGuestsTotal = await GuestMaster.aggregate([
            {
                $match: {
                    event_id: ObjectId(event_id),
                    status: 'accepted',
                    deleted_at: null
                }
            },
            {
                $project: {
                    guestSize: { $size: '$guest' } // Get the size of each guest array
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$guestSize' } // Sum all guest sizes
                }
            }
        ]);

        // Check if the event is full based on guest count
        if (eventDtl.length > 0) {
            const event = eventDtl[0];
            event.is_event_full = (currentAcceptedGuestsTotal > 0 && event.number_of_guest <= currentAcceptedGuestsTotal);


            const totalGuests = currentAcceptedGuestsTotal > 0 ? currentAcceptedGuestsTotal : 0;
            event.avalible_spot = event.number_of_guest - totalGuests > 0 ? event.number_of_guest - totalGuests : 0;
            // event.description = templateMsg;
            event.is_already_signup = is_already_signup;
            event.isInvited = isInvited;
        }

        return res.send(formatter.formatResponse(eventDtl.length > 0 ? eventDtl[0] : {}, 1, "data_success", true));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

eventController.eventDetails = async function (req, res) {
    let { event_id } = req.body;

    try {
        let existEvent = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null });
        if (!existEvent) {
            return res.send(formatter.formatResponse({}, 4, "event_not_found", false));
        }

        let eventDtl = await EventMaster.aggregate([
            { $match: { _id: ObjectId(event_id) } },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'venue_id',
                    foreignField: '_id',
                    as: 'venueDetail',
                    pipeline: [
                        { $project: { user_name: 1, website: 1, instagram_handler: 1, google_review_link: 1, company_name: 1 } }
                    ]
                }
            },
            { $unwind: { path: '$venueDetail', preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: 'event_image_master',
                    localField: '_id',
                    foreignField: 'event_id',
                    as: 'eventImages',
                    pipeline: [
                        { $project: { image: { $concat: [global.APP_URL, '/public/eventImage/', '$image'] } } }
                    ]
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
                    let: { event_id: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$event_id', '$$event_id'] },
                                        { $eq: ['$status', 'accepted'] },
                                        { $eq: ['$deleted_at', null] }
                                    ]
                                }
                            }
                        },
                        {
                            $lookup: {
                                from: 'user_master',
                                localField: 'user_id',
                                foreignField: '_id',
                                as: 'userDetails'
                            }
                        },
                        { $unwind: '$userDetails' },
                        {
                            $project: {
                                _id: 0,
                                user_id: '$user_id',
                                user_name: '$userDetails.user_name',
                                profile: {
                                    $cond: {
                                        if: { $eq: ['$userDetails.profile', ''] },
                                        then: '',
                                        else: { $concat: [global.APP_URL, '/public/profile/', '$userDetails.profile'] }
                                    }
                                },
                                instagram_handler: '$userDetails.instagram_handler',
                                followers: '$userDetails.followers',
                                country: '$userDetails.country'
                            }
                        }
                    ],
                    as: 'acceptedUsers'
                }
            }
        ]);

        let memberDtl = await UserMaster.findOne({ _id: req.user._id });
        let is_already_signup = false;
        let isInvited = false;

        if (memberDtl.user_type == "member") {
            let alreadySignMeUp = await GuestMaster.findOne({
                event_id: event_id,
                user_id: req.user._id,
                deleted_at: null,
                status: { $ne: "rejected" }
            });
            if (alreadySignMeUp) {
                is_already_signup = true;
                if (alreadySignMeUp.status === "accepted") {
                    isInvited = true;
                }
            }
        }

        // Current accepted guests total
        let currentAcceptedGuestsTotal = await GuestMaster.aggregate([
            {
                $match: {
                    event_id: ObjectId(event_id),
                    status: 'accepted',
                    deleted_at: null
                }
            },
            {
                $project: {
                    guestSize: { $size: '$guest' }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$guestSize' }
                }
            }
        ]);

        // Total guest count regardless of status
        let totalGuestCountResult = await GuestMaster.aggregate([
            {
                $match: {
                    event_id: ObjectId(event_id),
                    deleted_at: null,
                    status: "accepted"
                }
            },
            {
                $project: {
                    guestSize: { $size: '$guest' }
                }
            },
            {
                $group: {
                    _id: null,
                    totalGuestCount: { $sum: '$guestSize' }
                }
            }
        ]);
        let guestCount = totalGuestCountResult.length > 0 ? totalGuestCountResult[0].totalGuestCount : 0;

        if (eventDtl.length > 0) {
            const event = eventDtl[0];
            const totalGuests = currentAcceptedGuestsTotal.length > 0 ? currentAcceptedGuestsTotal[0].total : 0;
            event.is_event_full = (event.number_of_guest <= totalGuests);
            event.avalible_spot = event.number_of_guest - totalGuests > 0 ? event.number_of_guest - totalGuests : 0;
            event.is_already_signup = is_already_signup;
            event.isInvited = isInvited;
            event.guestCount = guestCount; // ✅ Add guestCount inside event object

            // show_status logic
            event.show_status = "Apply";
            if (event.isInvited) {
                event.show_status = "Invited";
            } else if (event.is_event_full) {
                event.show_status = "Fully Booked";
            } else if (event.event_status === "Closed") {
                event.show_status = "Closed";
            } else if (event.is_already_signup) {
                event.show_status = "Request Pending";
            }

            if (event?.category_img) {
                event.category_img = global.APP_URL + '/public/category/' + event.category_img;
            }

            return res.send(formatter.formatResponse(event, 1, "data_success", true));
        }

        return res.send(formatter.formatResponse({}, 1, "data_success", true));

    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
};

//==============venue home page api publish event show
eventController.upcomingEvent = async function (req, res) {
    let { venue_id } = req.body;
    let page = req.body.page || 1
    let limit = req.body.limit || 10
    let type = req?.body?.type || "upcoming"
    try {

        let venueEvent = await UserMaster.findOne({ _id: venue_id })
        if (!venueEvent) {
            return res.send(formatter.formatResponse({}, 0, "invalidVenueId", false));
        }
        if (venueEvent.deleted_at != null) {
            return res.send(formatter.formatResponse({}, 0, "deleted_user", false));
        }
        if (venueEvent.freeze == true) {
            return res.send(formatter.formatResponse({}, 0, "freeze_user", false));
        }

        //====================================== if past event show from venue Side
        // let pastEventQuery = {}
        // if (type == "past"){
        //     pastEventQuery = {
        //         venue_id: ObjectId(venue_id),
        //         status: 'publish',
        //         deleted_at: null,
        //         freeze_at: null,
        //         $expr: {
        //             $lt: [
        //                 {
        //                     $dateFromParts: {
        //                         year: { $year: "$event_date" },
        //                         month: { $month: "$event_date" },
        //                         day: { $dayOfMonth: "$event_date" }
        //                     }
        //                 },
        //                 {
        //                     $dateFromParts: {
        //                         year: { $year: todayDate },
        //                         month: { $month: todayDate },
        //                         day: { $dayOfMonth: todayDate }
        //                     }
        //                 }
        //             ]
        //         }
        //     }
        // }

        let todayDate = new Date();

        const matchExpr =
            type === 'guest_list'
                ? {
                    $expr: {
                        $gte: [
                            { $add: ["$end_time", 1000 * 60 * 60 * 3] },
                            todayDate
                        ]
                    }
                }
                : {
                    end_time: { $gte: todayDate }
                };

        let upcomingEventCount = await EventMaster.aggregate([
            {
                $match: {
                    venue_id: ObjectId(venue_id),
                    status: 'publish',
                    deleted_at: null,
                    freeze_at: null,
                    ...matchExpr
                    // event_date: { $gte: todayDate }
                    // end_time: { $gte: todayDate }
                    //     $expr: {
                    //         $gte: [
                    //             {
                    //                 $dateFromParts: {
                    //                     year: { $year: "$event_date" },
                    //                     month: { $month: "$event_date" },
                    //                     day: { $dayOfMonth: "$event_date" }
                    //                 }
                    //             },
                    //             {
                    //                 $dateFromParts: {
                    //                     year: { $year: todayDate },
                    //                     month: { $month: todayDate },
                    //                     day: { $dayOfMonth: todayDate }
                    //                 }
                    //             }
                    //         ]
                    //     }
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
                $project: {
                    venueProfile: { $ifNull: [{ $arrayElemAt: ["$venueDetails.profile", 0] }, ""] },
                    event_name: 1,
                    event_date: 1,
                    start_time: 1,
                    end_time: 1,
                    event_location: 1,
                    eventImages: 1,
                    venueImages: 1,
                    event_status: 1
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

        return res.send(formatter.formatResponse(result, 1, "data_success", true, extraData));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

//==============saveDraft event show
eventController.saveDraftEventList = async function (req, res) {
    let { venue_id } = req.body;
    let page = req.body.page || 1
    let limit = req.body.limit || 10
    try {

        let venueEvent = await UserMaster.findOne({ _id: venue_id })
        if (!venueEvent) {
            return res.send(formatter.formatResponse({}, 0, "invalidVenueId", false));
        }
        if (venueEvent.deleted_at != null) {
            return res.send(formatter.formatResponse({}, 0, "deleted_user", false));
        }
        if (venueEvent.freeze == true) {
            return res.send(formatter.formatResponse({}, 0, "freeze_user", false));
        }

        // let todayDate = new Date()
        let upcomingEventCount = await EventMaster.aggregate([
            {
                $match: {
                    venue_id: ObjectId(venue_id),
                    status: 'save_draft',
                    deleted_at: null,
                    freeze_at: null,
                    // event_date: { $gte: todayDate }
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
                $project: {
                    venueProfile: { $ifNull: [{ $arrayElemAt: ["$venueDetails.profile", 0] }, ""] },
                    event_name: 1,
                    event_date: 1,
                    start_time: 1,
                    end_time: 1,
                    event_location: 1,
                    eventImages: 1,
                    venueImages: 1
                }
            },
            { $sort: { _id: -1 } }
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

        return res.send(formatter.formatResponse(result, 1, "data_success", true, extraData));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

eventController.dateWiseUpcomingEvent = async function (req, res) {
    let { venue_id, date } = req.body;
    let page = req.body.page || 1
    let limit = req.body.limit || 10
    let filter = req.body.filter;
    try {

        let matchCategory = {}
        if (filter && filter != "") {
            matchCategory.category = filter
        }

        if (venue_id && venue_id != "") {
            let venueEvent = await UserMaster.findOne({ _id: venue_id })
            if (venueEvent.deleted_at != null) {
                return res.send(formatter.formatResponse({}, 0, "deleted_user", false));
            }
            if (venueEvent.freeze == true) {
                return res.send(formatter.formatResponse({}, 0, "freeze_user", false));
            }
            if (!venueEvent) {
                return res.send(formatter.formatResponse({}, 0, "invalidVenueId", false));
            }
        }

        let matchQuery = {
            deleted_at: null,
            freeze_at: null,
        }
        if (venue_id && venue_id != "") {
            matchQuery.venue_id = ObjectId(venue_id);
        }


        let upcomingEventCount = await EventMaster.aggregate([
            { $match: matchCategory },
            {
                $addFields: {
                    formattedCreatedAt: {
                        $dateToString: { format: "%Y-%m-%d", date: "$event_date" }
                    }
                }
            },
            {
                $match: {
                    ...matchQuery,
                    formattedCreatedAt: date,
                    status: 'publish'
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
                                        { $ne: ["$status", "rejected"] },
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
                    }
                }
            },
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
                $project: {
                    venueProfile: { $ifNull: [{ $arrayElemAt: ["$venueDetails.profile", 0] }, ""] },
                    category: 1,
                    event_name: 1,
                    venue_id: 1,
                    event_date: 1,
                    start_time: 1,
                    end_time: 1,
                    event_location: 1,
                    eventImages: 1,
                    venueImages: 1,
                    is_full: 1,
                    event_status: 1,
                    isAlreadyGuest: 1,
                    isInvited: 1,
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
            },
            { $sort: { _id: -1 } }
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

        return res.send(formatter.formatResponse(result, 1, "data_success", true, extraData));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

eventController.closeEvent = async (req, res) => {
    const { event_id } = req.body;

    try {
        let guestList = await GuestMaster.find({
            event_id: event_id,
            is_mark: "false",
            status: "pending"
        }).populate('user_id', 'device_token');

        let event = await EventMaster.findOneAndUpdate({ _id: event_id }, { event_status: "Closed", is_full: true });

        // await EventLogMaster.create({
        //     event_id: event_id,
        //     user_id: req.user._id,
        //     status: 'Closed Event'
        // });

        let msg = `${event.event_name} is closed`;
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

                await sendNotification(notifiObj, pushNotification, device_token, msg)

            }
        }

        // let isMarkOnMember = await GuestMaster.find({ event_id: event_id,is_mark: "true", status: "pending" }).populate('user_id', 'device_token');
        // if (isMarkOnMember && isMarkOnMember.length > 0) {

        //     let message = `You have been invited to ${event?.event_name} event`;
        //     let notiType = "Invited In Event";

        //     for (guestData of isMarkOnMember) {

        //         let qr_code = `${guestData.user_id._id}_${event_id}_${guestData.venue_id}`;
        //         let encrypted_qr_code = await encryptDecrypt('encrypt', qr_code.toString());

        //         let notifiObj = {
        //             receiver_id: guestData.user_id._id,
        //             event_id: event_id,
        //             qr_code: encrypted_qr_code,
        //             is_status: "pending",
        //             msg: message,
        //             notiType: notiType,
        //         }
        //         let pushNotification = true
        //         let device_token = guestData.user_id.device_token

        //         await sendNotification(notifiObj, pushNotification, device_token, message)

        //     }
        // }
        await GuestMaster.updateMany({ event_id: event_id }, { status: "rejected" })
        return res.send(formatter.formatResponse({}, 1, 'event_closed', true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};



eventController.duplicateEvent = async (req, res) => {
    const { event_id } = req.body;

    try {
        let originalEvent = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null });
        if (!originalEvent) {
            return res.send(formatter.formatResponse({}, 0, "event_not_found", false));
        }

        let newEvent = await EventMaster.create({
            ...originalEvent.toObject(),
            _id: ObjectId(),
            is_full: false,
            event_status: "",
            created_at: new Date(),
            updated_at: new Date(),
        });

        return res.send(formatter.formatResponse(newEvent, 1, "event_duplicated_successfully", true));
    } catch (error) {
        console.error("Error in duplicateEvent: ", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};



// eventController.reoccurrenceEvent = async (eventObj, imagesIds) => {
//     try {
//         const {
//             event_name,
//             category,
//             start_time,
//             end_time,
//             event_location,
//             location,
//             reoccurrence,
//             interval,
//             until,
//             offering,
//             number_of_guest,
//             special_instructions,
//             special_event,
//             status,
//             auto_select_member,
//             venue_id,
//             on_days,
//             event_open_for_Registration
//         } = eventObj;

//         let { event_date } = eventObj;
//         const intervalValue = parseInt(interval) || 1;
//         const untilDate = new Date(until);

//         const calculateRegistrationDate = (eventDate) => {
//             if (event_open_for_Registration !== undefined && event_open_for_Registration !== null) {
//                 return moment.utc(eventDate).subtract(Number(event_open_for_Registration), "days").startOf("day").toISOString();
//             }
//             return moment.utc(eventDate).startOf("day").toISOString();
//         };


//         const duplicateImages = async (eventId, imagesIds) => {
//             console.log("imagesIds", imagesIds);
//             if (imagesIds && imagesIds.length > 0) {
//                 for (const imageId of imagesIds) {
//                     const originalImage = await EventImageMaster.findById(imageId);

//                     if (originalImage && originalImage.image) {
//                         // const originalFilePath = path.join(__dirname, "../public/eventImage", originalImage.image);
//                         const originalFilePath = global.basedir + "/public/eventImage/" + originalImage.image;

//                         // console.log("  ~ duplicateImages ~ fs.existsSync(originalFilePath):", fs.existsSync(originalFilePath))
//                         if (fs.existsSync(originalFilePath)) {
//                             console.log(`copy images`);
//                             const ext = path.extname(originalImage.image);
//                             const unique = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000;
//                             const newFileName = `img_${Date.now()}${unique}${ext}`;
//                             const newFilePath = global.basedir + "/public/eventImage/" + newFileName;
//                             try {
//                                 await fs.promises.copyFile(originalFilePath, newFilePath);

//                                 await EventImageMaster.create({
//                                     event_id: eventId,
//                                     image: newFileName
//                                 });

//                             } catch (err) {
//                                 console.error(` Error copying file: ${err}`);
//                             }

//                         } else {
//                             console.error(`File not found: ${originalFilePath}`);
//                         }
//                     } else {
//                         console.error(`Image not found for ID: ${imageId}`);
//                     }
//                 }
//             }
//         };

//         if (reoccurrence === "Daily") {
//             let isFirstDate = true;
//             while (event_date <= untilDate) {
//                 if (isFirstDate) {
//                     isFirstDate = false;
//                     event_date = new Date(event_date);
//                     event_date.setDate(event_date.getDate() + intervalValue);
//                     continue;
//                 }

//                 const newStartTime = new Date(start_time);
//                 const newEndTime = new Date(end_time);

//                 newStartTime.setUTCDate(event_date.getUTCDate());
//                 newStartTime.setUTCMonth(event_date.getUTCMonth());
//                 newStartTime.setUTCFullYear(event_date.getUTCFullYear());

//                 newEndTime.setUTCDate(event_date.getUTCDate());
//                 newEndTime.setUTCMonth(event_date.getUTCMonth());
//                 newEndTime.setUTCFullYear(event_date.getUTCFullYear());

//                 const registrationDate = calculateRegistrationDate(event_date);

//                 const existingEvent = await EventMaster.findOne({
//                     venue_id,
//                     event_date: new Date(event_date),
//                     start_time: newStartTime,
//                     end_time: newEndTime,
//                 });

//                 if (!existingEvent) {
//                     const createdEvent = await EventMaster.create({
//                         venue_id,
//                         event_name,
//                         category,
//                         event_date: new Date(event_date),
//                         start_time: newStartTime,
//                         end_time: newEndTime,
//                         event_location,
//                         location,
//                         reoccurrence,
//                         interval,
//                         until,
//                         offering,
//                         number_of_guest,
//                         special_instructions,
//                         special_event,
//                         status,
//                         event_open_for_Registration,
//                         start_registration_date: registrationDate,
//                         auto_select_member,
//                     });

//                     await duplicateImages(createdEvent._id, imagesIds);
//                 }

//                 event_date = new Date(event_date);
//                 event_date.setDate(event_date.getDate() + intervalValue);
//             }
//         } else if (reoccurrence === "Weekly") {
//             const dayNameToIndex = {
//                 "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6,
//             };

//             while (event_date <= untilDate) {
//                 const currentWeekStartDate = new Date(event_date);

//                 for (const day of on_days) {
//                     const eventDayDate = new Date(currentWeekStartDate);
//                     const dayIndex = dayNameToIndex[day];

//                     eventDayDate.setUTCDate(eventDayDate.getUTCDate() + ((dayIndex - eventDayDate.getUTCDay() + 7) % 7));

//                     if (eventDayDate > untilDate) continue;

//                     const newStartTime = new Date(start_time);
//                     const newEndTime = new Date(end_time);

//                     newStartTime.setUTCDate(eventDayDate.getUTCDate());
//                     newStartTime.setUTCMonth(eventDayDate.getUTCMonth());
//                     newStartTime.setUTCFullYear(eventDayDate.getUTCFullYear());

//                     newEndTime.setUTCDate(eventDayDate.getUTCDate());
//                     newEndTime.setUTCMonth(eventDayDate.getUTCMonth());
//                     newEndTime.setUTCFullYear(eventDayDate.getUTCFullYear());

//                     const registrationDate = calculateRegistrationDate(eventDayDate);

//                     const existingEvent = await EventMaster.findOne({
//                         venue_id,
//                         event_date: new Date(eventDayDate),
//                         start_time: newStartTime,
//                         end_time: newEndTime,
//                     });

//                     if (!existingEvent) {
//                         const createdEvent = await EventMaster.create({
//                             venue_id,
//                             event_name,
//                             category,
//                             event_date: new Date(eventDayDate),
//                             start_time: newStartTime,
//                             end_time: newEndTime,
//                             event_location,
//                             location,
//                             reoccurrence,
//                             interval,
//                             until,
//                             offering,
//                             number_of_guest,
//                             special_instructions,
//                             special_event,
//                             status,
//                             event_open_for_Registration,
//                             start_registration_date: registrationDate,
//                             auto_select_member,
//                         });

//                         await duplicateImages(createdEvent._id, imagesIds);
//                     }
//                 }

//                 event_date = new Date(event_date);
//                 event_date.setDate(event_date.getDate() + intervalValue * 7);
//             }
//         } else {
//             throw new Error("This function only supports daily and weekly recurrence.");
//         }

//         return { success: true, message: "Recurring events and images created successfully." };
//     } catch (error) {
//         return { success: false, message: error.message };
//     }
// };

// eventController.reoccurrenceEvent = async (eventObj, imagesIds) => {
//     try {
//         const {
//             event_name,
//             category,
//             start_time,
//             end_time,
//             event_location,
//             location,
//             reoccurrence,
//             interval,
//             until,
//             offering,
//             number_of_guest,
//             special_instructions,
//             special_event,
//             status,
//             auto_select_member,
//             venue_id,
//             on_days,
//             event_open_for_Registration
//         } = eventObj;

//         let { event_date } = eventObj;
//         const intervalValue = parseInt(interval) || 1;
//         const untilDate = new Date(until);

//         const calculateRegistrationDate = (eventDate) => {
//             if (event_open_for_Registration !== undefined && event_open_for_Registration !== null) {
//                 return moment.utc(eventDate).subtract(Number(event_open_for_Registration), "days").startOf("day").toISOString();
//             }
//             return moment.utc(eventDate).startOf("day").toISOString();
//         };

//         const duplicateImages = async (eventId, imagesIds) => {
//             if (imagesIds && imagesIds.length > 0) {
//                 for (const imageId of imagesIds) {
//                     const originalImage = await EventImageMaster.findById(imageId);
//                     if (originalImage && originalImage.image) {
//                         const originalFilePath = global.basedir + "/public/eventImage/" + originalImage.image;
//                         if (fs.existsSync(originalFilePath)) {
//                             const ext = path.extname(originalImage.image);
//                             const unique = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000;
//                             const newFileName = `img_${Date.now()}${unique}${ext}`;
//                             const newFilePath = global.basedir + "/public/eventImage/" + newFileName;
//                             await fs.promises.copyFile(originalFilePath, newFilePath);
//                             await EventImageMaster.create({
//                                 event_id: eventId,
//                                 image: newFileName
//                             });
//                         }
//                     }
//                 }
//             }
//         };

//         if (reoccurrence === "Daily") {
//             while (new Date(event_date) <= untilDate) {
//                 const newStartTime = new Date(start_time);
//                 const newEndTime = new Date(end_time);

//                 // Adjust start_time and end_time to match event_date
//                 newStartTime.setUTCFullYear(new Date(event_date).getUTCFullYear());
//                 newStartTime.setUTCMonth(new Date(event_date).getUTCMonth());
//                 newStartTime.setUTCDate(new Date(event_date).getUTCDate());

//                 newEndTime.setUTCFullYear(new Date(event_date).getUTCFullYear());
//                 newEndTime.setUTCMonth(new Date(event_date).getUTCMonth());
//                 newEndTime.setUTCDate(new Date(event_date).getUTCDate());

//                 const registrationDate = calculateRegistrationDate(event_date);

//                 const existingEvent = await EventMaster.findOne({
//                     venue_id,
//                     event_name: event_name,
//                     event_date: new Date(event_date),
//                     start_time: newStartTime,
//                     end_time: newEndTime,
//                 });

//                 if (!existingEvent) {
//                     const createdEvent = await EventMaster.create({
//                         venue_id,
//                         event_name,
//                         category,
//                         event_date: new Date(event_date),
//                         start_time: newStartTime,
//                         end_time: newEndTime,
//                         event_location,
//                         location,
//                         reoccurrence,
//                         interval,
//                         until,
//                         offering,
//                         number_of_guest,
//                         special_instructions,
//                         special_event,
//                         status,
//                         event_open_for_Registration,
//                         start_registration_date: registrationDate,
//                         auto_select_member,
//                     });

//                     await duplicateImages(createdEvent._id, imagesIds);
//                 }

//                 event_date = new Date(event_date);
//                 event_date.setDate(event_date.getDate() + intervalValue);
//             }
//         } else if (reoccurrence === "Weekly") {
//             const dayNameToIndex = {
//                 "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6,
//             };

//             while (new Date(event_date) <= untilDate) {
//                 const currentWeekStartDate = new Date(event_date);

//                 for (const day of on_days) {
//                     const eventDayDate = new Date(currentWeekStartDate);
//                     const dayIndex = dayNameToIndex[day];
//                     eventDayDate.setUTCDate(eventDayDate.getUTCDate() + ((dayIndex - eventDayDate.getUTCDay() + 7) % 7));

//                     if (eventDayDate > untilDate) continue;

//                     const newStartTime = new Date(start_time);
//                     const newEndTime = new Date(end_time);

//                     // Adjust start_time and end_time to match eventDayDate
//                     newStartTime.setUTCFullYear(eventDayDate.getUTCFullYear());
//                     newStartTime.setUTCMonth(eventDayDate.getUTCMonth());
//                     newStartTime.setUTCDate(eventDayDate.getUTCDate());

//                     newEndTime.setUTCFullYear(eventDayDate.getUTCFullYear());
//                     newEndTime.setUTCMonth(eventDayDate.getUTCMonth());
//                     newEndTime.setUTCDate(eventDayDate.getUTCDate());

//                     const registrationDate = calculateRegistrationDate(eventDayDate);

//                     const existingEvent = await EventMaster.findOne({
//                         venue_id,
//                         event_date: new Date(eventDayDate),
//                         start_time: newStartTime,
//                         end_time: newEndTime,
//                     });

//                     if (!existingEvent) {
//                         const createdEvent = await EventMaster.create({
//                             venue_id,
//                             event_name,
//                             category,
//                             event_date: new Date(eventDayDate),
//                             start_time: newStartTime,
//                             end_time: newEndTime,
//                             event_location,
//                             location,
//                             reoccurrence,
//                             interval,
//                             until,
//                             offering,
//                             number_of_guest,
//                             special_instructions,
//                             special_event,
//                             status,
//                             event_open_for_Registration,
//                             start_registration_date: registrationDate,
//                             auto_select_member,
//                         });

//                         await duplicateImages(createdEvent._id, imagesIds);
//                     }
//                 }

//                 event_date = new Date(event_date);
//                 event_date.setDate(event_date.getDate() + intervalValue * 7);
//             }
//         } else {
//             throw new Error("This function only supports daily and weekly recurrence.");
//         }

//         return { success: true, message: "Recurring events and images created successfully." };
//     } catch (error) {
//         return { success: false, message: error.message };
//     }
// };

const calculateRegistrationDate = async (event_date, event_open_for_Registration) => {
    let fiveDaysBefore;
    let registrationDay = await ConfigMaster.findOne({})
    if (event_open_for_Registration || event_open_for_Registration == null) {
        if (event_date) {
            let eventDateMoment = moment.utc(event_date);
            fiveDaysBefore = eventDateMoment
                .subtract(
                    Number(
                        event_open_for_Registration
                            ? event_open_for_Registration
                            : registrationDay.event_open_registration_date
                    ),
                    'days'
                )
                .format('YYYY-MM-DDTHH:mm:ss.SSS[Z]');
        }
    } else {
        fiveDaysBefore = moment.utc(event_date).startOf('day').toISOString();
    }
    return fiveDaysBefore;
};

eventController.reoccurrenceEvent = async (eventObj, imagesIds, eventCreate) => {
    try {
        const {
            event_name,
            category,
            start_time,
            end_time,
            event_location,
            location,
            reoccurrence,
            interval,
            until,
            offering,
            number_of_guest,
            special_instructions,
            special_event,
            status,
            auto_select_member,
            venue_id,
            on_days,
            event_open_for_Registration,
            approve_member
        } = eventObj;


        let { event_date } = eventObj;
        const intervalValue = parseInt(interval) || 1;
        const untilDate = new Date(until);

        const duplicateImages = async (eventId, imagesIds) => {
            if (imagesIds && imagesIds.length > 0) {
                for (const imageId of imagesIds) {
                    const originalImage = await EventImageMaster.findById(imageId);
                    if (originalImage && originalImage.image) {
                        const originalFilePath = global.basedir + "/public/eventImage/" + originalImage.image;
                        if (fs.existsSync(originalFilePath)) {
                            const ext = path.extname(originalImage.image);
                            const unique = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000;
                            const newFileName = `img_${Date.now()}${unique}${ext}`;
                            const newFilePath = global.basedir + "/public/eventImage/" + newFileName;
                            await fs.promises.copyFile(originalFilePath, newFilePath);
                            await EventImageMaster.create({
                                event_id: eventId,
                                image: newFileName
                            });
                        }
                    }
                }
            }
        };
        if (reoccurrence === "Daily") {
            while (new Date(event_date) <= untilDate) {
                const newStartTime = new Date(start_time);
                const newEndTime = new Date(end_time);

                newStartTime.setUTCFullYear(new Date(event_date).getUTCFullYear());
                newStartTime.setUTCMonth(new Date(event_date).getUTCMonth());
                newStartTime.setUTCDate(new Date(event_date).getUTCDate());

                newEndTime.setUTCFullYear(new Date(event_date).getUTCFullYear());
                newEndTime.setUTCMonth(new Date(event_date).getUTCMonth());
                newEndTime.setUTCDate(new Date(event_date).getUTCDate());


                const existingEvent = await EventMaster.findOne({
                    venue_id,
                    event_name,
                    event_date: new Date(event_date),
                    start_time: newStartTime,
                    end_time: newEndTime,
                    deleted_at: null
                });

                if (!existingEvent) {
                    const registrationDate = await calculateRegistrationDate(event_date, event_open_for_Registration);

                    const createdEvent = await EventMaster.create({
                        venue_id,
                        event_name,
                        category,
                        event_date: new Date(event_date),
                        start_time: newStartTime,
                        end_time: newEndTime,
                        event_location,
                        location,
                        reoccurrence,
                        interval,
                        until,
                        offering,
                        number_of_guest,
                        special_instructions,
                        special_event,
                        status,
                        event_open_for_Registration,
                        start_registration_date: registrationDate,
                        approve_member,
                        auto_select_member,
                    });

                    await duplicateImages(createdEvent._id, imagesIds);
                }

                event_date = new Date(event_date);
                event_date.setDate(event_date.getDate() + intervalValue);
            }
        } else if (reoccurrence === "Weekly") {
            const dayNameToIndex = {
                "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6,
            };

            while (new Date(event_date) <= untilDate) {
                const currentWeekStartDate = new Date(event_date);

                for (const day of on_days) {
                    const eventDayDate = new Date(currentWeekStartDate);
                    const dayIndex = dayNameToIndex[day];
                    eventDayDate.setUTCDate(eventDayDate.getUTCDate() + ((dayIndex - eventDayDate.getUTCDay() + 7) % 7));

                    if (eventDayDate > untilDate) continue;

                    const newStartTime = new Date(start_time);
                    const newEndTime = new Date(end_time);

                    newStartTime.setUTCFullYear(eventDayDate.getUTCFullYear());
                    newStartTime.setUTCMonth(eventDayDate.getUTCMonth());
                    newStartTime.setUTCDate(eventDayDate.getUTCDate());

                    newEndTime.setUTCFullYear(eventDayDate.getUTCFullYear());
                    newEndTime.setUTCMonth(eventDayDate.getUTCMonth());
                    newEndTime.setUTCDate(eventDayDate.getUTCDate());

                    const existingEvent = await EventMaster.findOne({
                        venue_id,
                        event_date: new Date(eventDayDate),
                        start_time: newStartTime,
                        end_time: newEndTime,
                        deleted_at: null
                    }) || (eventCreate.venue_id === venue_id &&
                        eventCreate.event_name === event_name &&
                        eventCreate.event_date.toISOString().split('T')[0] === eventDayDate.toISOString().split('T')[0] &&
                        eventCreate.start_time.toISOString().split('T')[1] === newStartTime.toISOString().split('T')[1] &&
                        eventCreate.end_time.toISOString().split('T')[1] === newEndTime.toISOString().split('T')[1] &&
                        eventCreate.deleted_at === null);

                    if (!existingEvent) {
                        const registrationDate = await calculateRegistrationDate(eventDayDate, event_open_for_Registration);

                        const createdEvent = await EventMaster.create({
                            venue_id,
                            event_name,
                            category,
                            event_date: new Date(eventDayDate),
                            start_time: newStartTime,
                            end_time: newEndTime,
                            event_location,
                            location,
                            reoccurrence,
                            interval,
                            until,
                            offering,
                            number_of_guest,
                            special_instructions,
                            special_event,
                            status,
                            event_open_for_Registration,
                            start_registration_date: registrationDate,
                            auto_select_member,
                            approve_member,
                        });

                        await duplicateImages(createdEvent._id, imagesIds);
                    }
                }

                event_date = new Date(event_date);
                event_date.setDate(event_date.getDate() + intervalValue * 7);
            }
        } else {
            throw new Error("This function only supports daily and weekly recurrence.");
        }

        return { success: true, message: "Recurring events and images created successfully." };
    } catch (error) {
        return { success: false, message: error.message };
    }
};

eventController.getEventList = async (req, res) => {
    let page = req?.body?.page || 1;
    let limit = req?.body?.limit || 10;
    let venueId = req?.body?.venue_id;

    try {
        if (!venueId) {
            return res.send(formatter.formatResponse({}, 0, "venue_id_required", false));
        }

        let currentDateTime = moment().utc().format('YYYY-MM-DDTHH:mm');

        let upcomingEventCount = await EventMaster.aggregate([
            {
                $match: {
                    venue_id: ObjectId(venueId),
                    deleted_at: null,
                    freeze_at: null,
                    status: 'publish'
                }
            },
            {
                $addFields: {
                    formattedDate: {
                        $dateToString: { format: "%Y-%m-%dT%H:%M", date: "$event_date", timezone: "UTC" }
                    }
                }
            },
            {
                $match: {
                    formattedDate: { $gte: currentDateTime }
                }
            },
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
                            $match: { status: { $in: ['accepted', 'unattended', 'pending'] } }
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
                    category_img: {
                        $cond: {
                            if: { $or: [{ $eq: ['$category_img', ''] }, { $eq: ['$category_img', null] }] },
                            then: '',
                            else: { $concat: [`${global.APP_URL}/public/category/`, '$category_img'] }
                        }
                    },
                    dress_code: 1,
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

eventController.getInvitedMember = async (req, res) => {
    const { event_id } = req.body;
    try {
        let event = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null });
        if (!event) {
            return res.send(formatter.formatResponse({}, 0, messages.eventNotFound, false));
        }

        const baseMatchCriteria = {
            event_id: mongoose.Types.ObjectId(event_id),
            deleted_at: null,
            status: { $nin: ['pending', 'rejected'] }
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
            { $sort: { event_date: 1 } },
        ]);

        return res.send(formatter.formatResponse({ guests }, 1, messages.guestsFetched, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

eventController.pendingInvitationList = async (req, res) => {
    let page = req.body.page || 1;
    let limit = req.body.limit || 10;
    try {
        let loginUser = ObjectId(req.user._id);

        let pendingInvitationList = await EventMaster.aggregate([
            {
                $match: {
                    deleted_at: null,
                    freeze_at: null,
                    status: 'publish',
                    end_time: { $gt: new Date() }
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
                                    $concat: [global.APP_URL, '/public/profile/', '$profile']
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
                    let: { event_id: '$_id', user_id: loginUser },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$event_id', '$$event_id'] },
                                        { $eq: ['$user_id', '$$user_id'] },
                                        { $eq: ['$status', 'pending'] },
                                        { $eq: ['$deleted_at', null] }
                                    ]
                                }
                            }
                        },
                        { $project: { _id: 1, status: 1 } }
                    ],
                    as: 'guest_data'
                }
            },
            {
                $match: {
                    $expr: {
                        $gt: [{ $size: '$guest_data' }, 0]
                    }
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
                    isAlreadyGuest: { $gt: [{ $size: '$guest_data' }, 0] },
                    isInvited: {
                        $gt: [
                            {
                                $size: {
                                    $filter: {
                                        input: '$guest_data',
                                        as: 'guest',
                                        cond: { $eq: ['$$guest.status', 'accepted'] }
                                    }
                                }
                            },
                            0
                        ]
                    },
                    is_event_full: {
                        $gte: [{ $size: '$guests' }, '$number_of_guest']
                    }
                }
            },
            {
                $project: {
                    venue_id: 1,
                    venueProfile: {
                        $ifNull: [{ $arrayElemAt: ['$venueDetails.profile', 0] }, '']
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
                                {
                                    case: { $eq: ['$isInvited', true] },
                                    then: 'Invited'
                                },
                                {
                                    case: { $eq: ['$is_full', true] },
                                    then: 'Fully Booked'
                                },
                                {
                                    case: { $eq: ['$event_status', 'Closed'] },
                                    then: 'Closed'
                                },
                                {
                                    case: { $eq: ['$isAlreadyGuest', true] },
                                    then: 'Request Pending'
                                }
                            ],
                            default: 'Apply'
                        }
                    }
                }
            },
            { $sort: { event_date: 1 } }
        ]);

        let pendingInvitationEvent = pendingInvitationList.slice((page - 1) * limit, page * limit);

        let result = {
            totalRecords: pendingInvitationList.length,
            events: pendingInvitationEvent
        };

        let extraData = { totalRecords: 0 };
        if (result.totalRecords) {
            extraData = { totalRecords: result.totalRecords };
            delete result.totalRecords;
        }

        return res.send(formatter.formatResponse(result, 1, 'list_success', true, extraData));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
};

module.exports = eventController;
