const Joi = require('joi');

module.exports = {
    createSubAdmin: {
        body: Joi.object().keys({
            name: Joi.string().required(),
            email: Joi.string().required(),
            password: Joi.string().required(),
            origional_password: Joi.string().required(),
            is_trusted: Joi.boolean().optional()
        })
    },
    getSubAdmin: {
        body: Joi.object().keys({
            page: Joi.number().optional(),
            limit: Joi.number().optional(),
            search: Joi.string().optional().allow(''),
            type: Joi.string().optional().allow('')
        })
    },
    deleteSubAdmin: {
        body: Joi.object().keys({
            sub_admin_id: Joi.objectId().required()
        })
    },
    editSubAdmin: {
        body: Joi.object().keys({
            sub_admin_id: Joi.objectId().required(),
            email: Joi.string().optional(),
            name: Joi.string().optional().allow(''),
            is_trusted: Joi.boolean().optional()
        })
    },
    addTemplate: {
        body: Joi.object().keys({
            title: Joi.string().optional().allow(''),
            type: Joi.string().required(),
            description: Joi.string().required(),
            template_image: Joi.any(),
            venue_id: Joi.objectId().optional()
        })
    },
    editTemplate: {
        body: Joi.object().keys({
            template_id: Joi.objectId().required(),
            title: Joi.string().optional(),
            description: Joi.string().optional(),
            deleted_images: Joi.array().optional(),
            template_image: Joi.any(),
            venue_id: Joi.objectId().optional()
        })
    },
    deleteTemplate: {
        body: Joi.object().keys({
            template_id: Joi.objectId().required(),
            venue_id: Joi.objectId().optional()
        })
    },
    addConfig: {
        body: Joi.object().keys({
            auto_select_member: Joi.boolean().required(),
            event_open_registration_date: Joi.number().required(),
            auto_approve_day: Joi.number().required()
        })
    },
    getCustomTemplates: {
        body: Joi.object().keys({
            page: Joi.number().optional(),
            limit: Joi.number().optional(),
            search: Joi.string().optional().allow(''),
            venue_id: Joi.objectId().required()
        })
    },
    sendTemplateMessage: {
        body: Joi.object().keys({
            user_ids: Joi.array().items(Joi.objectId()).required(),
            template_id: Joi.objectId().required()
        })
    },
};
