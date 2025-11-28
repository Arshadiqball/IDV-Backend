const config = require('../config/common.config');
const ResponseFormatter = require('../utils/response-formatter');
const formatter = new ResponseFormatter();
const jwt = require('jsonwebtoken');
const VersionMaster = require('../models/VersionMaster');
const UserMaster = require('../models/UserMaster');
const AdminMaster = require('../models/AdminMaster');


var routeMiddlewares = {
    validateRequest: function (requestSchema) {
        return (req, res, next) => {
            req.user_Ip = req.socket.remoteAddress;
            const validations = ['headers', 'params', 'query', 'body']
                .map(key => {
                    const schema = requestSchema[key];
                    const value = req[key];
                    if (schema) {
                        const { error } = schema.validate(value);
                        if (error) {
                            const { details } = error;
                            const message = details.map(i => i.message).join(',')

                            var finalRes = formatter.formatResponse({}, 0, message, false);
                            return res.status(200).send(finalRes);
                        }
                        else {
                            next();
                        }
                    }
                });

        };
    },
    authorize: async function (req, res, next) {
        try {
            req.user_Ip = req.socket.remoteAddress;
            let token;
            let errorCode = "unknown_error";
            if (req.headers.authorization) {
                if (typeof req.headers.authorization !== 'string' || req.headers.authorization.indexOf('Bearer ') === -1) {
                    errorCode = "incorrect_token";
                } else {
                    token = req.headers.authorization.split(' ')[1];
                }
            } else if (req.headers && req.headers.token) {
                token = req.headers.token;
            } else {
                errorCode = "incorrect_token";
            }

            if (!token && errorCode) {
                var finalRes = formatter.formatResponse({}, 9, config.messages[errorCode], false);
                return res.send(finalRes);
            }


            jwt.verify(token, config.jwt_App.secret, async (err, decoded) => {
                if (err) {
                    if (err.name == "TokenExpiredError") {
                        errorCode = "token_expired";
                        return res.send(formatter.formatResponse({}, 6, config.messages[errorCode], false));
                    } else {
                        errorCode = "incorrect_token";
                        return res.send(formatter.formatResponse({}, 9, config.messages[errorCode], false));
                    }
                }
                const user = await UserMaster.findOne({ _id: decoded.user_id });
                if (user && user.deleted_at != null) {
                    return res.send(formatter.formatResponse({}, 9, 'deleted_user', false))
                }
                else if (user && user.freeze == true) {
                    return res.send(formatter.formatResponse({}, 9, 'freeze_user', false))
                }
                if (!user || user == null) {
                    console.error("authorize failure - ");
                    var finalRes = formatter.formatResponse({}, 9, config.messages["incorrect_token"], false);
                    return res.send(finalRes);
                }
                req.user = user;
                return next();
            });
        } catch (errorCode) {
            console.error("authorize failure - ", errorCode);
            var finalRes = formatter.formatResponse({}, 9, config.messages[errorCode], false);
            return res.send(finalRes);
        }
    },
    adminAuth: async function (req, res, next) {
        try {
            req.user_Ip = req.socket.remoteAddress;
            let token;
            let errorCode = "unknown_error";
            if (req.headers.authorization) {
                if (typeof req.headers.authorization !== 'string' || req.headers.authorization.indexOf('Bearer ') === -1) {
                    errorCode = "incorrect_token";
                } else {
                    token = req.headers.authorization.split(' ')[1];
                }
            } else if (req.headers && req.headers.token) {
                token = req.headers.token;
            } else {
                errorCode = "incorrect_token";
            }

            if (!token && errorCode) {
                var finalRes = formatter.formatResponse({}, 9, config.messages[errorCode], false);
                return res.send(finalRes);
            }


            jwt.verify(token, config.jwt.secret, async (err, decoded) => {
                if (err) {
                    if (err.name == "TokenExpiredError") {
                        errorCode = "token_expired";
                        return res.send(formatter.formatResponse({}, 6, config.messages[errorCode], false));
                    } else {
                        errorCode = "incorrect_token";
                        return res.send(formatter.formatResponse({}, 9, config.messages[errorCode], false));
                    }
                }
                const admin = await AdminMaster.findOne({ _id: decoded.admin_id });
                if (admin == null) {
                    console.error("authorize failure - ");
                    var finalRes = formatter.formatResponse({}, 9, config.messages["incorrect_token"], false);
                    return res.send(finalRes);
                }
                req.user = admin;
                return next();
            });
        } catch (errorCode) {
            console.error("authorize failure - ", errorCode);
            var finalRes = formatter.formatResponse({}, 9, config.messages[errorCode], false);
            return res.send(finalRes);
        }
    },
    checkVersion: async function (req, res, next) {
        let device_version = req.headers.versioncode ?? 3;
        let device_type = req.headers.devicetype ?? "android";
        let current_version = await VersionMaster.findOne({ device_type: device_type }).exec();
        if (current_version.version_code > device_version) {
            var finalRes = formatter.formatResponse({}, 26, config.messages["update_app_message"], false);
            return res.send(finalRes);
        } else {
            return next();
        }
    }
};

module.exports = routeMiddlewares;