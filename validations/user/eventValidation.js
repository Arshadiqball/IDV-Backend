const Joi = require('joi');
const emailSchema = Joi.string();
const stringSchema = Joi.string();

Joi.objectId = require('joi-objectid')(Joi)

module.exports = {
    // createEventSchema: {
    //     body: Joi.object().keys({
    //         event_image: Joi.any(),
    //         event_name: stringSchema.required(),
    //         category: stringSchema.required(),
    //         event_date: stringSchema.required(),
    //         start_time: stringSchema.required(),
    //         end_time: stringSchema.required(),
    //         event_location: stringSchema.required(),
    //         lat: stringSchema.required(),
    //         long: stringSchema.required(),
    //         reoccurrence: stringSchema.required().valid('None', 'Daily', 'Weekly', 'Monthly'),
    //         interval: stringSchema.optional().allow(''),
    //         on_days: stringSchema.optional().allow(''),
    //         week: Joi.number().optional().allow(''),
    //         day_of_week: Joi.number().optional().allow(''),
    //         date_of_month: stringSchema.optional().allow(''),
    //         until: stringSchema.optional().allow(''),
    //         offering: Joi.array().required(),
    //         number_of_guest: stringSchema.required(),
    //         special_instructions: stringSchema.required(),
    //         special_event: stringSchema.required().valid("1", "0"),
    //         status: stringSchema.required().valid("publish", "save_draft"),
    //     })
    // },
    createEventSchema: {
        body: Joi.object().keys({
            event_image: Joi.any(),
            event_name: stringSchema.required(),
            category: Joi.alternatives().conditional('status', { is: "publish", then: stringSchema.required(), otherwise: stringSchema.default("").allow("") }),
            event_date: Joi.alternatives().conditional('status', { is: "publish", then: stringSchema.required(), otherwise: stringSchema.default("").allow("") }),
            start_time: Joi.alternatives().conditional('status', { is: "publish", then: stringSchema.required(), otherwise: stringSchema.default("").allow("") }),
            end_time: Joi.alternatives().conditional('status', { is: "publish", then: stringSchema.required(), otherwise: stringSchema.default("").allow("") }),
            event_location: Joi.alternatives().conditional('status', { is: "publish", then: stringSchema.required(), otherwise: stringSchema.default("").allow("") }),
            lat: Joi.alternatives().conditional('status', { is: "publish", then: stringSchema.required(), otherwise: stringSchema.default("").allow("") }),
            long: Joi.alternatives().conditional('status', { is: "publish", then: stringSchema.required(), otherwise: stringSchema.default("").allow("") }),
            reoccurrence: stringSchema.optional().valid('None', 'Daily', 'Weekly', 'Monthly'),
            interval: stringSchema.optional().allow(''),
            on_days: stringSchema.optional().allow(''),
            week: Joi.number().optional().allow(''),
            day_of_week: Joi.number().optional().allow(''),
            date_of_month: stringSchema.optional().allow(''),
            is_selected_date: stringSchema.optional().allow(''),
            month_date: stringSchema.optional().allow(''),
            until: stringSchema.optional().allow(''),
            offering: Joi.array(),
            number_of_guest: Joi.alternatives().conditional('status', { is: "publish", then: stringSchema.required(), otherwise: stringSchema.default("").allow("") }),
            special_instructions: Joi.alternatives().conditional('status', { is: "publish", then: stringSchema.required(), otherwise: stringSchema.default("").allow("") }),
            special_event: stringSchema.optional().valid("1", "0"),
            status: stringSchema.required().valid("publish", "save_draft"),
            event_open_for_Registration: Joi.alternatives().conditional('status', { is: "publish", then: Joi.number().optional(), otherwise: Joi.number().default(null).allow("") }),
            auto_select_member: Joi.boolean().optional().allow(''),
            dress_code: Joi.array().items(stringSchema).optional().allow(''),
            category_img: stringSchema.optional().allow(''),
        })
    },
    editEventSchema: {
        body: Joi.object().keys({
            deleted_images: Joi.array().optional().allow(''),
            event_id: Joi.objectId().required(),
            event_image: Joi.any(),
            event_name: stringSchema.optional().allow(''),
            category: stringSchema.optional().allow(''),
            event_date: stringSchema.optional().allow(''),
            start_time: stringSchema.optional().allow(''),
            end_time: stringSchema.optional().allow(''),
            event_location: stringSchema.optional().allow(''),
            lat: stringSchema.optional().allow(''),
            long: stringSchema.optional().allow(''),
            reoccurrence: stringSchema.optional().allow('').valid('None', 'Daily', 'Weekly', 'Monthly'),
            interval: stringSchema.optional().allow(''),
            on_days: stringSchema.optional().allow(''),
            week: Joi.number().optional().allow(''),
            day_of_week: Joi.number().optional().allow(''),
            date_of_month: stringSchema.optional().allow(''),
            is_selected_date: stringSchema.optional().allow(''),
            month_date: stringSchema.optional().allow(''),
            until: stringSchema.optional().allow(''),
            offering: Joi.array().optional().allow(''),
            number_of_guest: stringSchema.optional().allow(''),
            special_instructions: stringSchema.optional().allow(''),
            special_event: stringSchema.optional().valid("0", "1"),
            status: stringSchema.optional().allow('').valid("publish", "save_draft"),
            event_open_for_Registration: Joi.number().optional().allow(''),
            auto_select_member: Joi.boolean().optional().allow(''),
            dress_code: Joi.array().items(stringSchema).optional().allow(''),
            category_img: stringSchema.optional().allow(''),
        })
    },
    eventDetailsSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
        })
    },
    upcomingEventSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
            type: stringSchema.optional().allow(''),
        })
    },
    saveDraftEventListSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow('')
        })
    },
    dateWiseUpcomingEventSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().optional().allow(''),
            date: stringSchema.required(),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
            filter: stringSchema.optional().allow(''),
        })
    },
    closeEventSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().optional().allow(''),
        })
    },
    reOpenEventSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().optional().allow(''),
        })
    },
    duplicateEventSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
        })
    },
    getEventListSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
        })
    },
    getInvitedMemberSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
        })
    },
    pendingInvitationListSchema: {
        body: Joi.object().keys({
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
        })
    }
}