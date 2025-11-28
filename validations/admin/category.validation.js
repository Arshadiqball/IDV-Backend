const Joi = require("joi");

module.exports = {
    addCatgeorySchema: {
        body: Joi.object().keys({
            name: Joi.string().required()
        })
    },
    getCategoryListSchema: {
        body: Joi.object().keys({
            page: Joi.number().optional().allow(""),
            limit: Joi.number().optional().allow(""),
            search: Joi.string().optional().allow("")
        })
    },
    updateCategorySchema: {
        body: Joi.object().keys({
            category_id: Joi.objectId().required(),
            name: Joi.string().optional().allow('')
        })
    },
    deleteCategorySchema: {
        body: Joi.object().keys({
            category_id: Joi.objectId().required()
        })
    }
};
