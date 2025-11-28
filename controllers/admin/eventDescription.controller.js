const EventDescriptionMaster = require("../../models/EventDescriptionMaster");
const messages = require('../../config/messages');
const eventDescriptionController = {};
const responseFormatter = require('../../utils/response-formatter');
const { statusCode } = require("../../config/common.config");
const formatter = new responseFormatter();

eventDescriptionController.addEventDescription = async (req, res) => {
    try {
        const { description } = req?.body;


        const checkdescription = await EventDescriptionMaster.findOne({ description });

        if (checkdescription) {
            return res.send(formatter.formatResponse({}, 0, messages.event_description_already_exist, false))
        }

        const category = await EventDescriptionMaster.create({
            description,
        });

        return res.send(formatter.formatResponse(category, statusCode.OK, messages.event_description_add_success, true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
}

eventDescriptionController.getEventDescriptionList = async (req, res) => {
    try {
        let { page, limit, search = "" } = req.body;

        const match = {
            deleted_at: null,
        };

        if (search.trim() !== "") {
            match.description = { $regex: search.trim(), $options: "i" };
        }

        // Optional pagination setup
        let skip = 0;
        let enablePagination = false;

        if (page !== undefined && limit !== undefined) {
            page = parseInt(page);
            limit = parseInt(limit);
            skip = (page - 1) * limit;
            enablePagination = true;
        }

        const pipeline = [
            { $match: match },
            {
                $project: {
                    _id: 1,
                    description: 1,
                    created_at: 1,
                    updated_at: 1
                }
            },
            { $sort: { created_at: -1 } }
        ];

        // Add skip/limit only if pagination is enabled
        if (enablePagination) {
            pipeline.push({ $skip: skip });
            pipeline.push({ $limit: limit });
        }

        const [EventDescription, countResult] = await Promise.all([
            EventDescriptionMaster.aggregate(pipeline),
            EventDescriptionMaster.aggregate([
                { $match: match },
                { $count: "total" }
            ])
        ]);

        const total = countResult.length > 0 ? countResult[0].total : 0;

        const responseData = {
            EventDescription,
            total,
        };

        if (enablePagination) {
            responseData.page = page;
            responseData.limit = limit;
            responseData.totalPages = Math.ceil(total / limit);
        }

        return res.send(formatter.formatResponse(responseData, statusCode.OK, "Event description list fetched successfully", true));
    } catch (error) {
        console.error("Error in getEventDescriptionList:", error);
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
};

eventDescriptionController.updateEventDescription = async (req, res) => {
    try {

        const { event_description_id, description } = req?.body;

        const checkEventDescription = await EventDescriptionMaster.findOne({ _id: event_description_id })

        if (!checkEventDescription) {
            return res.send(formatter.formatResponse({}, 0, messages.event_description_not_fount, false))
        }

        const checkdescription = await EventDescriptionMaster.findOne({ description , _id: { $ne: event_description_id }});

        if (checkdescription) {
            return res.send(formatter.formatResponse({}, 0, messages.event_description_already_exist, false))
        }

        const EventDescription = await EventDescriptionMaster.findOneAndUpdate({ _id: event_description_id }, { description }, { new: true });

        return res.send(formatter.formatResponse(EventDescription, statusCode.OK, messages.event_description_update_success, true));

    } catch (error) {
        console.error("Error in updateEventDescription:", error);
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
}

eventDescriptionController.deleteEventDescription = async (req, res) => {
    try {

        const { event_description_id } = req?.body;

        const checkEventDescription = await EventDescriptionMaster.findOne({ _id: event_description_id })

        if (!checkEventDescription) {
            return res.send(formatter.formatResponse({}, 0, messages.event_description_not_fount, false))
        }

        const EventDescription = await EventDescriptionMaster.deleteOne({ _id: event_description_id }, { new: true });

        return res.send(formatter.formatResponse(EventDescription, statusCode.OK, messages.event_description_delete_success, true));

    } catch (error) {
        console.error("Error in deleteEventDescription:", error);
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
}

module.exports = eventDescriptionController;
