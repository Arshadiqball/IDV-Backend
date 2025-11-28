const exportController = {};
const UserMaster = require("../../models/UserMaster");
const ResponseFormatter = require('../../utils/response-formatter');
const formatter = new ResponseFormatter();
const messages = require('../../config/messages');
const VenueImageMaster = require("../../models/VenueImageMaster");
const EventMaster = require("../../models/EventMaster");
const { default: mongoose } = require("mongoose");
const sendMail = require("../../utils/sendMail");
const { venueStatusUpdate, venueLoginCredentialMail } = require("../../utils/ContentProvider");
const sendNotification = require('../../utils/sendNotification')
const fs = require('fs');
const publicPath = basedir + "/public/";
const crypto = require('crypto');
const HistoryMaster = require("../../models/HistoryMaster");
const GuestMaster = require("../../models/GuestMaster");
const profileBaseUrl = `${APP_URL}/public/profile/`; // Define the base URL for profile images
const moment = require('moment');
// const sendSMS = require('../utils/sendSMS');
// Get Venue List

exportController.getExportVenueList = async (req, res) => {
    const { status, search = '' } = req.body;
    try {
        let searchFilter = {
            user_type: "venue",
            is_admin_approved: status,
            deleted_at: null,
            freeze_at: null,
            $or: [
                { user_name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { company_name: { $regex: search, $options: 'i' } }
            ]
        };

        let response = await UserMaster.find(searchFilter).select('updated_at created_at ccode phone profile user_name company_name email venue_location user_type approve_member reject_reason level').sort({ _id: -1 });

        let venues = response.map(venue => {
            const venueObject = venue.toObject();
            venueObject.last_logged_at = venueObject.updated_at; // Rename field
            venueObject.profile = profileBaseUrl + venueObject.profile;
            delete venueObject.updated_at; // Remove original field
            return venueObject;
        });

        return res.send(formatter.formatResponse(venues, 1, messages.venueListFetched, true));
    } catch (error) {
        console.error('venueController.getVenueList - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


exportController.getVenueHistory = async (req, res) => {
    let { search = '', from_date, end_date } = req.body;

    let matchCriteria = {
        type: 'venue',
        $or: [
            { 'user_details.user_name': { $regex: search, $options: 'i' } },
            { 'user_details.company_name': { $regex: search, $options: 'i' } },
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
        let venues = await HistoryMaster.aggregate([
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
            { $sort: { _id: -1 } },
            {
                $project: {
                    _id: '$user_details._id',
                    status: 1,
                    user_name: '$user_details.user_name',
                    company_name: '$user_details.company_name',
                    email: '$user_details.email',
                    is_favourite: '$user_details.is_favourite',
                    deleted_at: '$user_details.deleted_at',
                    location: '$user_details.venue_location',
                    profile: {
                        $cond: {
                            if: { $gt: ["$user_details.profile", ""] },
                            then: { $concat: [profileBaseUrl, "$user_details.profile"] },
                            else: ""
                        }
                    },
                    freeze: '$user_details.freeze',
                    created_at: '$user_details.created_at',
                    country: '$user_details.country',
                    // followers: '$user_details.followers',
                    delete_reason: '$user_details.reason',
                    reject_reason: '$user_details.reject_reason',
                    freeze_reason: '$user_details.freeze_reason',
                    freeze_at: '$user_details.freeze_at'
                }
            }
        ]);


        return res.send(formatter.formatResponse(venues, 1, messages.historyFetched, true));
    } catch (error) {
        console.error("memberController.getHistory - ", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


exportController.getMemberList = async (req, res) => {
    const { search = '', status, from_date, end_date } = req.body;

    let matchCriteria = {
        user_type: 'member',
        deleted_at: null,
        freeze_at: null,
        is_admin_approved: status,
        $or: [
            { user_name: { $regex: search, $options: 'i' } },
            { country: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } }
        ]
    };

    try {
        let members = await UserMaster.aggregate([
            {
                $match: matchCriteria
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
                    from: 'guest_master',
                    let: { userId: '$_id' },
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
                $lookup: {
                    from: 'guest_master',
                    let: { userId: '$_id' },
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
                $lookup: {
                    from: 'guest_master',
                    let: { userId: '$_id' },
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
                    profile_score: {
                        $sum: [
                            { $ifNull: [{ $arrayElemAt: ["$profile_score_main.appearance.score", 0] }, 0] },
                            { $ifNull: [{ $arrayElemAt: ["$profile_score_main.followers.score", 0] }, 0] },
                            { $ifNull: [{ $arrayElemAt: ["$profile_score_main.engagement.score", 0] }, 0] },
                        ]
                    },
                    late_count: { $arrayElemAt: ["$guest_score_counts.late_count", 0] },
                    left_early_count: { $arrayElemAt: ["$guest_score_counts.left_early_count", 0] },
                    bad_behavior_count: { $arrayElemAt: ["$guest_score_counts.bad_behavior_count", 0] },
                    model_guest_count: { $arrayElemAt: ["$guest_score_counts.model_guest", 0] },
                    // occupation: { $arrayElemAt: ["$occupation_details.name", 0] },// Extract occupation name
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
                    as: 'occupation_details',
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
                    },
                    event_attended: { $size: '$event_attended' },
                    rejection_count: { $size: '$rejection_count' },
                    occupation: { $arrayElemAt: ["$occupation_details.name", 0] },// Extract occupation name
                    sub_occupation: { $arrayElemAt: ["$sub_occupation_details.name", 0] } // Extract occupation name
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
                    is_favourite: 1,
                    email: 1,
                    ccode: 1,
                    phone: 1,
                    created_at: 1,
                    country: 1,
                    followers: 1,
                    appearance: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.appearance.score", 0] }, 0] },
                    profile_followers: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.followers.score", 0] }, 0] },
                    engagement: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.engagement.score", 0] }, 0] },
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
                    last_logged: '$updated_at',
                    occupation: 1,
                    sub_occupation: 1,
                    level: 1,
                    is_general_alert: 1,
                }
            },
            { $sort: { created_at: -1 } }
        ]);
        return res.send(formatter.formatResponse(members, 1, messages.memberFetched, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


exportController.geMembertHistory = async (req, res) => {
    let { search = '', from_date, end_date } = req.body;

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
            // {
            //     $lookup: {
            //         from: 'occupation_master',
            //         localField: 'user_details.occupation',
            //         foreignField: '_id',
            //         as: 'occupation_details'
            //     }
            // },
            {
                $lookup: {
                    from: 'occupation_master',
                    localField: 'user_details.occupation',
                    foreignField: '_id',
                    as: 'sub_occupation_details'
                }
            },
            {
                $lookup: {
                    from: 'occupation_master',
                    localField: 'user_details.main_occupation',
                    foreignField: '_id',
                    as: 'occupation_details',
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
                $addFields: {
                    occupation: { $arrayElemAt: ["$occupation_details.name", 0] }, // Extract occupation name
                    sub_occupation: { $arrayElemAt: ["$sub_occupation_details.name", 0] } // Extract occupation name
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
                    status: 1,
                    freeze: '$user_details.freeze',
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
                    occupation: 1,
                    sub_occupation: 1,
                    delete_reason: '$user_details.reason',
                    reject_reason: '$user_details.reject_reason',
                    freeze_reason: '$user_details.freeze_reason',
                    freeze_at: '$user_details.freeze_at',
                    appearance: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.appearance.score", 0] }, 0] },
                    profile_followers: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.followers.score", 0] }, 0] },
                    engagement: { $ifNull: [{ $arrayElemAt: ["$profile_score_main.engagement.score", 0] }, 0] },
                }
            },
            { $sort: { created_at: -1 } }
        ]);

        let transformedData = history.map(item => {
            let { user_name, ...rest } = item;
            return { user_name, ...rest };
        });



        return res.send(formatter.formatResponse(transformedData, 1, messages.historyFetched, true));
    } catch (error) {
        console.error("memberController.getHistory - ", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

exportController.getAllEvents = async (req, res) => {
    const { search = '', eventType, approval_needed, auto_select_member, day, is_full } = req.body;

    try {
        // Get the current UTC time
        const todayDate = moment.utc().toISOString();

        let dateCondition = {};
        if (eventType === 'upcoming') {
            dateCondition.event_date = { $gte: new Date(todayDate) };
        } else if (eventType === 'past') {
            dateCondition.event_date = { $lt: new Date(todayDate) };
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

        const matchStage = {
            $match: {
                $and: [
                    {
                        $or: [
                            { 'venue_info.user_name': { $regex: search, $options: 'i' } },
                            { event_name: { $regex: search, $options: 'i' } }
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
                    ...(is_full == "false" ? [{ available_spot: { $ne: 0 } }] : [])
                ]
            }
        };

        const aggregationPipeline = [
            { $match: approvalMatchQuery },
            { $match: autoSelectMemberMatchQuery },
            { $match: eventRegistration },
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
                    as: 'members'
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
                                    cond: { $ne: ['$$member.status', 'rejected'] }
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
                    available_spot: {
                        $subtract: ['$number_of_guest', {
                            $reduce: {
                                input: {
                                    $filter: {
                                        input: '$members',
                                        as: 'member',
                                        cond: { $eq: ['$$member.status', 'accepted'] }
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
                    venue_name: '$venue_info.user_name',
                    venue_id: 1,
                    event_name: 1,
                    venue_profile: { $concat: [`${global.APP_URL}/public/profile/`, '$venue_info.profile'] },
                    approve_member: 1,
                    event_status: 1,
                    date: '$event_date',
                    members: 1,
                    available_spot: 1,
                    // approved_spot: 1,
                    auto_select_member: 1,
                    is_full: 1,
                    event_status: 1,
                    event_open_for_Registration: 1,
                    approvalList_in_member: 1
                }
            },
            { $sort: { date: 1 } },
        ];

        let events = await EventMaster.aggregate(aggregationPipeline);

        let totalRecordsPipeline = [
            { $match: approvalMatchQuery },
            { $match: autoSelectMemberMatchQuery },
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
            { $count: 'total' }
        ];


        return res.send(formatter.formatResponse(events, 1, messages.eventsFetched, true));
    } catch (error) {
        console.error("🚀 ~ guestController.getAllEvents= ~ error:", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

exportController.getGuestList = async (req, res) => {
    const { event_id, status, search = '' } = req.body;
    try {
        let event = await EventMaster.findOne({ _id: event_id, deleted_at: null, freeze_at: null })
        if (!event) {
            return res.send(formatter.formatResponse({}, 0, messages.eventNotFound, false));
        }
        let baseMatchCriteria = {
            event_id: mongoose.Types.ObjectId(event_id),
            status: { $in: status },
            deleted_at: null
        };

        let searchMatchCriteria = {
            $or: [
                { 'user_info.user_name': { $regex: search, $options: 'i' } },
                { 'user_info.email': { $regex: search, $options: 'i' } }
            ]
        };

        let guests = await GuestMaster.aggregate([
            { $match: baseMatchCriteria },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'user_id',
                    foreignField: '_id',
                    as: 'user_info'
                }
            },
            { $unwind: '$user_info' },
            {
                $match: {
                    'user_info.freeze': { $ne: true },
                    'user_info.deleted_at': null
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
                $addFields: {
                    profile_score: {
                        $sum: [
                            { $ifNull: [{ $arrayElemAt: ["$profile_score.appearance.score", 0] }, 0] },
                            { $ifNull: [{ $arrayElemAt: ["$profile_score.followers.score", 0] }, 0] },
                            { $ifNull: [{ $arrayElemAt: ["$profile_score.engagement.score", 0] }, 0] },
                        ]
                    },
                    additional_guest: { $size: '$guest' }
                }
            },
            { $match: searchMatchCriteria },
            {
                $project: {
                    user_id: 1,
                    user_name: '$user_info.user_name',
                    last_name: '$user_info.last_name',
                    email: '$user_info.email',
                    profile: {
                        $cond: {
                            if: { $eq: ['$user_info.profile', ''] },
                            then: '',
                            else: { $concat: [`${APP_URL}/public/profile/`, '$user_info.profile'] }
                        }
                    },
                    insta_handler: '$user_info.instagram_handler',
                    followers: '$user_info.followers',
                    country: '$user_info.country',
                    profile_score: 1,
                    status: 1,
                    additional_guest: 1
                }
            },
            { $sort: { 'user_info.user_name': 1 } },
            { $sort: { _id: -1 } },
        ]);

        // Calculate total records matching all criteria including the search term
        let totalRecords = await GuestMaster.aggregate([
            { $match: baseMatchCriteria },
            {
                $lookup: {
                    from: 'user_master',
                    localField: 'user_id',
                    foreignField: '_id',
                    as: 'user_info'
                }
            },
            { $unwind: '$user_info' },
            {
                $match: {
                    'user_info.freeze': { $ne: true },
                    'user_info.deleted_at': null
                }
            },
            { $match: searchMatchCriteria },
            { $count: 'count' }
        ]);


        return res.send(formatter.formatResponse(guests, 1, messages.guestsFetched, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};



module.exports = exportController;
