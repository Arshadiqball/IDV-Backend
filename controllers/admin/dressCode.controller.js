const DressCodeMaster = require("../../models/DressCodeMaster");
const messages = require('../../config/messages');
const dressCodeController = {};
const responseFormatter = require('../../utils/response-formatter');
const { statusCode } = require("../../config/common.config");
const formatter = new responseFormatter();

dressCodeController.addDressCode = async (req, res) => {
    try {
        const { name } = req?.body;


        const checkName = await DressCodeMaster.findOne({ name });

        if (checkName) {
            return res.send(formatter.formatResponse({}, 0, messages.dress_code_already_exist, false))
        }

        const category = await DressCodeMaster.create({
            name,
        });

        return res.send(formatter.formatResponse(category, statusCode.OK, messages.dress_code_add_success, true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
}

dressCodeController.getDressCodeList = async (req, res) => {
    try {
        let { page, limit, search = "" } = req.body;

        const match = {
            deleted_at: null,
        };

        if (search.trim() !== "") {
            match.name = { $regex: search.trim(), $options: "i" };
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
                    name: 1,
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

        const [dressCode, countResult] = await Promise.all([
            DressCodeMaster.aggregate(pipeline),
            DressCodeMaster.aggregate([
                { $match: match },
                { $count: "total" }
            ])
        ]);

        const total = countResult.length > 0 ? countResult[0].total : 0;

        const responseData = {
            dressCode,
            total,
        };

        if (enablePagination) {
            responseData.page = page;
            responseData.limit = limit;
            responseData.totalPages = Math.ceil(total / limit);
        }

        return res.send(formatter.formatResponse(responseData, statusCode.OK, "Dress code list fetched successfully", true));
    } catch (error) {
        console.error("Error in getDressCodeList:", error);
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
};

dressCodeController.updateDressCode = async (req, res) => {
    try {

        const { dress_code_id, name } = req?.body;

        const checkDressCode = await DressCodeMaster.findOne({ _id: dress_code_id })

        if (!checkDressCode) {
            return res.send(formatter.formatResponse({}, 0, messages.dress_code_not_fount, false))
        }

        const checkName = await DressCodeMaster.findOne({ name , _id: { $ne: dress_code_id }});

        if (checkName) {
            return res.send(formatter.formatResponse({}, 0, messages.dress_code_already_exist, false))
        }

        const dressCode = await DressCodeMaster.findOneAndUpdate({ _id: dress_code_id }, { name }, { new: true });

        return res.send(formatter.formatResponse(dressCode, statusCode.OK, messages.dress_code_update_success, true));

    } catch (error) {
        console.error("Error in updateDressCode:", error);
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
}

dressCodeController.deleteDressCode = async (req, res) => {
    try {

        const { dress_code_id } = req?.body;

        const checkDressCode = await DressCodeMaster.findOne({ _id: dress_code_id })

        if (!checkDressCode) {
            return res.send(formatter.formatResponse({}, 0, messages.dress_code_not_fount, false))
        }

        const dressCode = await DressCodeMaster.deleteOne({ _id: dress_code_id }, { new: true });

        return res.send(formatter.formatResponse(dressCode, statusCode.OK, messages.dress_code_already_exist, true));

    } catch (error) {
        console.error("Error in deleteDressCode:", error);
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
}

module.exports = dressCodeController;
