const { Schema, model } = require('mongoose')

const OccupationMaster = new Schema({
    name: { type: Schema.Types.String, required: [true, "Please enter occupation name"] },
    mainOccupationId: { type: Schema.Types.ObjectId, ref: 'occupation_master', default: null, index: 1 },
    created_at: { type: Schema.Types.Date, default: Date.now },
    updated_at: { type: Schema.Types.Date, default: Date.now },
}, { collection: 'occupation_master' })

// Unique index for name and mainOccupationId
OccupationMaster.index({ name: 1, mainOccupationId: 1 }, { unique: true })

// Index for name
OccupationMaster.index({ name: 1 })

module.exports = model('occupation_master', OccupationMaster)
