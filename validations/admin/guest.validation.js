const Joi = require('joi');
Joi.objectId = require('joi-objectid')(Joi);

module.exports = {
    getAllEventsSchema: {
        body: Joi.object().keys({
            status: Joi.string().required().valid('approved', 'pending', 'rejected')
        })
    },
    getEventListSchema: {
        body: Joi.object().keys({
            page: Joi.number().optional(),
            limit: Joi.number().optional(),
            search: Joi.string().optional().allow(''),
            eventType: Joi.string().required().valid("upcoming", "past", "all"),
            auto_select_member: Joi.string().required().valid("true", "false", ""),
            approval_needed: Joi.string().optional(),
            day: Joi.string().optional().allow(''),
            is_full: Joi.string().optional().allow(''),
            filter: Joi.string().optional().allow(''),
        })
    },
    getGuestListSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            search: Joi.string().optional().allow(''),
            // status: Joi.string().valid('pending', 'accepted', 'attended').required(),
            status: Joi.array(),
            page: Joi.number().integer().min(1).default(1),
            limit: Joi.number().integer().min(1).default(10),
        })
    },
    messageAllGuestSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            msg: Joi.string().optional().allow(''),
            senderId: Joi.string().optional().allow(''),
        })
    },
    approveGuestListSchema: {
        body: Joi.object().keys({
            guest_ids: Joi.array().items(Joi.objectId()).required(),
            event_id: Joi.objectId().required(),
            is_event_close: Joi.boolean().required(),
        })
    },
    GuestStatusUpdateSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            is_mark_guest_ids: Joi.array().items(Joi.objectId()).required(),
            // is_not_mark_guest_ids: Joi.array().items(Joi.objectId()).required()
        })
    }
};
