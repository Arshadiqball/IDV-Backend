const venueController = {};
const UserMaster = require("../../models/UserMaster");
const ResponseFormatter = require('../../utils/response-formatter');
const formatter = new ResponseFormatter();
const messages = require('../../config/messages');
const VenueImageMaster = require("../../models/VenueImageMaster");
const EventMaster = require("../../models/EventMaster");
const { default: mongoose } = require("mongoose");
const sendMail = require("../../utils/sendMail");
const { venueStatusUpdate, venueLoginCredentialMail, rejectMail, passwordUpdatedMail, RegistrationApprovalMail, freezeMailSend, unFreezeMailSend, deleteAccountMailSend, restoreAccountMailSend, rejectVenueMail } = require("../../utils/ContentProvider");
const sendNotification = require('../../utils/sendNotification')
const fs = require('fs');
const publicPath = basedir + "/public/";
const crypto = require('crypto');
const HistoryMaster = require("../../models/HistoryMaster");
const profileBaseUrl = `${APP_URL}/public/profile/`; // Define the base URL for profile images
const moment = require('moment');
const guestController = require("./guest.controller");
const GuestMaster = require("../../models/GuestMaster");
const { profile } = require("console");
const BlackListMemberMaster = require("../../models/BlackListMemberMaster");
// const sendSMS = require('../utils/sendSMS');
// Get Venue List

