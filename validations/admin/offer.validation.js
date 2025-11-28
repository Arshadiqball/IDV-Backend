const Joi = require('joi');

module.exports = {
    createOffer: {
        body: Joi.object().keys({
            image: Joi.string().optional(),
            brand_name: Joi.string().required(),
            offer_pr: Joi.string().required(),
            offer_code: Joi.string().required(),
            offer_description: Joi.string().required()
        })
    },
    updateOffer: {
        body: Joi.object().keys({
            offer_id: Joi.string().required(),
            brand_name: Joi.string().optional(),
            offer_pr: Joi.string().optional(),
            offer_description: Joi.string().optional(),
            image:Joi.string().optional()
        })
    },
    deleteOffer: {
        body: Joi.object().keys({
            offer_id: Joi.string().required()
        })
    }
};
