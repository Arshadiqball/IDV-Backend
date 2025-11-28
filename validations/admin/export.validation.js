const Joi = require('joi');
Joi.objectId = require('joi-objectid')(Joi);


module.exports = {
    getAllVenueByStatusSchema: {
        body: Joi.object().keys({
            search: Joi.string().optional().allow(''),
            status: Joi.string().valid('pending', 'approved', 'decline').required()
        })
    },
    getVenueHistorySchema: {
        body: Joi.object().keys({
            search: Joi.string().optional().allow(''),
            from_date: Joi.string().optional().allow(''),
            end_date: Joi.string().optional().allow('')
        })
    },
    getAllMemberSchema: {
        body: Joi.object().keys({
            status: Joi.string().valid('approved', 'pending', 'decline').required(),
            search: Joi.string().optional().allow(''),
            // date: Joi.string().optional().allow('')
            from_date: Joi.string().optional().allow(''),
            end_date: Joi.string().optional().allow('')
        })
    },
    getEventListSchema: {
        body: Joi.object().keys({
            search: Joi.string().optional().allow(''),
            eventType: Joi.string().required().valid("upcoming", "past", "all"),
            auto_select_member: Joi.string().required().valid("true", "false", ""),
            approval_needed: Joi.string().optional(),
            day: Joi.string().optional().allow(''),
            is_full: Joi.string().optional().allow(''),
        })
    },
    getGuestListSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            search: Joi.string().optional().allow(''),
            status: Joi.array()
        })
    },
};
