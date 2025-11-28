const Joi = require("joi");

module.exports = {
    addEventDescriptionSchema: {
        body: Joi.object().keys({
            description: Joi.string().required()
        })
    },
    getEventDescriptionListSchema: {
        body: Joi.object().keys({
            page: Joi.number().optional().allow(""),
            limit: Joi.number().optional().allow(""),
            search: Joi.string().optional().allow("")
        })
    },
    updateEventDescriptionSchema: {
        body: Joi.object().keys({
            event_description_id: Joi.objectId().required(),
            description: Joi.string().optional().allow('')
        })
    },
    deleteEventDescriptionSchema: {
        body: Joi.object().keys({
            event_description_id: Joi.objectId().required()
        })
    }
};
