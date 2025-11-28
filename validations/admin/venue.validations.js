const Joi = require('joi');
Joi.objectId = require('joi-objectid')(Joi);
const stringSchema = Joi.string();
const emailSchema = Joi.string();

module.exports = {
    deleteVenueSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
            reason: stringSchema.optional().allow(''),
        }),
    },
    getVenueDetailsSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
        }),
    },
    editVenueSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
            profile: Joi.any(),
            user_name: Joi.string().optional().allow(''),
            company_name: Joi.string().optional().allow(''),
            email: emailSchema.optional().allow(''),
            ccode: stringSchema.optional().allow(''),
            phone: stringSchema.optional().allow(''),
            country: Joi.string().optional().allow(''),
            instagram_handler: Joi.string().optional().allow(''),
            number_of_venues: Joi.string().optional().allow(''),
            venue_location: Joi.string().optional().allow(''),
            lat: Joi.string().optional().allow(''),
            long: Joi.string().optional().allow(''),
            website: Joi.string().optional().allow(''),
            what_we_offer: Joi.array().optional().allow(''),
            description: Joi.string().optional().allow(''),
            create_event: Joi.boolean().optional().default(false),
            password: stringSchema.optional(),
            google_review_link: stringSchema.optional().allow(''),
            is_instagram_access: Joi.boolean().optional().default(false),
            is_profile_score_update: Joi.boolean().optional(),
            origionalPassword: stringSchema.optional().allow(''),
            approve_member: Joi.string().optional().allow('').valid('LDV', 'venue & LDV', 'both'),
            deleted_images: Joi.array().optional(),
            level: Joi.string().optional().allow('').valid('Platinum', "Gold", 'Silver', 'Bronze'),
            is_dashboard_access: Joi.boolean().optional().default(false),
            is_dashboard_data_export: Joi.boolean().optional().default(false),
        }),
    },
    createVenueSchema: {
        body: Joi.object().keys({
            profile: Joi.any(),
            images: Joi.any(),
            user_name: stringSchema.required(),
            company_name: stringSchema.optional().allow(''),
            email: emailSchema.required(),
            country_code: stringSchema.optional().allow(''),
            ccode: stringSchema.optional().allow(''),
            phone: stringSchema.optional().allow(''),
            country: stringSchema.required(),
            instagram_handler: stringSchema.required(),
            number_of_venues: stringSchema.optional().allow(''),
            is_admin_approved: stringSchema.optional().allow(''),
            venue_location: stringSchema.required(),
            lat: stringSchema.optional().allow(''),
            long: stringSchema.optional().allow(''),
            website: stringSchema.required(),
            what_we_offer: Joi.array().required(),
            description: stringSchema.optional().allow(''),
            create_event: Joi.boolean().optional().default(false),
            google_review_link: stringSchema.optional().allow(''),
            is_instagram_access: Joi.boolean().optional().default(false),
            password: stringSchema.required(),
            origionalPassword: stringSchema.required(),
            is_profile_score_update: Joi.boolean().optional(),
            approve_member: Joi.string().optional().allow('').valid('LDV', 'venue & LDV', 'both'),
            level: Joi.string().required().valid('Platinum', "Gold", 'Silver', 'Bronze'),
            is_dashboard_access: Joi.boolean().optional().default(false),
            is_dashboard_data_export: Joi.boolean().optional().default(false),
        }),
    },
    addVenueMemberSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
            profile: Joi.any(),
            user_name: stringSchema.required(),
            email: emailSchema.required(),
            ccode: stringSchema.optional().allow(''),
            phone: stringSchema.optional().allow(''),
            password: stringSchema.required(),
            origionalPassword: stringSchema.required(),
        }),
    },
    editVenueMemberSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
            profile: Joi.any(),
            user_name: stringSchema.optional().allow(''),
            email: emailSchema.optional().allow(''),
            ccode: stringSchema.optional().allow(''),
            phone: stringSchema.optional().allow(''),
            password: stringSchema.optional().allow(''),
            origionalPassword: stringSchema.optional().allow(''),
        }),
    },
    freezeVenueSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
            isFreeze: Joi.boolean().default(false),
            freeze_reason: stringSchema.optional().allow(''),
        }),
    },
    getAllVenueByStatusSchema: {
        body: Joi.object().keys({
            page: Joi.number().integer().default(1),
            limit: Joi.number().integer().default(10),
            search: Joi.string().optional().allow(''),
            status: Joi.string().valid('pending', 'approved', 'decline').required(),
            from_date: stringSchema.optional().allow(''),
            end_date: stringSchema.optional().allow(''),
        })
    },
    editReasonSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
            reject_reason: Joi.string().allow(''),
        })
    },
    getSubVenueSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
            page: Joi.number().integer().default(1),
            limit: Joi.number().integer().default(10),
            search: Joi.string().optional().allow('')
        })
    },
    venueAcceptRejectSchema: {
        body: Joi.object().keys({
            user_id: Joi.objectId().required(),
            status: Joi.string().valid('approved', 'decline').required(),
            reject_reason: Joi.string().optional().allow(''),
            level: Joi.string()
                .valid('Platinum', 'Gold', 'Silver', 'Bronze')
                .when('status', {
                    is: 'approved',
                    then: Joi.required(),
                    otherwise: Joi.optional()
                }),
        })
    },
    venueIndexingListSchema: {
        body: Joi.object().keys({
            page: Joi.number().integer().min(1).default(1),
            limit: Joi.number().integer().min(1).default(10),
            search: Joi.string().allow('').default(''),
        })
    },
    venueIndexingChangeSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
            index: Joi.number().required()
        })
    },
    orderWiseVenueSchema: {
        body: Joi.object().keys({
            order: Joi.number().required()
        })
    },
    getHistorySchema: {
        body: Joi.object().keys({
            page: Joi.number().integer().min(1).default(1),
            limit: Joi.number().integer().min(1).default(10),
            search: Joi.string().allow('').default(''),
            from_date: Joi.string().optional().allow(''),
            end_date: Joi.string().optional().allow('')
        })
    },
    blockedMemberListByVenueSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().optional(),
            page: Joi.number().integer().min(1).default(1),
            limit: Joi.number().integer().min(1).default(10),
            is_overall: Joi.boolean().optional().allow('')
        })
    },
    unBlockedMemberByVenueSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
            member_id: Joi.objectId().required(),
        })
    },
    blockedMemberByVenueSchema: {
        body: Joi.object().keys({
            venue_ids: Joi.array().items(Joi.objectId()).required(),
            user_id: Joi.objectId().required(),
        })
    }
};
