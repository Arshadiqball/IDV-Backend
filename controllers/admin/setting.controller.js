const ResponseFormatter = require('../../utils/response-formatter');
const formatter = new ResponseFormatter();
const message = require('../../config/messages')

const AdminMaster = require('../../models/AdminMaster');
const ConfigMaster = require('../../models/ConfigMaster');
const TemplateMaster = require('../../models/TemplateMaster');
const CustomTemplateMaster = require('../../models/CustomTemplateMaster');
const TemplateMediaMaster = require('../../models/TemplateMediaMaster');
const sendNotification = require('../../utils/sendNotification')
// const sendSMS = require('../../utils/sendSMS');
const publicPath = basedir + "/public/";
const fs = require('fs');
const mongoose = require('mongoose');
const UserMaster = require('../../models/UserMaster');
const sendMail = require("../../utils/sendMail");
const { contactUsMail, registerMail, sendLoginCredentialsMail } = require("../../utils/ContentProvider");
const adminController = require('./admin.controller');
const { sendFirebaseNotificationToMultiple } = require('../../utils/notification');
const NotificationMaster = require('../../models/NotificationMaster');
const { log } = require('console');
const settingController = {};

// Create sub admin
settingController.createSubAdmin = async (req, res) => {
    const { name, email, password, origional_password, is_trusted } = req.body;

    try {
        let admin = await AdminMaster.findOne({ email: email.toLowerCase() });
        if (admin) {
            return res.send(formatter.formatResponse({}, 0, message.already_register_email, false));
        }

        admin = await AdminMaster.create({
            is_sub: true,
            name: name,
            email: email.toLowerCase(),
            password: password,
            is_trusted: is_trusted
        })

        let mailContent = await sendLoginCredentialsMail(name, email, origional_password);
        sendMail(email.toLowerCase(), "Subadmin Created", mailContent);

        return res.send(formatter.formatResponse({}, 1, message.sub_admin_created, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


settingController.getSubAdmin = async (req, res) => {
    const { page = 1, limit = 10, search = '' } = req.body;
    let skip = (page - 1) * limit;

    try {
        // Create a filter to match based on search input
        function escapeRegex(string) {
            return string.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
        }
        let sanitizedSearch = escapeRegex(search);

        let filter = {
            is_sub: true,
            name: { $regex: sanitizedSearch, $options: 'i' } // Case-insensitive search on the name field
        };

        // Retrieve the sub-admins with pagination and filtering
        let sub_admins = await AdminMaster.find(filter).select('name is_sub email is_trusted')
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ _id: -1 }) // Optional: sort by name in ascending order
            .lean();

        // Get the total count for the search filter
        let totalRecords = await AdminMaster.countDocuments(filter);

        return res.send(formatter.formatResponse({ sub_admins, totalRecords }, 1, message.list_success, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

settingController.deleteSubAdmin = async (req, res) => {
    let { sub_admin_id } = req.body
    try {
        await AdminMaster.findOneAndDelete({ _id: sub_admin_id })
        return res.send(formatter.formatResponse({}, 1, message.sub_admin_deleted, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

settingController.editSubAdmin = async (req, res) => {
    const { email, name, sub_admin_id, is_trusted } = req.body;

    try {
        let admin = await AdminMaster.findOne({ email: email.toLowerCase(), _id: { $ne: sub_admin_id } })

        if (admin) {
            return res.send(formatter.formatResponse({}, 0, message.already_register_email, false));
        }

        admin = await AdminMaster.findByIdAndUpdate(
            sub_admin_id,
            { email: email.toLowerCase(), name, is_trusted },
            { new: true }
        );

        if (admin) {
            return res.send(formatter.formatResponse(admin, 1, message.sub_admin_updated, true));
        } else {
            return res.send(formatter.formatResponse({}, 0, message.subadmin_not_found, false));
        }
    } catch (error) {
        // console.log("error====" + error);

        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

settingController.addTemplate = async (req, res) => {
    const { title, type, description, venue_id } = req.body;
    try {
        let templateImage = [];
        if (req.files && req.files.length > 0) {
            req.files.forEach(element => {
                if (element.fieldname == "template_image") {
                    let type = element.mimetype.startsWith("image/") ? "image" : element.mimetype.startsWith("video/") ? "video" : "unknown";
                    templateImage.push({ url: element.filename, type });
                }
            });
        }
        if (venue_id) {
            let templateExist = await CustomTemplateMaster.findOne({ venue_id, type })
            if (templateExist) {
                return res.send(formatter.formatResponse({}, 0, message.template_already_exist, false));
            }
            let template = await CustomTemplateMaster.create({ venue_id, title, type, description });
            if (templateImage && templateImage.length > 0) {
                for (let image of templateImage) {
                    await TemplateMediaMaster.create({ custom_template_id: template._id, image: image.url, type: image.type });
                }
            }

        } else {
            if (type != "Custom") {
                let templateExist = await TemplateMaster.findOne({ type: type });
                if (templateExist) {
                    return res.send(formatter.formatResponse({}, 0, message.template_already_exist, false));
                }
            }
            let template = await TemplateMaster.create({ title, type, description });
            if (templateImage && templateImage.length > 0) {
                for (let image of templateImage) {
                    await TemplateMediaMaster.create({ template_id: template._id, image: image.url, type: image.type });
                }
            }
        }

        return res.send(formatter.formatResponse({}, 1, message.template_added, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

settingController.editTemplate = async (req, res) => {
    const { template_id, title, description, deleted_images, venue_id } = req.body;

    try {

        if (venue_id) {
            await CustomTemplateMaster.findOneAndUpdate({ _id: template_id }, { title, description, updated_at: new Date() })
        } else {
            await TemplateMaster.findOneAndUpdate({ _id: template_id }, { title, description, updated_at: new Date() })
        }

        if (deleted_images && deleted_images.length > 0) {
            let images = await TemplateMediaMaster.find({ _id: { $in: deleted_images } });

            for (let image of images) {
                await TemplateMediaMaster.deleteOne({ _id: image._id })

                let filePath = publicPath + "template_image/" + image.image
                fs.unlink(filePath, (err) => {
                    if (err) {
                        console.error(`Error deleting file ${filePath}:`, err.message);
                    }
                });

            }
        }
        let templateImage = [];
        if (req.files && req.files.length > 0) {
            req.files.forEach(element => {

                if (element.fieldname == "template_image") {
                    let type = element.mimetype.startsWith("image/") ? "image" : element.mimetype.startsWith("video/") ? "video" : "unknown";
                    templateImage.push({ url: element.filename, type });
                }
            });

            for (image of templateImage) {
                if (venue_id) {
                    await TemplateMediaMaster.create({ custom_template_id: template_id, image: image.url, type: image.type });
                } else {
                    await TemplateMediaMaster.create({ template_id: template_id, image: image.url, type: image.type });
                }

            }


        }
        return res.send(formatter.formatResponse({}, 1, message.template_updated, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

settingController.deleteTemplate = async (req, res) => {
    let { template_id, venue_id } = req.body
    try {
        let images;
        if (venue_id) {
            await CustomTemplateMaster.findOneAndDelete({ _id: template_id })
            images = await TemplateMediaMaster.find({ custom_template_id: template_id });
        } else {
            await TemplateMaster.findOneAndDelete({ _id: template_id })
            images = await TemplateMediaMaster.find({ template_id: template_id });
        }

        if (images) {
            for (let image of images) {
                await TemplateMediaMaster.deleteOne({ _id: image._id })
                let filePath = publicPath + "template_image/" + image.image
                fs.unlink(filePath, (err) => {
                    if (err) {
                        console.error(`Error deleting file ${filePath}:`, err.message);
                    }
                });

            }
        }
        return res.send(formatter.formatResponse({}, 1, message.template_deleted, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

settingController.getTemplates = async (req, res) => {
    const { page = 1, limit = 10, search = '', type } = req.body;
    let skip = (page - 1) * limit;

    function escapeRegex(string) {
        return string.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
    }
    let sanitizedSearch = escapeRegex(search);

    let filter = {
        $or: [
            { title: { $regex: sanitizedSearch, $options: 'i' } },
            { type: { $regex: sanitizedSearch, $options: 'i' } },
            { description: { $regex: sanitizedSearch, $options: 'i' } }
        ]
    };

    if (type == "Custom") {
        filter.type = "Custom"
    } else {
        filter.type = { $ne: "Custom" };
    }

    try {
        let templates = await TemplateMaster.aggregate([
            {
                $match: filter // Apply the search filter
            },
            {
                $lookup: {
                    from: 'template_media_master',
                    localField: '_id',
                    foreignField: 'template_id',
                    as: 'media'
                }
            },
            {
                $addFields: {
                    media: {
                        $map: {
                            input: '$media',
                            as: 'item',
                            in: {
                                url: {
                                    $cond: {
                                        if: { $gt: ['$$item.image', ''] },
                                        then: { $concat: [APP_URL + "/public/template_image/", '$$item.image'] },
                                        else: ''
                                    }
                                },
                                type: '$$item.type',
                                _id: '$$item._id'
                            }
                        }
                    }
                }
            },
            {
                $sort: { _id: -1 } // Sort by _id descending
            },
            { $skip: skip },
            { $limit: parseInt(limit) }
        ]);

        let totalRecords = await TemplateMaster.countDocuments(filter);

        return res.send(formatter.formatResponse({ templates, totalRecords }, 1, message.template_fetched_success, true));
    } catch (error) {
        console.error("settingController.getTemplates - ", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

settingController.getCustomTemplates = async (req, res) => {
    const { page = 1, limit = 10, search = '', venue_id } = req.body;
    let skip = (page - 1) * limit;

    let filter = {
        $and: [
            {
                $or: [
                    { title: { $regex: search, $options: 'i' } },
                    { type: { $regex: search, $options: 'i' } },
                    { description: { $regex: search, $options: 'i' } }
                ]
            },
            {
                venue_id: mongoose.Types.ObjectId(venue_id),
            }
        ]
    };

    try {
        let templates = await CustomTemplateMaster.aggregate([
            {
                $match: filter // Apply the search filter
            },
            {
                $lookup: {
                    from: 'template_media_master',
                    localField: '_id',
                    foreignField: 'custom_template_id',
                    as: 'media'
                }
            },
            {
                $addFields: {
                    media: {
                        $map: {
                            input: '$media',
                            as: 'item',
                            in: {
                                url: {
                                    $cond: {
                                        if: { $gt: ['$$item.image', ''] },
                                        then: { $concat: [APP_URL + "/public/template_image/", '$$item.image'] },
                                        else: ''
                                    }
                                },
                                type: '$$item.type',
                                _id: '$$item._id'
                            }
                        }
                    }
                }
            },
            {
                $sort: { _id: -1 } // Sort by _id descending
            },
            { $skip: skip },
            { $limit: parseInt(limit) }
        ]);

        let totalRecords = await CustomTemplateMaster.countDocuments(filter);

        return res.send(formatter.formatResponse({ templates, totalRecords }, 1, message.template_fetched_success, true));
    } catch (error) {
        console.error("settingController.getTemplates - ", error);
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


settingController.addConfig = async (req, res) => {
    const { auto_select_member, event_open_registration_date } = req.body;

    try {
        let config = await ConfigMaster.findOne()

        if (!config) {
            await ConfigMaster.create({
                event_open_registration_date,
                auto_select_member
            })
        }
        return res.send(formatter.formatResponse({}, 1, message.config_added, true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

// settingController.sendTemplateMessage = async (req, res) => {
//     const { user_ids, template_id } = req.body;
//     try {
//         if (user_ids) {
//             let member = await UserMaster.find({ _id: { $in: user_ids.map((id) => mongoose.Types.ObjectId(id)) } });
//             let template = await TemplateMaster.findOne({ _id: template_id, type: "Custom" });

//             if (member && member.length > 0) {
//                 for (guest of member) {
//                     let notifiObj = {
//                         receiver_id: guest._id,
//                         msg: template?.description,
//                         event_id: template._id,   //set template _id
//                         title: template.title,
//                         notiType: 'Custom Template',
//                     };
//                     let pushNotification = true;
//                     let device_token = guest.device_token;
//                     await sendNotification(notifiObj, pushNotification, device_token, template.title)

//                 }
//             }
//             return res.send(formatter.formatResponse({}, 1, message.message_sent, true));
//         }

//     } catch (error) {
//         return res.send(formatter.formatResponse({}, 0, error.message, false));
//     }
// };

settingController.sendTemplateMessage = async (req, res) => {
    const { user_ids, template_id } = req.body;
    try {
        if (user_ids) {
            if (!user_ids || !Array.isArray(user_ids) || user_ids.length === 0) {
                return res.send(formatter.formatResponse({}, 0, 'Invalid user_ids', false));
            }

            if (!template_id || !mongoose.Types.ObjectId.isValid(template_id)) {
                return res.send(formatter.formatResponse({}, 0, 'Invalid template_id', false));
            }

            const [members, template] = await Promise.all([
                UserMaster.find({ _id: { $in: user_ids.map(id => mongoose.Types.ObjectId(id)) } }),
                TemplateMaster.findOne({ _id: template_id, type: 'Custom' })
            ]);

            if (!template) {
                return res.send(formatter.formatResponse({}, 0, 'Template not found', false));
            }

            if (!members || members.length === 0) {
                return res.send(formatter.formatResponse({}, 0, 'No matching users found', false));
            }

            const notiObj = [];
            const tokenArr = [];

            for (const guest of members) {
                if (guest?.is_general_alert) {
                    notiObj.push({
                        receiver_id: guest._id,
                        msg: template.description,
                        event_id: template._id,   //set template _id
                        title: template.title,
                        notiType: 'Custom Template',
                    });
                    tokenArr.push(guest.device_token);
                }
            }

            await NotificationMaster.insertMany(notiObj);

            await sendFirebaseNotificationToMultiple(tokenArr, 'La Dolce Vita Entertainment', template.title)
            return res.send(formatter.formatResponse({}, 1, message.message_sent, true));
        }

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};


module.exports = settingController;