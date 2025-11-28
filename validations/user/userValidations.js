const Joi = require('joi');
const emailSchema = Joi.string();
const stringSchema = Joi.string();

Joi.objectId = require('joi-objectid')(Joi)

module.exports = {
    refreshTokenSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required()
        })
    },
    sendOTPSchema: {
        body: Joi.object().keys({
            email: emailSchema.required(),
            username: emailSchema.required(),
            ccode: stringSchema.optional(),
            phone: stringSchema.optional(),
            key: stringSchema.optional().allow(''),
            user_type: stringSchema.required()
        })
    },
    verifySignupOtpSchema: {
        body: Joi.object().keys({
            email: emailSchema.required(),
            otp: stringSchema.required(),
        })
    },
    isRegisterSchema: {
        body: Joi.object().keys({
            device_token: stringSchema.optional().allow(""),
            device_type: stringSchema.optional().allow(""),
            email: stringSchema.optional().allow(""),
            name: stringSchema.optional().allow(""),
            user_type: stringSchema.required().valid('member', 'venue'),
            is_social_type: stringSchema.required(),
            is_google: stringSchema.default(0),
            google_id: Joi.alternatives().conditional('is_google', { is: 1, then: stringSchema.required(), otherwise: stringSchema.default("").allow("") }),
            is_apple: stringSchema.default(0),
            apple_id: Joi.alternatives().conditional('is_apple', { is: 1, then: stringSchema.required(), otherwise: stringSchema.default("").allow("") }),
        })
    },
    signupSchema: {
        body: Joi.object().keys({
            profile: Joi.any(),
            images: Joi.any(),
            user_type: stringSchema.required().valid('member', 'venue'),
            user_name: stringSchema.required(),
            last_name: stringSchema.optional(),
            company_name: stringSchema.optional().allow(''),
            email: emailSchema.required(),
            country_code: stringSchema.optional().allow(''),
            ccode: stringSchema.optional().allow(''),
            phone: stringSchema.optional().allow(''),
            dob: stringSchema.optional().allow(''),
            country: stringSchema.required(),
            nationality: stringSchema.optional().allow(''),
            occupation: stringSchema.optional().allow(''),
            main_occupation: stringSchema.optional().allow(''),
            is_instagram_access: Joi.boolean().optional().allow(true, false),
            event_open_for_Registration: stringSchema.optional().allow(''),
            auto_select_member: stringSchema.optional().allow(''),
            google_review_link: stringSchema.optional().allow(''),
            instagram_handler: stringSchema.required(),
            followers: stringSchema.optional().allow(''),
            used_referral_code: stringSchema.optional().allow(''),
            number_of_venues: stringSchema.optional().allow(''),
            venue_location: stringSchema.optional().allow(''),
            lat: stringSchema.optional().allow(''),
            long: stringSchema.optional().allow(''),
            website: stringSchema.optional().allow(''),
            what_we_offer: Joi.array(),
            description: stringSchema.optional().allow(''),
            password: stringSchema.required(),
            device_type: stringSchema.optional().allow(''),
            device_token: stringSchema.optional().allow(''),
            is_google: stringSchema.default("").allow(""),
            google_id: stringSchema.default("").allow(""),
            is_apple: stringSchema.default("").allow(""),
            apple_id: stringSchema.default("").allow(""),
            is_social_type: stringSchema.optional().allow('')
        })
    },
    updateUserDetailsSchema: {
        body: Joi.object().keys({
            otp: stringSchema.optional(),
            user_id: Joi.objectId().required(),
            profile: Joi.any(),
            images: Joi.any(),
            deleted_images: Joi.array(),
            email: emailSchema.optional().allow(''),
            ccode: stringSchema.optional().allow(''),
            phone: stringSchema.optional().allow(''),
            otp: stringSchema.optional().allow(''),
            user_type: stringSchema.optional().allow('').valid('member', 'venue'),
            user_name: stringSchema.optional().allow(''),
            last_name: stringSchema.optional().allow(''),
            company_name: stringSchema.optional().allow(''),
            dob: stringSchema.optional().allow(''),
            country: stringSchema.optional().allow(''),
            occupation: stringSchema.optional().allow(''),
            main_occupation: stringSchema.optional().allow(''),
            is_instagram_access: Joi.boolean().optional().allow(true, false),
            event_open_for_Registration: stringSchema.optional().allow(''),
            auto_select_member: stringSchema.optional().allow(''),
            google_review_link: stringSchema.optional().allow(''),
            nationality: stringSchema.optional().allow(''),
            instagram_handler: stringSchema.optional().allow(''),
            followers: stringSchema.optional().allow(''),
            number_of_venues: stringSchema.optional().allow(''),
            venue_location: stringSchema.optional().allow(''),
            lat: stringSchema.optional().allow(''),
            long: stringSchema.optional().allow(''),
            website: stringSchema.optional().allow(''),
            what_we_offer: Joi.array(),
            description: stringSchema.optional().allow(''),
            password: stringSchema.optional().allow(''),
        })
    },
    forgotPasswordSchema: {
        body: Joi.object().keys({
            email: stringSchema.required(),
            user_type: stringSchema.required()
        })
    },
    verifyOTPSchema: {
        body: Joi.object().keys({
            email: stringSchema.required(),
            otp: Joi.string().length(4).required(),
            user_type: stringSchema.required()
        })
    },
    resetPasswordSchema: {
        body: Joi.object().keys({
            email: stringSchema.required(),
            new_password: stringSchema.required(),
            user_type: stringSchema.required()
        })
    },
    loginUserSchema: {
        body: Joi.object().keys({
            email: stringSchema.required(),
            user_type: stringSchema.required(),
            password: stringSchema.required(),
            device_type: stringSchema.optional().allow(''),
            device_token: stringSchema.optional().allow(''),
            is_dashboard_login: Joi.boolean().optional().allow(''),
        })
    },
    logoutSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required()
        })
    },
    deleteAccountSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
            reason: stringSchema.required(),
        })
    },
    changePasswordSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
            old_password: stringSchema.required(),
            new_password: stringSchema.required(),
        })
    },
    contactUsSchema: {
        body: Joi.object().keys({
            email: emailSchema.required(),
            name: stringSchema.required(),
            subject: stringSchema.required(),
            message: stringSchema.required(),
        })
    },
    updateProfileSchema: {
        body: Joi.object().keys({
            otp: stringSchema.optional(),
            user_id: Joi.objectId().required(),
            profile: Joi.any(),
            images: Joi.any(),
            deleted_images: Joi.array(),
            otp: stringSchema.optional().allow(''),
            email: emailSchema.optional().allow(''),
            ccode: stringSchema.optional().allow(''),
            phone: stringSchema.optional().allow(''),
            user_type: stringSchema.optional().allow('').valid('member', 'venue'),
            user_name: stringSchema.optional().allow(''),
            last_name: stringSchema.optional().allow(''),
            company_name: stringSchema.optional().allow(''),
            dob: stringSchema.optional().allow(''),
            country: stringSchema.optional().allow(''),
            occupation: stringSchema.optional().allow(''),
            main_occupation: stringSchema.optional().allow(''),
            is_instagram_access: Joi.boolean().optional().allow(true, false),
            event_open_for_Registration: stringSchema.optional().allow(''),
            auto_select_member: stringSchema.optional().allow(''),
            google_review_link: stringSchema.optional().allow(''),
            nationality: stringSchema.optional().allow(''),
            instagram_handler: stringSchema.optional().allow(''),
            followers: stringSchema.optional().allow(''),
            number_of_venues: stringSchema.optional().allow(''),
            venue_location: stringSchema.optional().allow(''),
            lat: stringSchema.optional().allow(''),
            long: stringSchema.optional().allow(''),
            website: stringSchema.optional().allow(''),
            what_we_offer: Joi.array(),
            description: stringSchema.optional().allow(''),
            password: stringSchema.optional().allow(''),
        })
    },
    userDetailsSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
        })
    },
    restoreUserAccountSchema: {
        body: Joi.object().keys({
            email: emailSchema.required(),
        })
    },
    setChatMediaSchema: {
        body: Joi.object().keys({
            chat_img: Joi.any(),
        })
    },
    updateIsConsiderNewSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
            is_consider_new: Joi.boolean().required(),
        })
    }
};