const messages = require('./messages');

const statusCode = {
    OK: 200,
    CREATED: 201,
    ACCEPTED: 202,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    METHOD_NOT_ALLOWED: 405,
    CONFLICT: 409,
    UNPROCESSABLE_ENTITY: 422,
    INTERNAL_SERVER_ERROR: 500,
    SERVICE_UNAVAILABLE: 503,
};

module.exports = {
    jwt: {
        secret: "WG00SXN1UUAXF6Nu5ujIDp7pOr752wAgj9cOOqsG4xAnni+TG6rLU0eP/wjwGU6YYW0=",
        token_expiry: 60 * 60 * 12
    },
    jwt_App: {
        secret: "WG00SXN1UUAXF6Nu5ujIDp7pOr752wAgj9cOOqsG4xAnni+TG6rLU0eP/wjwGU6YYW0=",
        token_expiry: 86400000 //1000 days in seconds   
    },
    errorCodes: {
        SUCCESS_CODE: "1",
        ERROR_CODE: "0",
        REQUEST_VALIDATION_FAILURE: "0",
        UNKNOWN_ERROR: "0",
        EVENT_FULLY_BOOKED: "3"
    },
    messages,
    statusCode,
    profileScore: 0,
    enagagement: 40,
    admin_id: '67062ecbb5371420dc63a65c',
    LDV_website: 'https://www.ladolcevitaentertainment.com',
    AUTO_APPROVE_DAY: 2,
    twilio: {
        // client credential
        account_sid: "",
        auth_token: "",
        messagingServiceSid: ""
    },
};