venueController.getVenueList = async (req, res) => {
    const { page = 1, limit = 10, search = '', status, from_date, end_date } = req.body;
    try {
        let skip = (page - 1) * limit;
        let adminStatus = { is_admin_approved: status };
        if (status == "decline") {
            adminStatus = { is_admin_approved: { $in: ["decline", "need_changes"] } };
        }

        function escapeRegex(string) {
            return string.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
        }

        let sanitizedSearch = escapeRegex(search);

        const searchFilter = {
            user_type: "venue",
            ...adminStatus,
            deleted_at: null,
            freeze_at: null,
            $or: [
                { user_name: { $regex: sanitizedSearch, $options: 'i' } },
                { email: { $regex: sanitizedSearch, $options: 'i' } },
                { company_name: { $regex: sanitizedSearch, $options: 'i' } }
            ]
        };

        if (from_date && end_date) {
            const parsedFromDate = moment.utc(from_date, "YYYY-MM-DD").startOf('day').toDate();
            const parsedEndDate = moment.utc(end_date, "YYYY-MM-DD").endOf('day').toDate();

            searchFilter.created_at = { $gte: parsedFromDate, $lte: parsedEndDate };
        }

        let venues = await UserMaster.find(searchFilter).select('freeze_at is_dashboard_data_export created_at updated_at profile user_name company_name email is_instagram_access ccode phone venue_location freeze user_type super_venue_id approve_member reject_reason level is_general_alert').sort({ _id: -1 })
            .skip(skip)
            .limit(parseInt(limit));
        let totalRecords = await UserMaster.countDocuments(searchFilter);


        return res.send(formatter.formatResponse({ venues, totalRecords }, 1, messages.venueListFetched, true));
    } catch (error) {
        console.error('venueController.getVenueList - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

venueController.getVenueNameList = async (req, res) => {
    try {
        let venues = await UserMaster.find({ user_type: "venue", deleted_at: null, is_admin_approved: "approved" }).select('_id company_name').sort({ _id: -1 });
        return res.send(formatter.formatResponse({ venues }, 1, messages.venueListFetched, true));
    } catch (error) {
        console.error('venueController.getVenueList - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

venueController.editReason = async (req, res) => {
    const { user_id, reject_reason } = req.body;
    try {
        let statusReject;

        let user = await UserMaster.findOne({ _id: user_id });
        if (!user) {
            return res.send(formatter.formatResponse({}, 0, messages.invalid_user_id, false));
        }

        if (reject_reason && reject_reason != "") {
            statusReject = await UserMaster.findOneAndUpdate({ _id: user_id }, { reject_reason: reject_reason, is_admin_approved: "need_changes" }, { new: true });
        } else {
            statusReject = await UserMaster.findOneAndUpdate({ _id: user_id }, { reject_reason: reject_reason, is_admin_approved: "decline" }, { new: true });
        }
        if (statusReject) {
            let mailContent = await rejectMail(user.user_name, reject_reason != "" ? reject_reason : "");
            sendMail(user.email.toLowerCase(), "Update on Your Application to La Dolce Vita Entertainment", mailContent);
        }
        return res.send(formatter.formatResponse({}, 1, messages.mail_sent, true));
    } catch (error) {
        console.error('venueController.getVenueList - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

venueController.getSubVenueList = async (req, res) => {
    const { page = 1, limit = 10, search = '', venue_id } = req.body;
    try {
        let skip = (page - 1) * limit;


        let searchFilter = {
            super_venue_id: venue_id,
            user_type: "subVenue",
            deleted_at: null,
            $or: [
                { user_name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { company_name: { $regex: search, $options: 'i' } }
            ]
        };

        let venues = await UserMaster.find(searchFilter).select('profile user_name company_name email ccode phone venue_location freeze updated_at user_type super_venue_id password').sort({ _id: -1 })
            .skip(skip)
            .limit(parseInt(limit));
        let totalRecords = await UserMaster.countDocuments(searchFilter);

        return res.send(formatter.formatResponse({ venues, totalRecords }, 1, messages.venueListFetched, true));
    } catch (error) {
        console.error('venueController.getVenueList - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

venueController.getHistory = async (req, res) => {
    let { page = 1, limit = 10, search = '', from_date, end_date } = req.body;
    let skip = (page - 1) * limit;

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
                    ccode: '$user_details.ccode',
                    phone: '$user_details.phone',
                    created_at: '$user_details.created_at',
                    country: '$user_details.country',
                    followers: '$user_details.followers',
                    reason: '$user_details.reason',
                    reject_reason: '$user_details.reject_reason',
                    freeze_reason: '$user_details.freeze_reason',
                    freeze_at: '$user_details.freeze_at'
                }
            },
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

        let totalRecordsCount = totalRecords.length > 0 ? totalRecords[0].total : 0;

        return res.send(formatter.formatResponse({ venues, totalRecords: totalRecordsCount }, 1, messages.historyFetched, true));
    } catch (error) {
        console.error("memberController.getHistory - ", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

venueController.restoreVenue = async (req, res) => {
    const { venue_id } = req.body;
    try {

        let user = await UserMaster.findOneAndUpdate({ _id: mongoose.Types.ObjectId(venue_id) }, { deleted_at: null, reason: null, deleted_by: null }, { new: true });

        if (user) {
            await UserMaster.updateMany({ super_venue_id: mongoose.Types.ObjectId(venue_id) }, { deleted_at: null, reason: null }, { new: true });

            await EventMaster.updateMany(
                { venue_id: mongoose.Types.ObjectId(venue_id) },
                { $set: { deleted_at: null } }
            );

            let lastVenue = await UserMaster.findOne({ user_type: 'venue', order: { $ne: null }, is_admin_approved: 'approved', deleted_at: null, freeze_at: null, freeze: false }, { order: 1 }).sort({ order: -1 });

            user.order = lastVenue.order ? lastVenue.order + 1 : null;
            await user.save();

            await HistoryMaster.findOneAndDelete({ user_id: mongoose.Types.ObjectId(venue_id), status: "delete", type: 'venue' })

            if (user) {
                let mailContent = await restoreAccountMailSend(user.user_name);
                sendMail(user.email.toLowerCase(), "Account Restored and Ready for Use", mailContent);
            }

            return res.send(formatter.formatResponse({}, 1, messages.venueRestore, true));
        } else {
            return res.send(formatter.formatResponse({}, 0, messages.invalidVenueId, false));
        }

    } catch (error) {
        console.error('venueController.getVenueList - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// Delete Venue
venueController.deleteVenue = async (req, res) => {
    const { venue_id, reason } = req.body;
    try {
        // let venue = await UserMaster.findOneAndUpdate({ _id: venue_id, deleted_at: null }, { deleted_at: new Date(), reason: reason });
        let venue = await UserMaster.findOne({ _id: venue_id, deleted_at: null });
        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidVenueId, false));
        }
        await UserMaster.findOneAndUpdate({ _id: mongoose.Types.ObjectId(venue_id) }, { order: null, deleted_at: new Date(), reason: reason, deleted_by: 'admin' });

        await UserMaster.updateMany({ order: { $ne: null }, order: { $gte: venue.order } }, { $inc: { order: -1 } });

        await UserMaster.updateMany({ super_venue_id: mongoose.Types.ObjectId(venue_id) }, { deleted_at: new Date(), reason: reason }, { new: true });

        await EventMaster.updateMany(
            { venue_id: mongoose.Types.ObjectId(venue_id) },
            { $set: { deleted_at: new Date() } }
        );


        await HistoryMaster.create({
            user_id: venue_id,
            type: "venue",
            status: "delete"
        })

        if (venue) {
            let mailContent = await deleteAccountMailSend(venue.user_name, reason);
            sendMail(venue.email.toLowerCase(), "Account Deletion Notification", mailContent);
        }


        let resMsg = venue.user_type == "subVenue" ? messages.staffMemberDeleted : messages.venueDeleted


        return res.send(formatter.formatResponse({}, 1, resMsg, true));
    } catch (error) {
        console.error('venueController.deleteVenue - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// Get Venue Details
venueController.getVenueDetails = async (req, res) => {
    const { venue_id } = req.body;
    try {
        let venue = await UserMaster.findById(venue_id).setOptions({ ignorePreHooks: true });
        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidVenueId, false));
        }

        let userImages = await VenueImageMaster.aggregate([
            {
                $match: { user_id: mongoose.Types.ObjectId(venue_id) }
            },
            {
                $project: {
                    image: {
                        $concat: [global.APP_URL, '/public/profile/', '$image']
                    }
                }
            }
        ]);
        venue._doc.userImages = userImages
        return res.send(formatter.formatResponse(venue, 1, messages.venueDetailsFetched, true));
    } catch (error) {
        console.error('venueController.getVenueDetails - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

venueController.freezeVenue = async (req, res) => {
    const { venue_id, isFreeze, freeze_reason } = req.body;
    try {
        let message = isFreeze ? messages.venueFrozen : messages.venueUnFrozen;

        let venue = await UserMaster.findById(venue_id).setOptions({ ignorePreHooks: true });
        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidVenueId, false));
        }
        venue = await UserMaster.findByIdAndUpdate(venue_id, { freeze: isFreeze, freeze_at: isFreeze ? new Date() : null, freeze_reason: freeze_reason }, { new: true }).setOptions({ ignorePreHooks: true });

        await UserMaster.updateMany({ super_venue_id: mongoose.Types.ObjectId(venue_id) }, { freeze: isFreeze, freeze_at: isFreeze ? new Date() : null, freeze_reason: freeze_reason }, { new: true });

        await EventMaster.updateMany(
            { venue_id: mongoose.Types.ObjectId(venue_id) },
            { $set: { freeze_at: isFreeze ? new Date() : null } }
        );

        if (isFreeze == true) {
            await HistoryMaster.create({
                user_id: venue_id,
                type: "venue",
                status: "freeze"
            });

            if (venue) {
                let mailContent = await freezeMailSend(venue.user_name, freeze_reason);
                sendMail(venue.email.toLowerCase(), "Account Suspension Notification", mailContent);
            }
        } else {
            await HistoryMaster.deleteOne({ user_id: mongoose.Types.ObjectId(venue_id) });

            if (venue) {
                let mailContent = await unFreezeMailSend(venue.user_name);
                sendMail(venue.email.toLowerCase(), "Account Unfrozen and Ready for Use", mailContent);
            }
        }
        return res.send(formatter.formatResponse({}, 1, message, true));
    } catch (error) {
        console.error('venueController.freezeVenue - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Edit Venue
venueController.editVenue = async (req, res) => {
    const { email, ccode, phone, is_profile_score_update, google_review_link, is_instagram_access, deleted_images, origionalPassword, venue_id, lat = 0.00, long = 0.00,
        user_name, company_name, country, instagram_handler, number_of_venues, venue_location, website, what_we_offer, description, password, create_event, approve_member,
        level, is_dashboard_access, is_dashboard_data_export } = req.body;
    try {
        let venue = await UserMaster.findOne({ _id: venue_id })

        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidVenueId, false));
        }

        let checkEmail = await UserMaster.findOne({ email: email, user_type: "venue" });
        if (checkEmail) {
            if (checkEmail._id != venue_id) {
                return res.send(formatter.formatResponse({}, 0, messages.already_register_email, false));
            }
        }
        let checkPhone = await UserMaster.findOne({ ccode: ccode, phone: phone, user_type: "venue" });
        if (checkPhone) {
            if (checkPhone._id != venue_id) {
                return res.send(formatter.formatResponse({}, 0, messages.already_register_phone, false));
            }
        }

        let isImages = false;
        let profileImage;
        let venueImages = []
        if (req.files && req.files.length > 0) {
            req.files.forEach(element => {
                if (element.fieldname == "profile") {
                    profileImage = element.filename
                }
                else if (element.fieldname == "images") {
                    isImages = true;
                    venueImages.push(element.filename)
                }
            });
        }

        if (deleted_images && deleted_images.length > 0) {
            let images = await VenueImageMaster.find({ _id: { $in: deleted_images } });

            for (let image of images) {
                await VenueImageMaster.deleteOne({ _id: image._id })

                let filePath = publicPath + "profile/" + image.image
                fs.unlink(filePath, (err) => {
                    if (err) {
                        console.error(`Error deleting file ${filePath}:`, err.message);
                    }
                });

            }
        }

        if (isImages) {

            for (let url of venueImages) {
                await VenueImageMaster.create({ user_id: venue_id, image: url });
            }
        }

        if (what_we_offer && what_we_offer.length > 0) {
            await UserMaster.findOneAndUpdate({ _id: venue_id }, { what_we_offer: [] })
        }

        if (password && password != "" && venue.password != password) {
            // let mailMessage = `${messages.updated_password} ${origionalPassword}`;
            // let mailContent = await venueStatusUpdate(user_name ? user_name : venue.user_name, mailMessage);
            // sendMail(venue.email, "Venue Member Updated", mailContent);

            let mailContent = await passwordUpdatedMail(user_name ? user_name : venue.user_name, email ? email : venue.email, origionalPassword);
            sendMail(venue.email.toLowerCase(), "Venue Password Updated by Admin", mailContent);
        }


        venue = await UserMaster.findOneAndUpdate({ _id: venue_id }, {
            profile: profileImage ? profileImage : venue.profile,
            origional_password: origionalPassword ? origionalPassword : venue.origional_password,
            google_review_link: google_review_link ? google_review_link : venue.google_review_link,
            is_instagram_access: is_instagram_access ? is_instagram_access : venue.is_instagram_access,
            user_name: user_name ? user_name : venue.user_name,
            company_name: company_name ? company_name : venue.company_name,
            email: email ? email : venue.email,
            ccode: ccode ? ccode : venue.ccode,
            phone: phone ? phone : venue.phone,
            country: country ? country : venue.country,
            instagram_handler: instagram_handler ? instagram_handler : venue.instagram_handler,
            number_of_venues: number_of_venues ? number_of_venues : venue.number_of_venues,
            venue_location: venue_location ? venue_location : venue.venue_location,
            website: website ? website : venue.website,
            what_we_offer: what_we_offer ? what_we_offer : venue.what_we_offer,
            description: description ? description : venue.description,
            create_event: create_event ? create_event : venue.create_event,
            approve_member: approve_member ? approve_member : venue.approve_member,
            is_profile_score_update: is_profile_score_update ? is_profile_score_update : venue.is_profile_score_update,
            password: password ? password : venue.password,
            location: {
                type: "Point",
                coordinates: [long ? long : venue.long, lat ? lat : venue.lat],
            },
            level: level ? level : venue.level,
            is_dashboard_access: is_dashboard_access ? is_dashboard_access : venue.is_dashboard_access,
            is_dashboard_data_export: is_dashboard_data_export ? is_dashboard_data_export : venue.is_dashboard_data_export,
        }, { new: true });

        let userImages = await VenueImageMaster.aggregate([
            {
                $match: { user_id: mongoose.Types.ObjectId(venue_id) }
            },
            {
                $project: {
                    image: {
                        $concat: [global.APP_URL, '/public/profile/', '$image']
                    }
                }
            }
        ]);
        venue._doc.userImages = userImages


        return res.send(formatter.formatResponse({ venue }, 1, messages.venueUpdated, true));
    } catch (error) {
        console.error('venueController.editVenue - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Create Venue
venueController.createVenue = async (req, res) => {
    let { is_profile_score_update, user_name, company_name, origionalPassword, is_admin_approved, google_review_link, is_instagram_access, email, country_code, ccode, phone,
        country, create_event, approve_member, instagram_handler, number_of_venues, venue_location, lat = 0.00, long = 0.00, website, what_we_offer, description, password,
        level, is_dashboard_access, is_dashboard_data_export } = req.body;
    try {

        let user = await UserMaster.findOne({ email: email.toLowerCase() });

        if (user) {
            if (user.deleted_at != null) {
                return res.send(formatter.formatResponse({}, 0, messages.deleted_user, false));
            } else if (user.email.toLowerCase() == email.toLowerCase()) {
                return res.send(formatter.formatResponse({}, 0, messages.already_register_email, false));
            }
        }
        let userPhoneExist = await UserMaster.findOne({ ccode, phone });
        if (userPhoneExist) {
            return res.send(formatter.formatResponse({}, 0, messages.already_register_phone, false));
        }

        let profileImage;
        let venueImages = []
        if (req.files && req.files.length > 0) {
            req.files.forEach(element => {
                if (element.fieldname == "profile") {
                    profileImage = element.filename
                }
                else if (element.fieldname == "images") {
                    venueImages.push(element.filename)
                }
            });
        }
        let lastVenue = await UserMaster.findOne({ user_type: 'venue', order: { $ne: null }, is_admin_approved: 'approved', deleted_at: null, freeze_at: null, freeze: false }, { order: 1 }).sort({ order: -1 });

        let newVenue = await UserMaster.create({
            profile: profileImage,
            user_name,
            company_name,
            google_review_link,
            is_instagram_access,
            email: email.toLowerCase(),
            country_code,
            ccode,
            phone,
            number_of_venues,
            is_admin_approved,
            venue_location,
            origional_password: origionalPassword,
            location: {
                type: "Point",
                coordinates: [long, lat],
            },
            country,
            website,
            instagram_handler,
            what_we_offer,
            description,
            password,
            create_event,
            approve_member,
            is_admin_approved: "approved",
            user_type: "venue",
            is_profile_score_update,
            order: lastVenue.order ? lastVenue.order + 1 : null,
            level,
            is_dashboard_access,
            is_dashboard_data_export
        })

        for (let url of venueImages) {
            await VenueImageMaster.create({ user_id: newVenue._id, image: url });
        }

        userImages = await VenueImageMaster.aggregate([
            {
                $match: { user_id: newVenue._id }
            },
            {
                $project: {
                    image: {
                        $concat: [global.APP_URL, '/public/profile/', '$image']
                    }
                }
            }
        ]);
        newVenue._doc.userImages = userImages

        // let users = await UserMaster.find({ is_admin_approved: "approved", country: newVenue.country, deleted_at: null, freeze: false, user_type: "member" })
        // if (users && users.length > 0) {
        //     for (let i = 0; i < users.length; i++) {
        //         let user = users[i];
        //         if (user) {
        //             let message = `${newVenue?.company_name} venue is created`
        //             let notifiObj = {
        //                 receiver_id: user._id,
        //                 msg: message,
        //                 event_id: newVenue._id,
        //                 notiType: 'New Venue',
        //             }
        //             let pushNotification = true
        //             let device_token = user?.device_token

        //             await sendNotification(notifiObj, pushNotification, device_token, message)
        //         }
        //     }
        // }

        let mailContent = await venueLoginCredentialMail(user_name, email, origionalPassword);
        sendMail(email.toLowerCase(), "Welcome to " + APP_NAME, mailContent);

        return res.send(formatter.formatResponse(newVenue, 1, messages.venueCreated, true));
    } catch (error) {
        console.error('venueController.createVenue - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Create Venue
venueController.addVenueMember = async (req, res) => {
    let { venue_id, user_name, email, ccode, phone, password, origionalPassword } = req.body;

    try {

        let venue = await UserMaster.findOne({ _id: venue_id, deleted_at: null })

        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidVenueId, false));
        }

        let user = await UserMaster.findOne({
            $and: [
                {
                    $or: [
                        { email: email.toLowerCase() },
                        // { ccode: ccode, phone: phone }
                    ]
                },
                {
                    user_type: { $in: ["subVenue", "venue"] }
                }
            ]
        });

        if (user) {
            if (user.email.toLowerCase() === email.toLowerCase()) {
                return res.send(formatter.formatResponse({}, 0, messages.already_register_email, false));
            } else if (user.deleted_at != null) {
                return res.send(formatter.formatResponse({}, 0, messages.deleted_user, false));
            }
            // else {
            //     return res.send(formatter.formatResponse({}, 0, messages.already_register_phone, false));
            // }
        }

        let profileImage;
        if (req.file) {
            profileImage = req.file.filename
        }

        let newVenue = await UserMaster.create({
            profile: profileImage,
            user_name,
            email: email.toLowerCase(),
            ccode,
            phone,
            password,
            origional_password: origionalPassword,
            super_venue_id: venue_id,
            company_name: venue.company_name,
            country_code: venue.country_code,
            number_of_venues: venue.number_of_venues,
            venue_location: venue.venue_location,
            location: venue.location,
            country: venue.country,
            website: venue.website,
            instagram_handler: venue.instagram_handler,
            what_we_offer: venue.what_we_offer,
            description: venue.description,
            create_event: venue.create_event,
            approve_member: venue.approve_member,
            is_admin_approved: "approved",
            user_type: "subVenue"
        })


        userImages = await VenueImageMaster.aggregate([
            {
                $match: { user_id: venue_id }
            },
            {
                $project: {
                    image: {
                        $concat: [global.APP_URL, '/public/profile/', '$image']
                    }
                }
            }
        ]);
        newVenue._doc.userImages = userImages

        let mailContent = await venueLoginCredentialMail(user_name, email, origionalPassword);
        sendMail(email.toLowerCase(), "Sub Venue Member Added", mailContent);

        return res.send(formatter.formatResponse(newVenue, 1, messages.staffMemberCreated, true));
    } catch (error) {
        console.error('venueController.createVenue - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// Edit Venue
venueController.editVenueMember = async (req, res) => {
    const { user_name, venue_id, email, ccode, phone, password, origionalPassword } = req.body;
    try {

        let venue = await UserMaster.findOne({ _id: venue_id })


        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidVenueId, false));
        }
        let profileImage;
        if (req.file) {
            profileImage = req.file.filename
        }

        if (password && password != "" && venue.password != password) {
            let mailMessage = `${messages.updated_password} ${origionalPassword}`;
            let mailContent = await passwordUpdatedMail(user_name ? user_name : venue.user_name, venue.email, origionalPassword);
            sendMail(venue.email.toLowerCase(), "Venue Password Updated by Admin", mailContent);
        }

        venue = await UserMaster.findOneAndUpdate({ _id: venue_id }, {
            profile: profileImage ? profileImage : venue.profile,
            user_name: user_name ? user_name : venue.user_name,
            email: email ? email : venue.email,
            ccode: ccode ? ccode : venue.ccode,
            phone: phone ? phone : venue.phone,
            password: password ? password : venue.password,
            origional_password: origionalPassword ? origionalPassword : venue.origional_password

        }, { new: true });

        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidVenueId, false));
        }
        return res.send(formatter.formatResponse({ venue }, 1, messages.staffMemberUpdated, true));
    } catch (error) {
        console.error('venueController.editVenue - ', error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// Venue Accept/Reject API
venueController.venueAcceptReject = async (req, res) => {
    const { user_id, status, reject_reason, level } = req.body;
    try {

        let venue = await UserMaster.findOne({ _id: user_id })
        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, messages.invalidVenueId, false));
        }

        // if (venue.is_admin_approved == status) {
        //     return res.send(formatter.formatResponse({}, 0, messages.venue_already_approved + status, false));
        // }

        let updatedVenue = await UserMaster.findOneAndUpdate(
            { _id: mongoose.Types.ObjectId(user_id), user_type: 'venue' },
            { $set: { is_admin_approved: status, updated_at: Date.now() } },
            { new: true }
        );

        let message = status === 'approved' ? messages.venueApproved : messages.venueRejected;

        if (status === 'approved') {


            await UserMaster.updateMany({ _id: mongoose.Types.ObjectId(user_id), user_type: 'venue' },
                { $set: { level: level } });

            let lastVenue = await UserMaster.findOne({ user_type: 'venue', order: { $ne: null }, is_admin_approved: 'approved', deleted_at: null, freeze_at: null, freeze: false }, { order: 1 }).sort({ order: -1 });

            updatedVenue.order = lastVenue?.order ? lastVenue?.order + 1 : null;
            await updatedVenue.save();

            let mailContent = await RegistrationApprovalMail(venue.user_name);
            sendMail(venue.email.toLowerCase(), "Welcome to " + APP_NAME, mailContent);

            // let users = await UserMaster.find({ is_admin_approved: "approved", country: updatedVenue.country, deleted_at: null, freeze: false, user_type: "member" })
            // if (users && users.length > 0) {
            //     for (let i = 0; i < users.length; i++) {
            //         let user = users[i];
            //         if (user) {
            //             let message = `${updatedVenue?.company_name} venue is created`
            //             let notifiObj = {
            //                 receiver_id: user._id,
            //                 msg: message,
            //                 event_id: user_id,
            //                 notiType: 'New Venue',
            //             }
            //             let pushNotification = true
            //             let device_token = user?.device_token

            //             await sendNotification(notifiObj, pushNotification, device_token, message)
            //         }
            //     }
            // }
        } else {
            let statusReject;
            if (reject_reason && reject_reason != "") {
                statusReject = await UserMaster.findOneAndUpdate({ _id: user_id }, { reject_reason: reject_reason, is_admin_approved: "need_changes" }, { new: true });
            } else {
                statusReject = await UserMaster.findOneAndUpdate({ _id: user_id }, { reject_reason: reject_reason, is_admin_approved: "decline" }, { new: true });
            }
            if (statusReject) {
                let mailContent = await rejectVenueMail(venue.user_name, reject_reason != "" ? reject_reason : "");
                sendMail(venue.email.toLowerCase(), "Your Application Update", mailContent);
            }

        }


        return res.send(formatter.formatResponse({}, 1, message, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

venueController.venueIndexingList = async (req, res) => {
    const { page = 1, limit = 10, search = '' } = req.body;
    const skip = (page - 1) * limit;

    try {
        const escapeRegex = (string) => string.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
        const sanitizedSearch = escapeRegex(search);

        const matchQuery = {
            user_type: 'venue',
            is_admin_approved: 'approved',
            deleted_at: null,
            freeze_at: null,
            freeze: false,
            order: { $ne: null },
        };

        if (search) {
            matchQuery.$or = [
                { user_name: { $regex: sanitizedSearch, $options: 'i' } },
                { last_name: { $regex: sanitizedSearch, $options: 'i' } },
                { company_name: { $regex: sanitizedSearch, $options: 'i' } },
                { email: { $regex: sanitizedSearch, $options: 'i' } },
                { order: { $regex: sanitizedSearch, $options: 'i' } }
            ];
        }

        const result = await UserMaster.aggregate([
            { $match: matchQuery },
            { $sort: { order: 1 } },
            {
                $facet: {
                    data: [
                        { $skip: skip },
                        { $limit: parseInt(limit) },
                        {
                            $project: {
                                user_name: 1,
                                last_name: 1,
                                company_name: 1,
                                email: 1,
                                ccode: 1,
                                phone: 1,
                                venue_location: 1,
                                created_at: 1,
                                order: 1,
                                profile: {
                                    $cond: {
                                        if: { $gt: ["$profile", ""] },
                                        then: { $concat: [global.APP_URL, '/public/profile/', "$profile"] },
                                        else: ""
                                    }
                                }
                            }
                        }
                    ],
                    totalCount: [
                        { $count: "count" }
                    ]
                }
            }
        ]);

        const venueList = result[0]?.data || [];
        const totalData = result[0]?.totalCount[0]?.count || 0;

        const response = {
            total_data: totalData,
            data: venueList
        };

        return res.send(formatter.formatResponse(response, 1, 'list_success', true));
    } catch (error) {
        console.error("venueIndexingList error:", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


// venueController.venueIndexingChange = async (req, res) => {
//     const { venue_id, index } = req.body;
//     try {
//         const currentVenue = await UserMaster.findById(venue_id);
//         if (!currentVenue) {
//             return res.send(formatter.formatResponse({}, 0, 'venue_not_found', false));
//         }

//         const currentOrder = currentVenue.order
//         // if (currentOrder === index) {
//         //     return res.send(formatter.formatResponse({}, 1, 'order_unchanged', true));
//         // }

//         if (currentOrder < index) {
//             // Moving down in order
//             // await UserMaster.updateMany(
//             //     { order: { $gt: currentOrder, $lte: index } },
//             //     { $inc: { order: -1 } }
//             // );
//             await UserMaster.updateMany({ order: { $ne: null }, order: { $lte: index } }, { $inc: { order: -1 } })
//         } else {
//             // Moving up in order
//             // await UserMaster.updateMany(
//             //     { order: { $lt: currentOrder, $gte: index } },
//             //     { $inc: { order: 1 } }
//             // );
//             await UserMaster.updateMany({ order: { $ne: null }, order: { $gte: index } }, { $inc: { order: 1 } })
//         }

//         await UserMaster.findOneAndUpdate({ _id: venue_id }, { order: index }, { new: true });

//         return res.send(formatter.formatResponse({}, 1, 'order_change_success', true));
//     } catch (error) {
//         return res.send(formatter.formatResponse({}, 0, error.message, false));
//     }
// };

venueController.venueIndexingChange = async (req, res) => {
    const { venue_id, index } = req.body;
    try {
        // Fetch the current venue's order
        const currentVenue = await UserMaster.findById(venue_id);
        if (!currentVenue) {
            return res.send(formatter.formatResponse({}, 0, 'venue_not_found', false));
        }

        const currentOrder = currentVenue.order;

        // If the order doesn't change, do nothing
        // if (currentOrder === index) {
        //     return res.send(formatter.formatResponse({}, 0, 'order_unchanged', true));
        // }

        // Update orders for affected venues
        if (currentOrder < index) {
            // Moving down in order
            await UserMaster.updateMany({ order: { $gt: currentOrder, $lte: index } }, { $inc: { order: -1 } });
        } else {
            // Moving up in order
            await UserMaster.updateMany({ order: { $lt: currentOrder, $gte: index } }, { $inc: { order: 1 } });
        }

        // Update the current venue's order
        const venueOrderChange = await UserMaster.findOneAndUpdate(
            { _id: venue_id },
            { order: index },
            { new: true }
        );

        return res.send(formatter.formatResponse(venueOrderChange, 1, 'order_change_success', true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

venueController.orderWiseVenue = async (req, res) => {
    const { order } = req.body;
    try {
        const venueDtl = await UserMaster.findOne({ order: order });

        return res.send(formatter.formatResponse(venueDtl, 1, 'data_success', true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// venueController.blockedMemberListByVenue = async (req, res) => {
//     try {
//         const { venue_id, page = 1, limit = 10 } = req.body;
//         const skip = (page - 1) * limit;

//         const venue = await UserMaster.findById(venue_id);
//         if (!venue) {
//             return res.send(formatter.formatResponse({}, 0, 'venue_not_found', false));
//         }

//         const pipeline = [
//             {
//                 $match: {
//                     venue_id: mongoose.Types.ObjectId(venue_id),
//                     score_status: { $elemMatch: { $in: ["unfit_profile"] } },
//                     deleted_at: null,
//                 }
//             },
//             {
//                 $sort: { created_at: -1 }
//             },
//             {
//                 $group: {
//                     _id: "$user_id", // group by user_id to get unique members
//                     guestData: { $first: "$$ROOT" } // pick the latest guest record for each user
//                 }
//             },
//             {
//                 $replaceRoot: { newRoot: "$guestData" }
//             },
//             {
//                 $lookup: {
//                     from: "user_master",
//                     localField: "user_id",
//                     foreignField: "_id",
//                     as: "member_details"
//                 }
//             },
//             {
//                 $unwind: "$member_details"
//             },
//             {
//                 $project: {
//                     _id: 1,
//                     guest_id: "$_id",
//                     score_status: 1,
//                     venue_id: 1,
//                     user_id: 1,
//                     member_details: {
//                         _id: 1,
//                         user_name: 1,
//                         last_name: 1,
//                         email: 1,
//                         phone: 1,
//                         ccode: 1,
//                         profile: {
//                             $cond: {
//                                 if: { $gt: ["$member_details.profile", ""] },
//                                 then: {
//                                     $concat: [profileBaseUrl, "$member_details.profile"]
//                                 },
//                                 else: ""
//                             }
//                         }
//                     }
//                 },
//             },
//             {
//                 $skip: skip
//             },
//             {
//                 $limit: limit
//             }
//         ];

//         const result = await GuestMaster.aggregate(pipeline);

//         const totalCountAggregation = await GuestMaster.aggregate([
//             {
//                 $match: {
//                     venue_id: mongoose.Types.ObjectId(venue_id),
//                     score_status: { $elemMatch: { $in: ["unfit_profile"] } },
//                     deleted_at: null,
//                 }
//             },
//             {
//                 $group: {
//                     _id: "$user_id"
//                 }
//             },
//             {
//                 $count: "total"
//             }
//         ]);

//         const totalCount = totalCountAggregation.length > 0 ? totalCountAggregation[0].total : 0;

//         return res.send(formatter.formatResponse({ result, totalCount }, 1, 'unique_blocked_member_list', true));
//     } catch (error) {
//         console.error("Error in blockedMemberByvenue:", error);
//         return res.send(formatter.formatResponse({}, 0, error.message, false));
//     }
// };

venueController.blockedMemberListByVenue = async (req, res) => {
    try {
        const { venue_id, page = 1, limit = 10, is_overall } = req.body;

        if (!is_overall && !venue_id) {
            return res.send(formatter.formatResponse({}, 0, "Venue ID is required", false));
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const matchCondition = {
            deleted_at: null,
            ...(is_overall ? {} : { venue_id: new mongoose.Types.ObjectId(venue_id) })
        };

        const [blockedMembers, totalCount] = await Promise.all([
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
                { $skip: skip },
                { $limit: parseInt(limit) },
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
                                    then: { $concat: [profileBaseUrl, '$member_details.profile'] },
                                    else: ''
                                }
                            }
                        }
                    }
                }
            ]),
            (async () => {
                const distinctUsers = await BlackListMemberMaster.distinct("user_id", matchCondition);
                return distinctUsers.length;
            })()
        ]);

        return res.send(formatter.formatResponse({
            total: totalCount,
            page: parseInt(page),
            limit: parseInt(limit),
            data: blockedMembers
        }, 1, "Blocked members fetched successfully", true));

    } catch (error) {
        console.error("Error in blockedMemberListByVenue:", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};



venueController.unBlockedMemberByVenue = async (req, res) => {
    try {
        const { venue_id, member_id } = req.body;

        const venue = await UserMaster.findById(venue_id);

        if (!venue) {
            return res.send(formatter.formatResponse({}, 0, 'venue_not_found', false));
        }

        const member = await UserMaster.findOne({ user_id: member_id });

        if (!member) {
            return res.send(formatter.formatResponse({}, 0, 'member_not_found', false));
        }

        const updateResult = await GuestMaster.updateMany(
            { venue_id: venue_id, user_id: member_id },
            { $pull: { score_status: "unfit_profile" } }
        );

        await BlackListMemberMaster.deleteMany({ venue_id: venue_id, user_id: member_id });

        return res.send(formatter.formatResponse(updateResult, 1, 'member_unblocked_success', true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

venueController.blockedMemberByVenue = async (req, res) => {
    try {
        const { venue_ids, user_id } = req.body;

        const userDetails = await UserMaster.findOne({ _id: user_id });
        if (!userDetails) {
            return res.send(formatter.formatResponse({}, 0, 'user_not_found', false));
        }

        await BlackListMemberMaster.deleteMany({ user_id: user_id });

        const blackListArray = [];

        for (const element of venue_ids) {
            const checkVenue = await UserMaster.findOne({ _id: element });
            const checkBlackList = await BlackListMemberMaster.findOne({ venue_id: element, user_id: user_id });
            if (checkVenue && !checkBlackList) blackListArray.push({ venue_id: element, user_id: user_id });
        }

        const result = await BlackListMemberMaster.insertMany(blackListArray);

        return res.send(formatter.formatResponse(result, 1, 'blocked_member_success', true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

module.exports = venueController;
