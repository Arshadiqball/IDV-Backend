const CalendarController = {};
const EventMaster = require("../../models/EventMaster");
const GuestMaster = require("../../models/GuestMaster");
const UserMaster = require("../../models/UserMaster");
const mongoose = require("mongoose");
const moment = require("moment");
const responseFormatter = require('../../utils/response-formatter');
const messages = require("../../config/messages");
const formatter = new responseFormatter()

// CalendarController.getAllEventByDate = async (req, res) => {
//     const { type, date, month, year } = req.body;
//     let matchCondition = {};

//     try {
//         if (type === "month" && month && year) {
//             // If user sends month and year, get the start and end of that specific month
//             let startOfMonth = moment(`${year}-${month}-01`).startOf("month").toDate();
//             let endOfMonth = moment(`${year}-${month}-01`).endOf("month").toDate();
//             matchCondition.event_date = { $gte: startOfMonth, $lte: endOfMonth };
//         } else if (type === "week") {
//             // Get the start and end of the current week
//             let startOfWeek = moment().startOf("isoWeek").toDate();
//             let endOfWeek = moment().endOf("isoWeek").toDate();
//             matchCondition.event_date = { $gte: startOfWeek, $lte: endOfWeek };
//         } else if (type === "day" && date) {
//             let parsedDate = moment.utc(date, "YYYY-MM-DD");
//             let startOfDay = parsedDate.startOf('day').toDate();
//             let endOfDay = parsedDate.endOf('day').toDate();
//             matchCondition.event_date = { $gte: startOfDay, $lte: endOfDay };
//         } else {
//             return res.send(formatter.formatResponse({}, 0, messages.invalidTypeOrDate, false));
//         }

//         let events = await EventMaster.aggregate([
//             { $match: { ...matchCondition, deleted_at: null, freeze_at: null } },
//             {
//                 $lookup: {
//                     from: "user_master",
//                     localField: "venue_id",
//                     foreignField: "_id",
//                     as: "venue_info"
//                 }
//             },
//             { $unwind: "$venue_info" },
//             {
//                 $lookup: {
//                     from: "guest_master",
//                     localField: "_id",
//                     foreignField: "event_id",
//                     as: "guest_list"
//                 }
//             },
//             {
//                 $lookup: {
//                     from: "user_master",
//                     localField: "guest_list.user_id",
//                     foreignField: "_id",
//                     as: "guest_user_info"
//                 }
//             },
//             {
//                 $addFields: {
//                     guestInfo: {
//                         $map: {
//                             input: "$guest_user_info",
//                             as: "guest",
//                             in: {
//                                 profile: {
//                                     $cond: {
//                                         if: { $or: [{ $eq: ["$$guest.profile", null] }, { $eq: ["$$guest.profile", ""] }] },
//                                         then: "",
//                                         else: { $concat: [`${global.APP_URL}/public/profile/`, "$$guest.profile"] }
//                                     }
//                                 }
//                             }
//                         }
//                     }
//                 }
//             },
//             {
//                 $project: {
//                     eventInfo: {
//                         event_name: "$event_name",
//                         event_date: "$event_date",
//                         start_time: "$start_time",
//                         end_time: "$end_time",
//                         venue_name: "$venue_info.user_name"
//                     },
//                     guestList: "$guestInfo"
//                 }
//             }
//         ]);

//         return res.send(formatter.formatResponse({ events }, 1, messages.eventsFetched, true));
//     } catch (error) {
//         console.log("error=====" + error);
//         return res.send(formatter.formatResponse({}, 0, error.message, false));
//     }
// };

CalendarController.getAllEventByDate = async (req, res) => {
    const { from_date, end_date, venue_id, filter } = req.body;
    let matchCondition = {};

    try {

        let matchCategory = {}
        if (filter && filter != "") {
            matchCategory.category = filter
        }

        if (from_date && end_date) {
            let parsedFromDate = moment.utc(from_date, "YYYY-MM-DD").startOf('day').toDate();
            let parsedEndDate = moment.utc(end_date, "YYYY-MM-DD").endOf('day').toDate();

            matchCondition.event_date = {
                $gt: parsedFromDate,
                $lt: parsedEndDate
            };
        }
        if (venue_id) {
            matchCondition.venue_id = mongoose.Types.ObjectId(venue_id);
        }

        let events = await EventMaster.aggregate([
            { $match: { ...matchCondition, deleted_at: null, freeze_at: null } },
            { $match: matchCategory },
            {
                $lookup: {
                    from: "user_master",
                    localField: "venue_id",
                    foreignField: "_id",
                    as: "venue_info"
                }
            },
            { $unwind: "$venue_info" },
            {
                $lookup: {
                    from: "guest_master",
                    localField: "_id",
                    foreignField: "event_id",
                    as: "guest_list",
                    pipeline: [
                        { $match: { status: { $ne: "rejected" } } }
                    ]
                }
            },
            {
                $lookup: {
                    from: "user_master",
                    localField: "guest_list.user_id",
                    foreignField: "_id",
                    as: "guest_user_info"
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
            {
                $addFields: {
                    guestInfo: {
                        $map: {
                            input: "$guest_user_info",
                            as: "guest",
                            in: {
                                profile: {
                                    $cond: {
                                        if: { $or: [{ $eq: ["$$guest.profile", null] }, { $eq: ["$$guest.profile", ""] }] },
                                        then: "",
                                        else: { $concat: [`${global.APP_URL}/public/profile/`, "$$guest.profile"] }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            {
                $project: {
                    eventInfo: {
                        category: "$category",
                        event_name: "$event_name",
                        event_date: "$event_date",
                        start_time: "$start_time",
                        end_time: "$end_time",
                        description: "$description",
                        venue_name: "$venue_info.user_name",
                        event_location: "$event_location"
                    },
                    guestList: "$guestInfo",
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
                }
            }
        ]);

        return res.send(formatter.formatResponse({ events }, 1, messages.eventsFetched, true));
    } catch (error) {
        console.log("error=====" + error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};




module.exports = CalendarController;
