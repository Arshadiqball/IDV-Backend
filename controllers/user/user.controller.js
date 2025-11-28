const userController = {};
const config = require('../../config/common.config');
const jwt = require('jsonwebtoken');
const sendMail = require("../../utils/sendMail");
const { contactUsMail, registerMail, forgotPasswordMail } = require("../../utils/ContentProvider");
const OTPMaster = require('../../models/OTPMaster');
const fs = require('fs');
const moment = require('moment');
const path = require('path');
const publicPath = basedir + "/public/";
const { ObjectId } = require('mongodb')
const ResponseFormatter = require('../../utils/response-formatter');
const commonConfig = require("../../config/common.config");
const formatter = new ResponseFormatter();

const UserMaster = require("../../models/UserMaster");
const VenueImageMaster = require('../../models/VenueImageMaster');
const ProfileScoreMaster = require('../../models/ProfileScoreMaster');
const AppleUserMaster = require('../../models/AppleUserMaster');
const { deleteMemberFunction } = require('../admin/member.controller');
const HistoryMaster = require('../../models/HistoryMaster');
const GuestMaster = require('../../models/GuestMaster');
// const sendSMS = require('../utils/sendSMS');

userController.getUserDetail = async (user_id) => {
    let checkUser = await UserMaster.findOne({ _id: user_id, deleted_at: null }).exec();
    return checkUser;
}

userController.isRegister = async (req, res) => {
    const { device_token, device_type, email, name, user_type, is_social_type, is_google, google_id, is_apple, apple_id } = req.body;
    try {

        if (is_apple == 0 && is_google == 0 && email == "") {
            // let resObj = new Object();
            // resObj.message = "social_validation";
            // resObj.code = 0;
            // resObj.result = false;
            // deferred.reject(resObj);
            return res.send(formatter.formatResponse({}, 0, "social_validation", false));
        }
        let user_detail;
        if (email && email != '') {
            user_detail = await UserMaster.findOne({ email: email, deleted_at: null }).exec();
        }
        else {
            user_detail = await UserMaster.findOne({ deleted_at: null, $or: [{ apple_id: apple_id, google_id: google_id }] }).exec();
        }

        if (user_detail && user_detail.is_confirm == 0) {
            // let resObj = new Object();
            // resObj.message = "confirmation_email";
            // resObj.code = 2;
            // resObj.result = false;
            // deferred.reject(resObj);
            return res.send(formatter.formatResponse({}, 2, "confirmation_email", false));
        }
        else if (user_detail && user_detail.user_type != user_type) {
            let resMsg = config.messages["You_are_trying_to_login_as"] + user_type + config.messages["But_this_user_is_registered_as"] + user_detail.user_type;
            // let resObj = new Object();
            // resObj.data = {};
            // resObj.message = config.messages["You_are_trying_to_login_as"] + user_type + config.messages["But_this_user_is_registered_as"] + user_detail.user_type;
            // resObj.code = 4;
            // resObj.is_static_msg = true;
            // resObj.result = false;
            // deferred.resolve(resObj);
            return res.send(formatter.formatResponse({}, 5, resMsg, false));
        }
        else if (user_detail && user_detail.user_type == user_type && user_detail.is_admin_approved != 'approved') {
            let resMsg = config.messages["not_approved_by_admin"];
            // let resObj = new Object();
            // resObj.data = {};
            // resObj.message = config.messages["not_approved_by_admin"];
            // resObj.code = 4;
            // resObj.is_static_msg = true;
            // resObj.result = false;
            // deferred.resolve(resObj);
            return res.send(formatter.formatResponse({}, 5, resMsg, false));
        }
        else if (user_detail && user_detail.is_apple == 0 && user_detail.is_google == 0) {
            let resMsg = user_detail.email + '' + config.messages["is_normal_user"];
            // let resObj = new Object();
            // resObj.message = user_detail.email + '' + config.messages["is_normal_user"];
            // resObj.code = 5;
            // resObj.result = false;
            // deferred.reject(resObj);
            return res.send(formatter.formatResponse({}, 5, resMsg, false));
        }
        else if (user_detail && user_detail[is_social_type] == 0 && user_detail.is_google == 1) {
            let resMsg = user_detail.email + '' + config.messages["is_google_user"];
            // let resObj = new Object();
            // resObj.message = user_detail.email + '' + config.messages["is_google_user"];
            // resObj.code = 5;
            // resObj.result = false;
            // deferred.reject(resObj);
            return res.send(formatter.formatResponse({}, 5, resMsg, false));
        }
        else if (user_detail && user_detail[is_social_type] == 0 && user_detail.is_apple == 1) {
            let resMsg = user_detail.email + '' + config.messages["is_apple_user"];
            // let resObj = new Object();
            // resObj.message = user_detail.email + '' + config.messages["is_apple_user"];
            // resObj.code = 5;
            // resObj.result = false;
            // deferred.reject(resObj);
            return res.send(formatter.formatResponse({}, 5, resMsg, false));
        }
        else if (user_detail && (user_detail.is_apple == is_apple || user_detail.is_google == is_google)) {
            await UserMaster.findByIdAndUpdate({ _id: user_detail._id }, { device_token: device_token, device_type: device_type });
            // let token = jwt.sign({ user_id: user_detail._id }, config.jwt.secret, { expiresIn: config.jwt.token_expiry });
            let token = jwt.sign({ user_id: user_detail._id }, config.jwt_App.secret, { expiresIn: config.jwt_App.token_expiry });
            user_detail.token = token;

            let userImages = await VenueImageMaster.find({ user_id: user_detail._id });

            userImages = userImages.map(image => ({
                _id: image._id,
                image: global.APP_URL + '/public/profile/' + image.image
            }));

            user_detail._doc.userImages = userImages
            user_detail._doc._admin_id = config.admin_id
            // let resObj = new Object();
            // resObj.data = user_detail;
            // resObj.message = "login_success";
            // resObj.code = 1;
            // resObj.result = true;
            // deferred.resolve(resObj);
            return res.send(formatter.formatResponse(user_detail, 1, 'login_success', true));
        }
        else {
            if (is_apple == 1) {
                let appleData = await AppleUserMaster.findOne({ apple_id });
                // console.log('appleData', appleData);
                if (appleData == null) {
                    let newAppleUser = new AppleUserMaster();
                    newAppleUser.apple_id = apple_id;
                    newAppleUser.name = name;
                    newAppleUser.email = email;

                    newAppleUser.save(function (error, document) {
                        if (error) {
                            let errorKeys = Object.keys(error.errors);

                            errorKeys.forEach(key => {
                                deferred.reject(error.errors[key].properties.message);
                            });
                        }
                        if (document) {
                            // let resObj = new Object();
                            // resObj.data = appleData;
                            // resObj.message = "not_registered_user";
                            // resObj.code = 3;
                            // resObj.result = false;
                            // deferred.resolve(resObj);
                            return res.send(formatter.formatResponse(appleData, 3, 'not_registered_user', false));
                        }
                    });
                }
                else {
                    // let resObj = new Object();
                    // resObj.message = "not_registered_user";
                    // resObj.data = appleData;
                    // resObj.code = 3;
                    // resObj.result = false;
                    // deferred.resolve(resObj); 
                    return res.send(formatter.formatResponse(appleData, 3, 'not_registered_user', false));
                }

            }
            else {
                // deferred.reject("not_registered_user");
                return res.send(formatter.formatResponse({}, 3, 'not_registered_user', false));
            }
        }

    } catch (errorCode) {
        console.error("userController.isRegister- ", errorCode);
        // deferred.reject(errorCode);
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }

    return deferred.promise;
}

