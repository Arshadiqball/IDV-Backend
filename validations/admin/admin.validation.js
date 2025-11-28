const Joi = require('joi');
const emailSchema = Joi.string();
const stringSchema = Joi.string();

Joi.objectId = require('joi-objectid')(Joi)

module.exports = {
    loginSchema: {
        body: Joi.object().keys({
            email: stringSchema.required(),
            password: emailSchema.required(),
        })
    },
    forgotPasswordSchema: {
        body: Joi.object().keys({
            email: stringSchema.required(),
        })
    },
    verifyOTPSchema: {
        body: Joi.object().keys({
            email: stringSchema.required(),
            otp: Joi.string().length(4).required()
        })
    },
    resetPasswordSchema: {
        body: Joi.object().keys({
            email: stringSchema.required(),
            new_password: stringSchema.required()
        })
    },
    adminIdSchema: {
        body: Joi.object().keys({
            adminId: stringSchema.required()
        })
    },
    addOccupationSchema: {
        body: Joi.object().keys({
            name: stringSchema.required(),
            main_occupation_id: Joi.objectId().optional().allow('')
        })
    },
    updateOccupationSchema: {
        body: Joi.object().keys({
            _id: Joi.objectId().required(),
            name: stringSchema.required(),
            main_occupation_id: Joi.objectId().optional().allow('')
        })
    },
    deleteOccupationSchema: {
        body: Joi.object().keys({
            _id: Joi.objectId().required(),
            main_occupation_id: Joi.objectId().optional().allow('')
        })
    },
    mainOccupationIdSchema: {
        body: Joi.object().keys({
            main_occupation_id: Joi.objectId().optional().allow(''),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
            search: stringSchema.optional().allow('')
        })
    },
    AdminNotificationListSchema: {
        body: Joi.object().keys({
            login_id: Joi.objectId().required(),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
            search: stringSchema.optional().allow(''),
            from_date: stringSchema.optional().allow(''),
            end_date: stringSchema.optional().allow(''),
            venue_id: Joi.objectId().optional().allow(''),
            occupations_id: Joi.objectId().optional().allow(''),
            notificationType: Joi.string().optional().allow(''),
            notiType: Joi.string().optional().allow('')
        })
    },
    AdminSessionCloseSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required()
        })
    }
};