const Joi = require('joi');
Joi.objectId = require('joi-objectid')(Joi);
const emailSchema = Joi.string();
const stringSchema = Joi.string();

module.exports = {
    deleteEvent: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            reason: Joi.string().optional().allow(''),
            description: Joi.string().optional().allow(''),
        })
    },
    bulkDeleteEvents: {
        body: Joi.object().keys({
            event_ids: Joi.array().items(Joi.objectId()).min(1).required(),
            reason: Joi.string().optional().allow(''),
            description: Joi.string().optional().allow(''),
        })
    },
    getEventDetail: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
        })
    },
    duplicateEventSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
        })
    },
    cancelGuest: {
        body: Joi.object().keys({
            guest_ids: Joi.array().optional(),
            event_id: Joi.objectId().optional(),
            msg: stringSchema.optional()
        })
    },
    editEvent: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            deleted_images: Joi.array().optional().allow(''),
            event_image: Joi.any(),
            event_name: stringSchema.optional().allow(''),
            category: stringSchema.optional().allow(''),
            event_date: stringSchema.optional().allow(''),
            start_time: stringSchema.optional().allow(''),
            end_time: stringSchema.optional().allow(''),
            event_location: stringSchema.optional().allow(''),
            lat: stringSchema.optional().allow(''),
            long: stringSchema.optional().allow(''),
            offering: Joi.array().optional().allow(''),
            number_of_guest: stringSchema.optional().allow(''),
            special_instructions: stringSchema.optional().allow(''),
            auto_select_member: Joi.boolean().optional(),
            special_event: stringSchema.optional().valid("0", "1"),
            status: stringSchema.optional().allow('').valid("publish", "save_draft"),
            event_open_for_Registration: Joi.number().optional(),
            approve_member: Joi.string().valid('LDV', 'venue & LDV', 'open').optional(),
            reoccurrence: stringSchema.required().valid('None', 'Daily', 'Weekly', 'Monthly'),
            interval: stringSchema.optional().allow(""),
            on_days: stringSchema.optional().allow(""),
            week: stringSchema.optional().allow(""),
            day_of_week: stringSchema.optional().allow(""),
            date_of_month: stringSchema.optional().allow(""),
            until: stringSchema.optional().allow(""),
            category_img: stringSchema.optional().allow(""),
            dress_code: Joi.array().items(stringSchema).optional().allow('')
        })
    },
    createEvent: {
        body: Joi.object().keys({
            email: emailSchema.required(),
            event_image: Joi.any(),
            event_name: stringSchema.required(),
            category: stringSchema.required(),
            event_date: stringSchema.required(),
            start_time: stringSchema.required(),
            end_time: stringSchema.required(),
            event_location: stringSchema.required(),
            lat: stringSchema.required(),
            long: stringSchema.required(),
            offering: Joi.array().required(),
            number_of_guest: stringSchema.required(),
            special_instructions: stringSchema.required(),
            auto_select_member: Joi.boolean().optional(),
            special_event: stringSchema.required().valid("0", "1"),
            event_open_for_Registration: Joi.number().optional(),
            approve_member: Joi.string().valid('LDV', 'venue & LDV', 'open').optional(),
            status: stringSchema.required().valid("publish", "save_draft"),
            reoccurrence: stringSchema.required().valid('None', 'Daily', 'Weekly', 'Monthly'),
            interval: stringSchema.optional().allow(""),
            on_days: stringSchema.optional().allow(""),
            week: stringSchema.optional().allow(""),
            day_of_week: stringSchema.optional().allow(""),
            date_of_month: stringSchema.optional().allow(""),
            until: stringSchema.optional().allow(""),
            category_img: stringSchema.optional().allow(""),
            dress_code: Joi.array().items(stringSchema).optional().allow('')
        })
    },
    getMemberList: {
        body: Joi.object().keys({
            selectedID: Joi.array(),
            page: Joi.number().optional().allow(""),
            limit: Joi.number().optional().allow(""),
            search: Joi.string().optional().allow(""),
        })
    },
    getListCommon: {
        body: Joi.object().keys({
            isFav: Joi.boolean().default(false).optional(),
            page: Joi.number().optional().allow(""),
            limit: Joi.number().optional().allow(""),
            search: Joi.string().optional().allow(""),
        })
    },
    inviteMember: {
        body: Joi.object().keys({
            user_ids: Joi.array().items(Joi.objectId()).required(),
            event_id: Joi.objectId().required()
        })
    },
    inviteVIPMember: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            email: emailSchema.optional(),
            guest_name: Joi.string().required()
        })
    },
    createEventOffer: {
        body: Joi.object().keys({
            offer_name: Joi.string().required(),
        })
    },
    updateEventOffer: {
        body: Joi.object().keys({
            offer_id: Joi.objectId().required(),
            offer_name: Joi.string().required(),
        })
    },
    deleteEventOffer: {
        body: Joi.object().keys({
            offer_id: Joi.objectId().required(),
        })
    },
    updateConfig: {
        body: Joi.object().keys({
            auto_select_member: Joi.boolean().optional(),
            event_open_registration_date: Joi.number().optional()
        })
    },
    stillHaveSpaceMsgSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            user_ids: Joi.array(),
            is_send_all: stringSchema.optional().allow('').valid(true, false),
        })
    },
    notInvliteMemberListSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
            search: Joi.string().optional().allow(''),
        })
    },
    eventLogSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().optional().allow(''),
            from_date: Joi.date().optional().allow(''),
            to_date: Joi.date().optional().allow(''),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
        })
    },
    notifyRejectedMemberSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            event_ids: Joi.array().items(Joi.objectId()).required(),
            user_ids: Joi.array().items(Joi.objectId()).required(),
            description: Joi.string().optional().allow(''),
        })
    },
    onSessionListSchema: {
        body: Joi.object().keys({
            user_type: Joi.string().required(),
        })
    },
    endAdminSessionSchema: {
        body: Joi.object().keys({
            user_ids: Joi.array().items(Joi.objectId()).required(),
        })
    },
    getGroupMessagesSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
        })
    },
    inviteRejectedMembersSchema: {
        body: Joi.object().keys({
            guest_ids: Joi.array().items(Joi.objectId()).required(),
            event_id: Joi.objectId().required(),
        })
    }
};
