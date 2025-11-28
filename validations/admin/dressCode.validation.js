const Joi = require("joi");

module.exports = {
    addDressCodeSchema: {
        body: Joi.object().keys({
            name: Joi.string().required()
        })
    },
    getDressCodeListSchema: {
        body: Joi.object().keys({
            page: Joi.number().optional().allow(""),
            limit: Joi.number().optional().allow(""),
            search: Joi.string().optional().allow("")
        })
    },
    updateDressCodeSchema: {
        body: Joi.object().keys({
            dress_code_id: Joi.objectId().required(),
            name: Joi.string().optional().allow('')
        })
    },
    deleteDressCodeSchema: {
        body: Joi.object().keys({
            dress_code_id: Joi.objectId().required()
        })
    }
};
