const config = require("../config/common.config");
const responseFormatter = function () {
    /**
     * Format response to send unique response and message
     *
     * @param success
     * @param message
     * @param result
     * @returns {{success: *, message: *, result: *}}
     */
    this.formatResponse = function (data, code, messageCode, result, extraData = {}) {
        var errorMsg = config.messages[messageCode];
        if (!errorMsg) {
            errorMsg = messageCode;
        }

        var response = {
            data: data,
            ResponseCode: code,
            ResponseMsg: errorMsg,
            Result: result
        };
        if (extraData) {
            response = Object.assign(response, extraData);
        }
        return response;
    };
};
module.exports = responseFormatter;