userController.refreshToken = async function (req, res) {
    let { user_id } = req.body;
    try {
        let checkUser = await userController.getUserDetail(user_id);
        if (checkUser == null) {
            return res.send(formatter.formatResponse({}, 0, config.messages["invalid_user_id"], false));
        }

        // let token = jwt.sign({ user_id: user_id }, config.jwt.secret, { expiresIn: config.jwt.token_expiry });
        let token = jwt.sign({ user_id: user_id }, config.jwt_App.secret, { expiresIn: config.jwt_App.token_expiry });
        return res.send(formatter.formatResponse({ token }, 1, "token_updated_success", true));
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false));
    }
}

// userController.sendOTP = async (req, res) => {
//     let { ccode, phone, email } = req.body;
//     try {
//         // let user = await UserMaster.findOne({ email })

//         let phoneExist = await UserMaster.findOne({ ccode, phone })

//         if (/*user && user.deleted_at != null ||*/ phoneExist && phoneExist.deleted_at != null) {
//             return res.send(formatter.formatResponse({}, 0, 'deleted_user', false))
//         }

//         if (/*user && user.freeze == true ||*/ phoneExist && phoneExist.freeze == true) {
//             return res.send(formatter.formatResponse({}, 0, 'freeze_user', false))
//         }

//         // if (user && user.deleted_at == null) {
//         //     return res.send(formatter.formatResponse({}, 0, 'already_register_email', false))
//         // }
//         if (phoneExist) {
//             return res.send(formatter.formatResponse({}, 0, 'already_register_phone', false))
//         }

//         let randomOTP = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000;

//         let phonecheck = await OTPMaster.findOne({ ccode, phone })

//         let d;
//         d = new Date();
//         d.setSeconds(d.getSeconds() + 300);   // 300 = 5 Minute

//         if (!phonecheck) {
//             await OTPMaster.create({
//                 ccode,
//                 phone,
//                 otp_code: randomOTP,
//                 expireAt: d
//             })
//         } else {

//             phonecheck.otp_code = randomOTP
//             phonecheck.expireAt = d
//             await phonecheck.save()
//         }

