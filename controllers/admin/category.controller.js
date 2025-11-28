const CategoryMaster = require("../../models/CategoryMaster");
const messages = require('../../config/messages');
const categoryController = {};
const responseFormatter = require('../../utils/response-formatter');
const { statusCode } = require("../../config/common.config");
const formatter = new responseFormatter();

categoryController.addCatgeory = async (req, res) => {
    try {
        const { name } = req?.body;

        const img = req?.file?.filename;

        const checkName = await CategoryMaster.findOne({ name });

        if (checkName) {
            return res.send(formatter.formatResponse({}, 0, messages.category_already_exist, false))
        }

        const category = await CategoryMaster.create({
            name,
            img
        });

        return res.send(formatter.formatResponse(category, statusCode.OK, messages.category_add_success, true));

    } catch (error) {
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
}

categoryController.getCategoryList = async (req, res) => {
    try {
        let { search = "", page, limit } = req.body;

        const match = {
            deleted_at: null,
        };

        if (search.trim() !== "") {
            match.name = { $regex: search.trim(), $options: "i" };
        }

        // Optional pagination logic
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
                    img: { $concat: [global.APP_URL, "/public/category/", "$img"] },
                    created_at: 1,
                    updated_at: 1
                }
            },
            { $sort: { created_at: -1 } }
        ];

        // Add pagination stages if enabled
        if (enablePagination) {
            pipeline.push({ $skip: skip });
            pipeline.push({ $limit: limit });
        }

        const [categories, countResult] = await Promise.all([
            CategoryMaster.aggregate(pipeline),
            CategoryMaster.aggregate([
                { $match: match },
                { $count: "total" }
            ])
        ]);

        const total = countResult.length > 0 ? countResult[0].total : 0;

        const responseData = {
            categories,
            total,
        };

        // Add pagination metadata if pagination was enabled
        if (enablePagination) {
            responseData.page = page;
            responseData.limit = limit;
            responseData.totalPages = Math.ceil(total / limit);
        }

        return res.send(
            formatter.formatResponse(
                responseData,
                statusCode.OK,
                "Category list fetched successfully",
                true
            )
        );
    } catch (error) {
        console.error("Error in getCategoryList:", error);
        return res.send(
            formatter.formatResponse(
                {},
                statusCode.INTERNAL_SERVER_ERROR,
                error.message,
                false
            )
        );
    }
};


categoryController.updateCategory = async (req, res) => {
    try {

        const { category_id, name } = req?.body;

        const checkCategory = await CategoryMaster.findOne({ _id: category_id })

        if (!checkCategory) {
            return res.send(formatter.formatResponse({}, 0, messages.category_not_fount, false))
        }

        const img = req?.file?.filename || checkCategory?.img;

        const checkName = await CategoryMaster.findOne({ name, _id: { $ne: category_id } });

        if (checkName) {
            return res.send(formatter.formatResponse({}, 0, messages.category_already_exist, false))
        }

        const category = await CategoryMaster.findOneAndUpdate({ _id: category_id }, { name, img }, { new: true });

        return res.send(formatter.formatResponse(category, statusCode.OK, messages.category_update_success, true));

    } catch (error) {
        console.error("Error in updateCategory:", error);
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
}

categoryController.deleteCategory = async (req, res) => {
    try {

        const { category_id } = req?.body;

        const checkCategory = await CategoryMaster.findOne({ _id: category_id })

        if (!checkCategory) {
            return res.send(formatter.formatResponse({}, 0, messages.category_not_fount, false))
        }

        const category = await CategoryMaster.deleteOne({ _id: category_id }, { new: true });

        return res.send(formatter.formatResponse(category, statusCode.OK, messages.category_delete_success, true));

    } catch (error) {
        console.error("Error in deleteCategory:", error);
        return res.send(formatter.formatResponse({}, statusCode.INTERNAL_SERVER_ERROR, error.message, false));
    }
}

module.exports = categoryController;
