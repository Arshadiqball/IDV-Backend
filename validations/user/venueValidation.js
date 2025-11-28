const Joi = require('joi');
const emailSchema = Joi.string();
const stringSchema = Joi.string();

Joi.objectId = require('joi-objectid')(Joi)

module.exports = {
    venueDetailsSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().required(),
        })
    },
    accessToApproveMemberSchema: {
        body: Joi.object().keys({
            venue_id: Joi.objectId().optional(),
            event_id: Joi.objectId().required(),
        })
    },
    approvalListSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
            profile_score: Joi.boolean().optional().allow(''),
        })
    },
    acceptGuestSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            guest_id: Joi.array().required(),
            type: stringSchema.optional().allow('')
        })
    },
    acceptGuestListSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            page: Joi.number().optional().allow(''),
            limit: Joi.number().optional().allow(''),
        })
    },
    attendSingleMemberSchema: {
        body: Joi.object().keys({
            qr_code: stringSchema.required(),
        })
    },
    attendMemberSchema: {
        body: Joi.object().keys({
            qr_code: Joi.array().required(),
        })
    },
    GuestDataSchema: {
        body: Joi.object().keys({
            event_id: Joi.objectId().required(),
            qr_code: stringSchema.required(),
        })
    },
    attendMemberInEventSchema: {
        body: Joi.object().keys({
            array: Joi.array().items(Joi.object().keys({
                guest_id: Joi.objectId().required(),
                is_mark: Joi.boolean().required(),
                score_status: Joi.array().items(
                    Joi.string().valid('late', 'left_early', 'bad_behavior', 'model_guest', 'unfit_profile', 'imposter_profile')
                )
            }))
        })
    },
    venueListSchema: {
        body: Joi.object().keys({
            page: Joi.number().optional(),
            limit: Joi.number().optional(),
        })
    },
}