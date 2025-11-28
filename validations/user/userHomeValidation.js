const Joi = require('joi');
const emailSchema = Joi.string();
const stringSchema = Joi.string();

Joi.objectId = require('joi-objectid')(Joi)

module.exports = {
    homeSchema: {
        body: Joi.object().keys({
            filter: stringSchema.optional().allow(''),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
            search: stringSchema.optional().allow(''),
            date: stringSchema.optional().allow(''),
        })
    },
    signMeUpSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
            event_id: Joi.objectId().required(),
            venue_id: Joi.objectId().required(),
            guest: Joi.array().items(
                Joi.object().keys({
                    name: Joi.string().optional().allow(''),
                    instagram_handler: Joi.string().optional().allow(''),
                    followers: Joi.string().optional().allow('')
                })
            ).optional()
        })
    },
    unRegisterEventSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
            event_id: Joi.objectId().required(),
            // venue_id: Joi.objectId().required(),
        })
    },
    eventFullTemplateSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
            event_id: Joi.objectId().required(),
        })
    },
    inboxListSchema: {
        body: Joi.object().keys({
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
            search: stringSchema.optional().allow('')
        })
    },
    addReviewSchema: {
        body: Joi.object().keys({
            inbox_id: Joi.objectId().optional().allow(''),
            user_id: Joi.objectId().required(),
            event_id: Joi.objectId().required(),
            description: stringSchema.optional().allow(''),
            status: stringSchema.required().valid('Forgot', 'Done'),
        })
    },
    showReviewTemplateSchema: {
        body: Joi.object().keys({
            inbox_id: Joi.objectId().optional().allow(''),
            user_id: Joi.objectId().required(),
            event_id: Joi.objectId().required(),
        })
    },
    invitesListSchema: {
        body: Joi.object().keys({
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow('')
        })
    },
    cancelInvitationSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
            event_id: Joi.objectId().required(),
            invitation_id: Joi.objectId().required(),
        })
    },
    inviteDetailsSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
        })
    },
    getAllOfferSchema: {
        body: Joi.object().keys({
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
            search: stringSchema.optional().allow('')
        })
    },
    customTemplateSchema: {
        body: Joi.object().keys({
            template_id: Joi.objectId().required(),
        })
    },
    cancelEventTemplateSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
        })
    },
    unReadChatCountSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
        })
    },
    readChatSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
        })
    },
    openNotificationSchema: {
        body: Joi.object().keys({
            notification_id: Joi.objectId().required(),
        })
    },
    notifyRejectedDataSchema: {
        body: Joi.object().keys({
            notificationId: Joi.objectId().required(),
        })
    },
    getDashboardMetricsSchema: {
        body: Joi.object().keys({
            from: Joi.date().optional().allow(''),
            to: Joi.date()
                .optional()
                .allow('')
                .when('from', {
                    is: Joi.date().required(),
                    then: Joi.date().required().messages({
                        'any.required': `"to" date is required when "from" is provided`
                    }),
                }),
            is_overall: Joi.boolean().optional().allow('')
        })
    },
    getCompletedEventsSchema: {
        body: Joi.object().keys({
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
            from: Joi.date().optional().allow(''),
            to: Joi.date()
                .optional()
                .allow('')
                .when('from', {
                    is: Joi.date().required(),
                    then: Joi.date().required().messages({
                        'any.required': `"to" date is required when "from" is provided`
                    }),
                }),
            is_overall: Joi.boolean().optional().allow('')

        })
    },
    getGuestsByEventIdSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
            is_overall: Joi.boolean().optional().allow('')
        })
    }
};