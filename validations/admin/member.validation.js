const Joi = require('joi');

module.exports = {
    getAllMemberSchema: {
        body: Joi.object().keys({
            status: Joi.string().valid('approved', 'pending', 'decline').required(),
            page: Joi.number().integer().min(1).optional(),
            limit: Joi.number().integer().min(1).optional(),
            search: Joi.string().optional().allow(''),
            // date: Joi.string().optional().allow('')
            from_date: Joi.string().optional().allow(''),
            end_date: Joi.string().optional().allow('')
        })
    },
    notInvitedMemberListSchema: {
        body: Joi.object().keys({
            page: Joi.number().integer().min(1).optional(),
            limit: Joi.number().integer().min(1).optional(),
            search: Joi.string().optional().allow(''),
            event_id: Joi.objectId().required(),
        })
    },
    memberAcceptRejectSchema: {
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
    getHistorySchema: {
        body: Joi.object().keys({
            page: Joi.number().integer().min(1).default(1),
            limit: Joi.number().integer().min(1).default(10),
            search: Joi.string().allow('').default(''),
            from_date: Joi.string().optional().allow(''),
            end_date: Joi.string().optional().allow('')
        })
    },

    freezeUnfreezeSchema: {
        body: Joi.object().keys({
            user_id: Joi.string().required(),
            isfreeze: Joi.boolean().required(),
            freeze_reason: Joi.string().allow('').required()
        })
    },
    favUnfavSchema: {
        body: Joi.object().keys({
            user_id: Joi.string().required(),
            isFav: Joi.boolean().required()
        })
    },

    restoreDeletedMemberSchema: {
        body: Joi.object().keys({
            user_id: Joi.string().required()
        })
    },
    getMemberDetails: {
        body: Joi.object().keys({
            user_id: Joi.string().required()
        })
    },
    getMemberHistory: {
        body: Joi.object().keys({
            user_id:  Joi.objectId().required(),
            page: Joi.number().integer().min(1).optional(),
            limit: Joi.number().integer().min(1).optional(),
        })
    },
    editScore: {
        body: Joi.object().keys({
            user_id: Joi.string().required(),
            appearance: Joi.number().optional(),
            followers: Joi.number().optional(),
            app_engagement: Joi.number().optional(),
            social_engagement: Joi.number().optional()
        })
    },
    updateMemberInfo: {
        body: Joi.object().keys({
            user_id: Joi.string().required(),
            user_name: Joi.string().required(),
            email: Joi.string().email().optional().allow(''),
            ccode: Joi.string().optional().allow(''),
            phone: Joi.string().optional().allow(''),
            last_name: Joi.string().optional(),
            profile: Joi.string().optional(),
            dob: Joi.string().optional(),
            country: Joi.string().optional(),
            nationality: Joi.string().optional(),
            is_instagram_access: Joi.boolean().optional().default(false),
            instagram_handler: Joi.string().optional(),
            occupation: Joi.objectId().optional(),
            followers: Joi.number().optional(),
            profile_followers: Joi.number().optional(),
            password: Joi.string().optional(),
            origionalPassword: Joi.string().optional(),
            appearance: Joi.number().optional(),
            app_engagement: Joi.number().optional(),
            social_engagement: Joi.number().optional(),
            level: Joi.string().optional().valid('Platinum', "Gold", 'Silver', 'Bronze'),
        })
    },
    deleteMember: {
        body: Joi.object().keys({
            user_id: Joi.string().required(),
            reason: Joi.string().optional().allow(''),
            isPerm: Joi.string().optional().allow(''),
        })
    },
    createMember: {
        body: Joi.object().keys({
            user_name: Joi.string().required(),
            last_name: Joi.string().optional(),
            email: Joi.string().email().required(),
            ccode: Joi.string().optional().allow(''),
            phone: Joi.string().optional().allow(''),
            country_code: Joi.string().optional().allow(''),
            profile: Joi.string().optional().allow(''),
            dob: Joi.string().optional().allow(''),
            is_instagram_access: Joi.boolean().optional().default(false),
            occupation: Joi.objectId().optional().allow(''),
            country: Joi.string().required(),
            nationality: Joi.string().optional().allow(''),
            instagram_handler: Joi.string().required(),
            followers: Joi.number().optional().allow(''),
            used_referral_code: Joi.number().optional().allow(''),
            is_admin_approved: Joi.string().optional().allow(''),
            password: Joi.string().required(),
            origionalPassword: Joi.string().required(),
            profile_followers: Joi.number().optional(),
            appearance: Joi.number().optional().default(0),
            app_engagement: Joi.number().optional().default(0),
            social_engagement: Joi.number().optional().default(0),
            level: Joi.string().required().valid('Platinum', "Gold", 'Silver', 'Bronze'),
        })
    }
};
