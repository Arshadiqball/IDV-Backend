const Joi = require("joi");

module.exports = {
    getAllEventByDate: {
        body: Joi.object().keys({
            from_date: Joi.string().optional().allow(''),
            end_date: Joi.string().optional().allow(''),
            venue_id: Joi.objectId().optional().allow(''),
            filter: Joi.string().optional().allow(''),
        })
    }
    // ,
    // getAllEventByDate: {
    //     body: Joi.object().keys({
    //         type: Joi.string().required().valid("month", "week", "day"),
    //         date: Joi.when("type", {
    //             is: Joi.valid("Week", "Day"),
    //             then: Joi.date().required(),
    //             otherwise: Joi.optional()
    //         }),
    //         month: Joi.string().optional().allow(''),
    //         year: Joi.string().optional().allow(''),
    //     })
    // }
};