//         // sendSMS(`Your verification code for ${global.APP_NAME} is ${randomOTP}, Please enter this code to complete your registration. Do not share this code with anyone.`, `+${ccode}${phone}`)
//         return res.send(formatter.formatResponse({ randomOTP }, 1, "otp_send", true))
//     } catch (errorCode) {
//         return res.send(formatter.formatResponse({}, 0, errorCode, false))
//     }
// }
userController.sendOTP = async (req, res) => {
    let { email, username, ccode, phone, key, user_type } = req.body;
    try {
        let user = await UserMaster.findOne({ email: email.toLowerCase(), user_type })
        if (key == "" || key != "update") {
            if (user) {
                return res.send(formatter.formatResponse({}, 0, 'already_register_email', false))
            }
            let userPhone = await UserMaster.findOne({ ccode, phone, user_type })
            if (userPhone) {
                return res.send(formatter.formatResponse({}, 0, 'already_register_phone', false))
            }
        }

        let randomOTP = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000;

        let emailExist = await OTPMaster.findOne({ email: email.toLowerCase() });
        let d = new Date();
        d.setMinutes(d.getMinutes() + 10);
        if (!emailExist) {
            let otp = new OTPMaster({
                email: email.toLowerCase(),
                otp_code: randomOTP,
                expireAt: d
            })
            await otp.save()
        } else {

            emailExist.otp_code = randomOTP
            emailExist.expireAt = d
            await emailExist.save()
        }

        const mailContent = await registerMail(username, randomOTP)
        sendMail(email.toLowerCase(), "Registration OTP Mail", mailContent);
        return res.send(formatter.formatResponse({ randomOTP }, 1, "otp_send", true))
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userController.verifySignupOtp = async (req, res) => {
    let { email, otp } = req.body;
    try {
        let otpCheck = await OTPMaster.findOne({ email: email.toLowerCase() })
        if (!otpCheck) {
            return res.send(formatter.formatResponse({}, 0, 'expired_otp', false))
        }

        if (otpCheck.otp_code == otp) {
            await OTPMaster.deleteMany({ email: email.toLowerCase() })
            return res.send(formatter.formatResponse({}, 1, "otp_verified", true))
        } else {
            return res.send(formatter.formatResponse({}, 0, 'invalid_otp', false))
        }

    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userController.ageFinder = async (dob) => {
    const dobDate = new Date(dob);
    const today = new Date();

    let age = today.getFullYear() - dobDate.getFullYear();
    const monthDiff = today.getMonth() - dobDate.getMonth();
    const dayDiff = today.getDate() - dobDate.getDate();

    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
        age--;
    }

    return age;
}

userController.signup = async (req, res) => {
    let { is_social_type, is_google, google_id, is_apple, apple_id, user_type, user_name, last_name, company_name, email, country_code, ccode, phone, dob, country, occupation, main_occupation, is_instagram_access, event_open_for_Registration, auto_select_member, google_review_link, nationality, instagram_handler, followers, used_referral_code, number_of_venues, venue_location, lat, long, website, what_we_offer, description, password, device_type = "android", device_token } = req.body;
    try {
        if (user_type == "member") {
            let emailExist = await UserMaster.findOne({ email: email.toLowerCase(), user_type: "member" })

            if (emailExist && emailExist.email.toLowerCase() == email.toLowerCase() && emailExist.password == password) {
                if (emailExist.is_admin_approved == "need_changes") {
                    return res.send(formatter.formatResponse(emailExist, 7, 'not_approved_by_admin', false))
                } else if (emailExist.is_admin_approved == "decline") {
                    return res.send(formatter.formatResponse({}, 0, 'decline_by_admin', false))
                }
            }

            let phoneExist = await UserMaster.findOne({ ccode, phone, user_type: "member" })

            if (emailExist && emailExist.deleted_at != null || phoneExist && phoneExist.deleted_at != null) {
                if (emailExist.deleted_by == "admin") {
                    return res.send(formatter.formatResponse({}, 0, 'deleted_user_by_admin', false))
                } else {
                    if (emailExist.email == email && emailExist.password == password) {
                        return res.send(formatter.formatResponse({}, 8, 'deleted_user', false))
                    } else {
                        return res.send(formatter.formatResponse({}, 0, 'incorrect_password', false))
                    }
                }
            }
            if (emailExist && emailExist.freeze == true || phoneExist && phoneExist.freeze == true) {
                return res.send(formatter.formatResponse({}, 0, 'freeze_user', false))
            }

            if (emailExist) {
                return res.send(formatter.formatResponse({}, 0, "already_register_email", false))
            }
            if (phoneExist) {
                return res.send(formatter.formatResponse({}, 0, "already_register_phone", false))
            }
        } else {
            let emailExist = await UserMaster.findOne({ email: email.toLowerCase(), user_type: "venue" })

            if (emailExist && emailExist.email.toLowerCase() == email.toLowerCase() && emailExist.password == password) {
                if (emailExist.is_admin_approved == "need_changes") {
                    return res.send(formatter.formatResponse(emailExist, 7, 'not_approved_by_admin', false))
                } else if (emailExist.is_admin_approved == "decline") {
                    return res.send(formatter.formatResponse({}, 0, 'decline_by_admin', false))
                }
            }

            let phoneExist = await UserMaster.findOne({ ccode, phone, user_type: "venue" })

            if (emailExist && emailExist.deleted_at != null || phoneExist && phoneExist.deleted_at != null) {
                if (emailExist.deleted_by == "admin") {
                    return res.send(formatter.formatResponse({}, 0, 'deleted_user_by_admin', false))
                } else {
                    if (emailExist.email == email && emailExist.password == password) {
                        return res.send(formatter.formatResponse({}, 8, 'deleted_user', false))
                    } else {
                        return res.send(formatter.formatResponse({}, 0, 'incorrect_password', false))
                    }
                }
            }
            if (emailExist && emailExist.freeze == true || phoneExist && phoneExist.freeze == true) {
                return res.send(formatter.formatResponse({}, 0, 'freeze_user', false))
            }

            if (emailExist) {
                return res.send(formatter.formatResponse({}, 0, "already_register_email", false))
            }
            if (phoneExist) {
                return res.send(formatter.formatResponse({}, 0, "already_register_phone", false))
            }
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
        let saveData;
        if (user_type == "member") {
            let randomString = makeid(10)

            if (used_referral_code && used_referral_code != "") {
                let findReferralCode = await UserMaster.findOne({ referral_code: used_referral_code });
                if (!findReferralCode) {
                    return res.send(formatter.formatResponse({}, 0, 'invalid_referral_code', false))
                }
            }

            let age;
            if (dob) {
                age = await userController.ageFinder(dob)
            }

            if (age <= 21) {
                return res.send(formatter.formatResponse({}, 0, 'under_age', false))
            }

            saveData = await UserMaster.create({
                profile: profileImage,
                user_name,
                last_name,
                email: email.toLowerCase(),
                country_code,
                ccode,
                phone,
                dob: moment(dob).format('YYYY-MM-DD'),
                country: country.toLowerCase(),
                nationality,
                instagram_handler,
                followers,
                referral_code: randomString,
                used_referral_code,
                password,
                occupation,
                main_occupation,
                user_type: "member",
                device_type,
                device_token,
                is_social_type,
                is_google,
                google_id,
                is_apple,
                apple_id,
                is_consider_new: false,
            })

            let totalFollower;
            if (followers < 1000) { totalFollower = 1; }
            else if (followers < 5000) { totalFollower = 2 }
            else if (followers < 10000) { totalFollower = 3 }
            else if (followers < 25000) { totalFollower = 4 }
            else if (followers < 50000) { totalFollower = 5 }
            else if (followers < 100000) { totalFollower = 6 }
            else if (followers < 250000) { totalFollower = 7 }
            else if (followers < 500000) { totalFollower = 8 }
            else if (followers < 999999) { totalFollower = 9 } else { totalFollower = 10 }

            await ProfileScoreMaster.create({
                user_id: saveData._id,
                appearance: { score: commonConfig.profileScore },
                followers: { score: totalFollower * 3 },
                engagement: { score: commonConfig.enagagement },
            });

        } else {
            saveData = await UserMaster.create({
                profile: profileImage,
                user_name,
                company_name,
                email: email.toLowerCase(),
                country_code,
                ccode,
                phone,
                number_of_venues,
                venue_location,
                location: {
                    type: "Point",
                    coordinates: [long, lat],
                },
                country: country.toLowerCase(),
                website,
                instagram_handler,
                what_we_offer,
                description,
                password,
                user_type: "venue",
                event_open_for_Registration,
                auto_select_member,
                is_instagram_access,
                google_review_link,
                device_type,
                device_token,
                is_social_type,
                is_google,
                google_id,
                is_apple,
                apple_id,
            })
        }

        // let token = jwt.sign({ user_id: saveData._id }, config.jwt.secret, { expiresIn: config.jwt.token_expiry });
        let token = jwt.sign({ user_id: saveData._id }, config.jwt_App.secret, { expiresIn: config.jwt_App.token_expiry });
        saveData.token = token
        saveData._doc._admin_id = config.admin_id

        let userImages;
        if (user_type == "venue") {
            for (let url of venueImages) {
                await VenueImageMaster.create({ user_id: saveData._id, image: url });
            }

            userImages = await VenueImageMaster.aggregate([
                {
                    $match: { user_id: saveData._id }
                },
                {
                    $project: {
                        image: {
                            $concat: [global.APP_URL, '/public/profile/', '$image']
                        }
                    }
                }
            ]);
            saveData._doc.userImages = userImages
        } else {
            saveData._doc.userImages = []
        }

        return res.send(formatter.formatResponse(saveData, 1, "register_complete", true))
    } catch (errorCode) {
        if (req.files && req.files.length > 0) {
            for (let i of req.files) {
                const filePath = path.join(__dirname, '../public/profile/', i.filename);
                fs.unlink(filePath, (err) => {
                    if (err) {
                        console.error('Error while deleting file:', err);
                    }
                });
            }
        }
        return res.send(formatter.formatResponse({}, 0, errorCode.message || errorCode, false))
    }
}

// userController.updateUserDetails = async (req, res) => {
//     let { email, user_type, user_name, last_name, dob, country, occupation, main_occupation, is_instagram_access, nationality, instagram_handler, followers, company_name, number_of_venues, venue_location, lat = 0, long = 0, website, what_we_offer, description, password, event_open_for_Registration, auto_select_member, google_review_link } = req.body;

//     try {
//         let userData = await UserMaster.findOne({ email: email.toLowerCase(), user_type });

//         if (!userData) {
//             return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
//         }
//         if (userData.freeze) {
//             return res.send(formatter.formatResponse({}, 0, 'freeze_user', false));
//         }

//         let profileImage = userData.profile;
//         if (req.file) {
//             profileImage = req.file.filename
//         }


//         let update;
//         if (user_type === "member") {
//             let age;
//             if (dob) {
//                 age = await userController.ageFinder(dob)
//             }

//             if (age <= 21) {
//                 return res.send(formatter.formatResponse({}, 0, 'under_age', false))
//             }

//             update = await UserMaster.findOneAndUpdate(
//                 { _id: userData._id, user_type: "member" },
//                 {
//                     profile: profileImage || userData.profile,
//                     user_name,
//                     last_name,
//                     dob: moment(dob).format('YYYY-MM-DD'),
//                     country: country.toLowerCase(),
//                     nationality,
//                     instagram_handler,
//                     followers,
//                     occupation,
//                     main_occupation,
//                     is_admin_approved: "pending",
//                     reject_reason: null
//                 },
//                 { new: true }
//             );

//             if (followers) {
//                 let totalFollower;
//                 if (followers < 1000) { totalFollower = 1; }
//                 else if (followers < 5000) { totalFollower = 2; }
//                 else if (followers < 10000) { totalFollower = 3; }
//                 else if (followers < 25000) { totalFollower = 4; }
//                 else if (followers < 50000) { totalFollower = 5; }
//                 else if (followers < 100000) { totalFollower = 6; }
//                 else if (followers < 250000) { totalFollower = 7; }
//                 else if (followers < 500000) { totalFollower = 8; }
//                 else if (followers < 999999) { totalFollower = 9; }
//                 else { totalFollower = 10 }

//                 await ProfileScoreMaster.findOneAndUpdate({ user_id: userData._id }, { 'followers.score': totalFollower * 3 }, { new: true })

//             }
//         } else {


//             if (what_we_offer && what_we_offer.length > 0) {
//                 await UserMaster.findOneAndUpdate({ _id: userData._id, deleted_at: null, freeze: false }, { what_we_offer: [] }, { new: true });
//             }

//             update = await UserMaster.findOneAndUpdate(
//                 { _id: userData._id, user_type: "venue", deleted_at: null, freeze: false },
//                 {
//                     profile: profileImage || userData.profile,
//                     user_name,
//                     company_name,
//                     number_of_venues,
//                     venue_location,
//                     location: {
//                         type: "Point",
//                         coordinates: [long, lat]
//                     },
//                     country: country.toLowerCase(),
//                     website,
//                     instagram_handler,
//                     what_we_offer,
//                     description,
//                     password,
//                     is_instagram_access,
//                     event_open_for_Registration,
//                     auto_select_member,
//                     google_review_link,
//                     is_admin_approved: "pending",
//                     reject_reason: null
//                 },
//                 { new: true }
//             );
//         }


//         return res.send(formatter.formatResponse(update, 1, "profile_update", true));

//     } catch (error) {
//         return res.send(formatter.formatResponse({}, 0, error.message, false));
//     }
// }

userController.updateUserDetails = async (req, res) => {
    let { otp, deleted_images, user_id, email, ccode, phone, user_type, user_name, last_name, dob, country, occupation, main_occupation, is_instagram_access, nationality, instagram_handler, followers, company_name, number_of_venues, venue_location, lat = 0, long = 0, website, what_we_offer, description, password, event_open_for_Registration, auto_select_member, google_review_link } = req.body;

    try {
        let userData = await UserMaster.findOne({ _id: user_id, user_type });

        if (!userData) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
        }
        if (userData.freeze) {
            return res.send(formatter.formatResponse({}, 0, 'freeze_user', false));
        }

        if (email.toLowerCase() != userData.email || (ccode != userData.ccode && phone != userData.phone)) {
            let checkOTP = await OTPMaster.findOne({ email: email });
            if (!checkOTP) {
                return res.send(formatter.formatResponse({}, 0, 'expired_otp', false));
            }
            if (checkOTP.otp_code != otp) {
                return res.send(formatter.formatResponse({}, 0, 'invalid_otp', false));
            }
        }

        let checkEmail = await UserMaster.findOne({ email: email });
        if (checkEmail) {
            if (checkEmail._id != user_id) {
                return res.send(formatter.formatResponse({}, 0, 'already_register_email', false));
            }
        }
        let checkPhone = await UserMaster.findOne({ ccode: ccode, phone: phone });
        if (checkPhone) {
            if (checkPhone._id != user_id) {
                return res.send(formatter.formatResponse({}, 0, 'already_register_phone', false));
            }
        }

        let profileImage;
        let venueImages = [];
        if (req.files && req.files.length > 0) {
            req.files.forEach(element => {
                if (element.fieldname === "profile") {
                    profileImage = element.filename;
                } else if (element.fieldname === "images") {
                    venueImages.push(element.filename);
                }
            });
        }

        if (profileImage && userData.profile) {
            fs.unlink(path.join('public', 'profile', userData.profile), (err) => {
                if (err) console.error('Error while deleting file:', err);
            });
        }


        let update;
        if (user_type === "member") {
            let age;
            if (dob) {
                age = await userController.ageFinder(dob)
            }

            if (age <= 21) {
                return res.send(formatter.formatResponse({}, 0, 'under_age', false))
            }

            update = await UserMaster.findOneAndUpdate(
                { _id: userData._id, user_type: "member" },
                {
                    profile: profileImage || userData.profile,
                    user_name,
                    last_name,
                    email: email.toLowerCase(),
                    ccode,
                    phone,
                    dob: moment(dob).format('YYYY-MM-DD'),
                    country: country.toLowerCase(),
                    nationality,
                    instagram_handler,
                    followers,
                    occupation,
                    main_occupation,
                    is_admin_approved: "pending",
                    reject_reason: null
                },
                { new: true }
            );

            if (followers) {
                let totalFollower;
                if (followers < 1000) { totalFollower = 1; }
                else if (followers < 5000) { totalFollower = 2; }
                else if (followers < 10000) { totalFollower = 3; }
                else if (followers < 25000) { totalFollower = 4; }
                else if (followers < 50000) { totalFollower = 5; }
                else if (followers < 100000) { totalFollower = 6; }
                else if (followers < 250000) { totalFollower = 7; }
                else if (followers < 500000) { totalFollower = 8; }
                else if (followers < 999999) { totalFollower = 9; }
                else { totalFollower = 10 }

                await ProfileScoreMaster.findOneAndUpdate({ user_id: userData._id }, { 'followers.score': totalFollower * 3 }, { new: true })

            }
        } else {

            if (deleted_images && deleted_images.length > 0) {
                let images = await VenueImageMaster.find({ _id: { $in: deleted_images } });
                for (let image of images) {
                    await VenueImageMaster.deleteOne({ _id: image._id });

                    let filePath = path.join('public', 'profile', image.image);
                    fs.unlink(filePath, (err) => {
                        if (err) console.error(`Error deleting file ${filePath}:`, err.message);
                    });
                }
            }

            for (let url of venueImages) {
                await VenueImageMaster.create({ user_id: userData._id, image: url });
            }

            if (what_we_offer && what_we_offer.length > 0) {
                await UserMaster.findOneAndUpdate({ _id: userData._id, deleted_at: null, freeze: false }, { what_we_offer: [] }, { new: true });
            }

            update = await UserMaster.findOneAndUpdate(
                { _id: userData._id, user_type: "venue", deleted_at: null, freeze: false },
                {
                    profile: profileImage || userData.profile,
                    user_name,
                    company_name,
                    number_of_venues,
                    venue_location,
                    location: {
                        type: "Point",
                        coordinates: [long, lat]
                    },
                    country: country.toLowerCase(),
                    website,
                    instagram_handler,
                    what_we_offer,
                    description,
                    password,
                    is_instagram_access,
                    event_open_for_Registration,
                    auto_select_member,
                    google_review_link,
                    is_admin_approved: "pending",
                    reject_reason: null
                },
                { new: true }
            );
        }


        return res.send(formatter.formatResponse(update, 1, "profile_update", true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}

userController.forgotPassword = async (req, res) => {
    const { email, user_type } = req.body;
    try {
        const randomOTP = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
        const findUser = await UserMaster.findOne({ email: email.toLowerCase(), deleted_at: null, user_type })
        if (!findUser) {
            return res.send(formatter.formatResponse({}, 0, 'incorrect_email', false))
        } else {
            const updateOTP = await UserMaster.findOneAndUpdate({ email: email.toLowerCase(), deleted_at: null, user_type }, { ucode: randomOTP }, { new: true })
            if (updateOTP) {
                let mailContent = await forgotPasswordMail(findUser.user_name, randomOTP);
                sendMail(email.toLowerCase(), "Forgot Password Mail", mailContent);
                return res.send(formatter.formatResponse({ randomOTP }, 1, "otp_send", true))
            }
        }
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userController.verifyOTP = async (req, res) => {
    const { otp, email, user_type } = req.body
    try {
        let findUser = await UserMaster.findOne({ email: email.toLowerCase(), deleted_at: null, user_type })
        if (!findUser) {
            return res.send(formatter.formatResponse({}, 0, 'incorrect_email', false))
        }
        if (otp == findUser.ucode) {
            if (findUser.ucode != null) {
                findUser.ucode = null
                await findUser.save()
                return res.send(formatter.formatResponse({}, 1, "otp_verified", true))
            }
        } else {
            return res.send(formatter.formatResponse({}, 0, 'invalid_otp', false))
        }
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userController.resetPassword = async (req, res) => {
    const { email, new_password, user_type } = req.body;
    try {
        let getUser = await UserMaster.findOne({ email: email.toLowerCase(), deleted_at: null, user_type });

        if (getUser != null) {
            if (new_password == getUser.password) {
                return res.send(formatter.formatResponse({}, 0, 'check_password', false))
            }
            await UserMaster.findOneAndUpdate({ email: email.toLowerCase(), deleted_at: null, user_type }, { password: new_password }, { new: true });
            return res.send(formatter.formatResponse({}, 1, "password_change_success", true))
        }
        else {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false))
        }
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userController.login = async (req, res) => {
    let { email, password, user_type, device_token = "", device_type = "android", is_dashboard_login = false } = req.body;
    try {
        let user;

        user = await UserMaster.findOne({ email: email.toLowerCase(), user_type });

        if (!user) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false))
        }

        if (user && user.deleted_at != null) {
            if (user.deleted_by == "admin") {
                return res.send(formatter.formatResponse({}, 0, 'deleted_user_by_admin', false))
            } else {
                if (user.email.toLowerCase() == email.toLowerCase() && user.password == password) {
                    return res.send(formatter.formatResponse({}, 8, 'deleted_user', false))
                } else {
                    return res.send(formatter.formatResponse({}, 0, 'incorrect_password', false))
                }
            }
        }
        if (user && user.freeze == true) {
            return res.send(formatter.formatResponse({}, 0, 'freeze_user', false))
        }
        if (!user) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false))
        }

        if (user_type == "venue") {
            user = await UserMaster.findOne({
                email: email.toLowerCase(),
                deleted_at: null,
                $or: [
                    { user_type: 'venue' },
                    { user_type: 'subVenue' }
                ]
            });

            if (is_dashboard_login && !user?.is_dashboard_access) {
                return res.send(formatter.formatResponse({}, 0, 'dont_have_dashboard_permission', false))
            }
        }

        // if (user && user.device_token != "" || user.device_token != null) {
        //     return res.send(formatter.formatResponse({}, 0, 'you_are_already_login', false))
        // }

        if (user.is_admin_approved == "approved") {
            if (user.password == password) {
                await UserMaster.findOneAndUpdate({ email: email.toLowerCase(), user_type, deleted_at: null, freeze: false }, { device_type: device_type, device_token: device_token, updated_at: Date.now() }, { new: true })
                let findVenue = await UserMaster.findOne({ email: email.toLowerCase(), password })
                if (findVenue.user_type == "subVenue") {
                    // user._doc.token = jwt.sign({ user_id: user.super_venue_id }, config.jwt.secret, { expiresIn: config.jwt.token_expiry });
                    user._doc.token = jwt.sign({ user_id: user.super_venue_id }, config.jwt_App.secret, { expiresIn: config.jwt_App.token_expiry });
                } else {
                    // user._doc.token = jwt.sign({ user_id: user._id }, config.jwt.secret, { expiresIn: config.jwt.token_expiry });
                    user._doc.token = jwt.sign({ user_id: user._id }, config.jwt_App.secret, { expiresIn: config.jwt_App.token_expiry });
                }
                let userImages = await VenueImageMaster.find({ user_id: user._id });

                userImages = userImages.map(image => ({
                    _id: image._id,
                    image: global.APP_URL + '/public/profile/' + image.image
                }));

                user._doc.userImages = userImages
                user._doc._admin_id = config.admin_id

                return res.send(formatter.formatResponse(user, 1, "login_success", true))
            } else {
                return res.send(formatter.formatResponse({}, 0, 'incorrect_password', false))
            }
        } else if (user.is_admin_approved == "decline") {
            return res.send(formatter.formatResponse({}, 0, 'decline_by_admin', false))
        } else if (user.is_admin_approved == "need_changes") {
            let userImages = await VenueImageMaster.find({ user_id: user._id });

            userImages = userImages.map(image => ({
                _id: image._id,
                image: global.APP_URL + '/public/profile/' + image.image
            }));

            user._doc.userImages = userImages

            return res.send(formatter.formatResponse(user, 7, 'not_approved_by_admin', false))
        } else {
            return res.send(formatter.formatResponse(user, 0, 'account_still_review_by_admin', false))
        }

    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 1, errorCode, false))
    }
}

userController.logOut = async (req, res) => {
    let { user_id } = req.body;
    try {
        let userResponseObj = await UserMaster.findOneAndUpdate({ _id: user_id, deleted_at: null, freeze: false }, { device_token: "" }, { new: true });
        if (userResponseObj) {
            return res.send(formatter.formatResponse({}, 1, "logout_success", true))
        }
        else {
            return res.send(formatter.formatResponse({}, 0, "invalid_user_id", false))
        }

    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userController.getDropdownData = async (req, res) => {
    try {
        let res_data;
        const { data = 'country' } = req.body;
        if (data === 'country') {

            const countriesPath = path.join(__dirname, '../../data/country.json');
            res_data = JSON.parse(fs.readFileSync(countriesPath, 'utf-8'));

        } else if (data === 'nationality') {

            const nationalitiesPath = path.join(__dirname, '../../data/nationality.json');
            res_data = JSON.parse(fs.readFileSync(nationalitiesPath, 'utf-8'));
        }



        return res.send(formatter.formatResponse(res_data, 1, "data_list_fetched", true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, "failed_to_load_data", false, error));
    }
};

userController.deleteAccount = async (req, res) => {
    let { user_id, reason } = req.body;
    try {

        return await deleteMemberFunction(res, ObjectId(user_id), reason, 'user');
        // let userResponseObj = await UserMaster.findOneAndUpdate({ _id: user_id, deleted_at: null, freeze: false }, { deleted_at: new Date(), reason: reason }, { new: true });
        // if (userResponseObj) {
        //     if (userResponseObj.profile && userResponseObj.profile != "") {
        //         fs.unlink(publicPath + "profile/" + userResponseObj.profile, (err) => {
        //             if (err) {
        //                 console.error(err);
        //             }
        //             console.log('file removed');
        //         })
        //     }
        //     return res.send(formatter.formatResponse({}, 1, "delete_success", true))
        // }
        // else {
        //     return res.send(formatter.formatResponse({}, 0, "invalid_user_id", false))
        // }

    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userController.changePassword = async (req, res) => {
    let { user_id, new_password, old_password } = req.body;
    try {

        let user = await userController.getUserDetail(user_id)
        if (!user) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false))
        }
        if (user.password == old_password) {
            if (user.password != new_password) {
                await UserMaster.findOneAndUpdate({ _id: user_id, deleted_at: null, freeze: false }, { password: new_password }, { new: true })
                return res.send(formatter.formatResponse({}, 1, "password_change_success", true))
            } else {
                return res.send(formatter.formatResponse({}, 0, 'check_password', false))
            }
        } else {
            return res.send(formatter.formatResponse({}, 0, 'check_old_password', false))
        }
    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

userController.contactUs = async (req, res) => {
    let { email, name, subject, message } = req.body;
    try {
        // let clientEmail = process.env.CLIENT_EMAIL || "kenil.kmphitech@gmail.com";
        let clientEmail = 'help@ladolcevitaentertainment.com';
        let mailContent = await contactUsMail(name, email, subject, message);
        sendMail(clientEmail, "Contact Us email from " + APP_NAME, mailContent);
        return res.send(formatter.formatResponse({}, 1, "contact_us_msg", true))

    } catch (errorCode) {
        return res.send(formatter.formatResponse({}, 0, errorCode, false))
    }
}

// userController.updateProfile = async (req, res) => {
//     let { user_id, user_type, user_name, dob, country, nationality, instagram_handler, followers, company_name, number_of_venues, venue_location, lat, long, website, what_we_offer, description, password } = req.body;

//     try {
//         let userData = await UserMaster.findOne({ _id: user_id, user_type: user_type });
//         if (userData && userData.deleted_at != null) {
//             return res.send(formatter.formatResponse({}, 0, 'deleted_user', false))
//         }

//         if (userData && userData.freeze == true) {
//             return res.send(formatter.formatResponse({}, 0, 'freeze_user', false))
//         }

//         if (!userData) {
//             return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false))
//         }

//         let profileImage;
//         let venueImages = [];

//         if (req.files && req.files.length > 0) {
//             req.files.forEach(element => {
//                 if (element.fieldname == "profile") {
//                     profileImage = element.filename;
//                 } else if (element.fieldname === "images") {
//                     venueImages.push(element.filename);
//                 }
//             });
//         }

//         if (profileImage && profileImage !== "") {
//             if (userData && userData.profile) {
//                 fs.unlink(path.join('public', 'profile', userData.profile), (err) => {
//                     if (err) {
//                         console.error('Error while deleting file:', err);
//                     }
//                 });
//             }
//         }

//         let update;
//         if (user_type == "member") {
//             update = await UserMaster.findOneAndUpdate(
//                 { _id: user_id, user_type: "member" },
//                 {
//                     profile: profileImage ? profileImage : userData.profile,
//                     user_name,
//                     dob: moment(dob).format('YYYY-MM-DD'),
//                     country,
//                     nationality,
//                     instagram_handler,
//                     followers
//                 },
//                 { new: true }
//             );
//         } else {
//             // Venue update


//             if (venueImages && venueImages.length > 0) {
//                 let images = await VenueImageMaster.find({ user_id: user_id });

//                 if (images && images.length > 0) {
//                     for (let dltImg of images) {
//                         fs.unlink(publicPath + 'profile/' + dltImg.image, (err) => {
//                             if (err) {
//                                 console.error('Error while deleting file:', err);
//                             }
//                         });
//                     }

//                     await VenueImageMaster.deleteMany({ user_id: user_id });
//                 }

//                 for (let url of venueImages) {
//                     await VenueImageMaster.create({ user_id: user_id, image: url });
//                 }
//             }

//             if (what_we_offer && what_we_offer.length > 0) {
//                 await UserMaster.findOneAndUpdate({ _id: user_id, deleted_at: null, freeze: false }, { what_we_offer: [] }, { new: true });
//             }

//             update = await UserMaster.findOneAndUpdate(
//                 { _id: user_id, user_type: "venue", deleted_at: null, freeze: false },
//                 {
//                     profile: profileImage ? profileImage : userData.profile,
//                     user_name,
//                     company_name,
//                     number_of_venues,
//                     venue_location,
//                     location: {
//                         type: "Point",
//                         coordinates: [long, lat]
//                     },
//                     country,
//                     website,
//                     instagram_handler,
//                     what_we_offer,
//                     description,
//                     password
//                 },
//                 { new: true }
//             );
//         }

//         let token = jwt.sign({ user_id: update._id }, config.jwt.secret, { expiresIn: config.jwt.token_expiry });
//         update.token = token
//         update._doc._admin_id = config.admin_id

//         let userImages;
//         if (user_type == "member") {
//             update._doc.userImages = []
//         } else {
//             userImages = await VenueImageMaster.aggregate([
//                 {
//                     $match: { user_id: update._id }
//                 },
//                 {
//                     $project: {
//                         image: {
//                             $concat: [global.APP_URL, '/public/profile/', '$image']
//                         }
//                     }
//                 }
//             ]);
//             update._doc.userImages = userImages
//         }

//         return res.send(formatter.formatResponse(update, 1, "profile_update", true));

//     } catch (errorCode) {

//         if (req.files && req.files.length > 0) {
//             for (let file of req.files) {
//                 const filePath = path.join(__dirname, '../public/profile/', file.filename);
//                 fs.unlink(filePath, (err) => {
//                     if (err) {
//                         console.error('Error while deleting file:', err);
//                     }
//                 });
//             }
//         }
//         return res.send(formatter.formatResponse({}, 0, errorCode, false));
//     }
// };


userController.updateProfile = async (req, res) => {
    let { otp, user_id, deleted_images, user_type, user_name, email, ccode, phone, last_name, dob, country, occupation, main_occupation, is_instagram_access, nationality, instagram_handler, followers, company_name, number_of_venues, venue_location, lat, long, website, what_we_offer, description, password, event_open_for_Registration, auto_select_member, google_review_link } = req.body;

    try {
        let userData = await UserMaster.findOne({ _id: user_id, user_type });

        if (!userData) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
        }
        if (userData.deleted_at != null) {
            return res.send(formatter.formatResponse({}, 0, 'deleted_user', false));
        }
        if (userData.freeze) {
            return res.send(formatter.formatResponse({}, 0, 'freeze_user', false));
        }

        if (email != userData.email || (ccode != userData.ccode && phone != userData.phone)) {
            let checkOTP = await OTPMaster.findOne({ email: email });
            if (!checkOTP) {
                return res.send(formatter.formatResponse({}, 0, 'expired_otp', false));
            }
            if (checkOTP.otp_code != otp) {
                return res.send(formatter.formatResponse({}, 0, 'invalid_otp', false));
            }
        }

        let checkEmail = await UserMaster.findOne({ email: email });
        if (checkEmail) {
            if (checkEmail._id != user_id) {
                return res.send(formatter.formatResponse({}, 0, 'already_register_email', false));
            }
        }
        let checkPhone = await UserMaster.findOne({ ccode: ccode, phone: phone });
        if (checkPhone) {
            if (checkPhone._id != user_id) {
                return res.send(formatter.formatResponse({}, 0, 'already_register_phone', false));
            }
        }

        let profileImage;
        let venueImages = [];

        if (req.files && req.files.length > 0) {
            req.files.forEach(element => {
                if (element.fieldname === "profile") {
                    profileImage = element.filename;
                } else if (element.fieldname === "images") {
                    venueImages.push(element.filename);
                }
            });
        }

        if (profileImage && userData.profile) {
            fs.unlink(path.join('public', 'profile', userData.profile), (err) => {
                if (err) console.error('Error while deleting file:', err);
            });
        }

        let update;
        if (user_type === "member") {
            let age;
            if (dob) {
                age = await userController.ageFinder(dob)
            }

            if (age <= 21) {
                return res.send(formatter.formatResponse({}, 0, 'under_age', false))
            }
            update = await UserMaster.findOneAndUpdate(
                { _id: user_id, user_type: "member" },
                {
                    profile: profileImage || userData.profile,
                    user_name,
                    last_name,
                    email: email.toLowerCase(),
                    ccode,
                    phone,
                    dob: moment(dob).format('YYYY-MM-DD'),
                    country: country.toLowerCase(),
                    nationality,
                    instagram_handler,
                    followers,
                    occupation,
                    main_occupation,
                },
                { new: true }
            );

            if (followers) {
                let totalFollower;
                if (followers < 1000) { totalFollower = 1; }
                else if (followers < 5000) { totalFollower = 2; }
                else if (followers < 10000) { totalFollower = 3; }
                else if (followers < 25000) { totalFollower = 4; }
                else if (followers < 50000) { totalFollower = 5; }
                else if (followers < 100000) { totalFollower = 6; }
                else if (followers < 250000) { totalFollower = 7; }
                else if (followers < 500000) { totalFollower = 8; }
                else if (followers < 999999) { totalFollower = 9; }
                else { totalFollower = 10 }

                await ProfileScoreMaster.findOneAndUpdate({ user_id: user_id }, { 'followers.score': totalFollower * 3 }, { new: true })

            }
        } else {
            if (deleted_images && deleted_images.length > 0) {
                let images = await VenueImageMaster.find({ _id: { $in: deleted_images } });
                for (let image of images) {
                    await VenueImageMaster.deleteOne({ _id: image._id });

                    let filePath = path.join('public', 'profile', image.image);
                    fs.unlink(filePath, (err) => {
                        if (err) console.error(`Error deleting file ${filePath}:`, err.message);
                    });
                }
            }

            for (let url of venueImages) {
                await VenueImageMaster.create({ user_id, image: url });
            }

            if (what_we_offer && what_we_offer.length > 0) {
                await UserMaster.findOneAndUpdate({ _id: user_id, deleted_at: null, freeze: false }, { what_we_offer: [] }, { new: true });
            }

            update = await UserMaster.findOneAndUpdate(
                { _id: user_id, user_type: "venue", deleted_at: null, freeze: false },
                {
                    profile: profileImage || userData.profile,
                    user_name,
                    company_name,
                    number_of_venues,
                    venue_location,
                    email: email.toLowerCase(),
                    ccode,
                    phone,
                    location: {
                        type: "Point",
                        coordinates: [long, lat]
                    },
                    country: country.toLowerCase(),
                    website,
                    instagram_handler,
                    what_we_offer,
                    description,
                    password,
                    is_instagram_access,
                    event_open_for_Registration,
                    auto_select_member,
                    google_review_link,
                },
                { new: true }
            );
        }

        // let token = jwt.sign({ user_id: update._id }, config.jwt.secret, { expiresIn: config.jwt.token_expiry });
        let token = jwt.sign({ user_id: update._id }, config.jwt_App.secret, { expiresIn: config.jwt_App.token_expiry });
        update.token = token;
        update._doc._admin_id = config.admin_id;

        let userImages = [];
        if (user_type === "venue") {
            userImages = await VenueImageMaster.aggregate([
                { $match: { user_id: update._id } },
                { $project: { image: { $concat: [global.APP_URL, '/public/profile/', '$image'] } } }
            ]);
        }
        update._doc.userImages = userImages;

        return res.send(formatter.formatResponse(update, 1, "profile_update", true));

    } catch (error) {
        console.error("Error in updateProfile:", error);

        if (req.files && req.files.length > 0) {
            for (let file of req.files) {
                const filePath = path.join('public', 'profile', file.filename);
                fs.unlink(filePath, (err) => {
                    if (err) console.error('Error while deleting file:', err);
                });
            }
        }

        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

userController.userDetails = async (req, res) => {
    let { user_id } = req.body;

    try {
        let userData = await UserMaster.findOne({ _id: user_id })

        if (!userData) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
        }
        if (userData.deleted_at != null) {
            return res.send(formatter.formatResponse({}, 0, 'deleted_user', false));
        }
        if (userData.freeze) {
            return res.send(formatter.formatResponse({}, 0, 'freeze_user', false));
        }

        // let token = jwt.sign({ user_id: userData._id }, config.jwt.secret, { expiresIn: config.jwt.token_expiry });
        let token = jwt.sign({ user_id: userData._id }, config.jwt_App.secret, { expiresIn: config.jwt_App.token_expiry });
        userData.token = token;

        let userImages
        if (userData.super_venue_id == null) {
            userImages = await VenueImageMaster.find({ user_id: userData._id });
        } else {
            userImages = await VenueImageMaster.find({ user_id: userData.super_venue_id });
            let superVenue = await UserMaster.findOne({ _id: userData.super_venue_id }, { google_review_link: 1 })
            userData.google_review_link = superVenue.google_review_link
        }

        userImages = userImages.map(image => ({
            _id: image._id,
            image: global.APP_URL + '/public/profile/' + image.image
        }));

        userData._doc.userImages = userImages
        userData._doc._admin_id = config.admin_id

        return res.send(formatter.formatResponse(userData, 1, "data_success", true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

userController.restoreUserAccount = async (req, res) => {
    const { email } = req.body;

    try {
        let user = await UserMaster.findOneAndUpdate({ email: email.toLowerCase() }, { deleted_at: null, reason: null }, { new: true });

        if (user) {
            await HistoryMaster.findOneAndDelete({ user_id: user?._id, status: "delete", deleted_by: "" })
            return res.send(formatter.formatResponse({}, 1, 'accountRestored', true));
        } else {
            return res.send(formatter.formatResponse({}, 0, 'invalidMemberId', false));
        }

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
};

userController.updateGeneralAlert = async (req, res) => {
    try {
        let { user_id } = req.body;

        let user = await UserMaster.findOne({ _id: user_id });
        if (!user) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
        }
        if (user.deleted_at != null) {
            return res.send(formatter.formatResponse({}, 0, 'deleted_user', false));
        }

        const update = await UserMaster.findOneAndUpdate({ _id: user_id }, { is_general_alert: !user?.is_general_alert }, { new: true });

        return res.send(formatter.formatResponse(update, 1, "general_alert_update", true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error.message, false));
    }
}
//for socket.io chat in add image
userController.setChatMedia = async (req, res) => {
    try {
        let result = `${global.APP_URL}/public/chat_img/${req.file.filename}`
        return res.send(formatter.formatResponse({ result }, 1, "data_success", true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error, false));
    }
}

function makeid(length) {
    let result = '';
    let characters = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let charactersLength = characters.length;
    for (let i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() *
            charactersLength));
    }
    return result;
}

// Update is_consider_new for members
userController.updateIsConsiderNew = async (req, res) => {
    try {
        const { user_id, is_consider_new } = req.body;

        const checkUser = await UserMaster.findOne({ _id: user_id });
        if (!checkUser) {
            return res.send(formatter.formatResponse({}, 0, 'invalid_user_id', false));
        }
        if (checkUser.deleted_at != null) {
            return res.send(formatter.formatResponse({}, 0, 'deleted_user', false));
        }
        if (checkUser.freeze) {
            return res.send(formatter.formatResponse({}, 0, 'freeze_user', false));
        }

        const updateUser = await UserMaster.findOneAndUpdate({ _id: user_id }, { is_consider_new: is_consider_new }, { new: true });

        return res.send(formatter.formatResponse(updateUser, 1, 'data_success', true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error, false));
    }
}

userController.addDummyGuest = async (req, res) => {
    try {
        const getMember = await UserMaster.find({ user_type: "member", deleted_at: null, freeze: false, is_admin_approved: "approved" }).limit(50);

        const guestMemberArr = [];
        for (const element of getMember) {
            guestMemberArr.push({
                user_id: element._id,
                VIP_guest_email: null,
                VIP_guest_name: null,
                event_id: "6826c30b8916a098f90eebff",
                venue_id: "68219c528c79117c448cf23f",
                qr_code: "Test guest",
                status: "pending",
                approved_by: "LDV",
                score_status: [],
                is_mark: false,
                is_last: "true",
                created_at: new Date(),
                updated_at: new Date(),
                deleted_at: null
            });
        }

        const guest = await GuestMaster.insertMany(guestMemberArr);
        return res.send(formatter.formatResponse(guest, 1, 'data_success', true));
    } catch (error) {
        return res.send(formatter.formatResponse({}, 0, error, false));
    }
}

module.exports = userController;