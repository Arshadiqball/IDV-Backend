const userHomeCtrl = require('../../controllers/user/userHome.controller');
const express = require('express');
const userHomeValidation = require('../../validations/user/userHomeValidation');
const routeMiddlewares = require('../routeMiddlewares');
const multer = require('multer');
const fs = require('fs');
const publicPath = basedir + "/public/";
const { checkVersion } = require('../routeMiddlewares');


const multerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname == 'images') {
            if (!fs.existsSync('public/profile')) {
                fs.mkdirSync('public/profile');
            }
            cb(null, "public/profile");
        }

    },
    filename: (req, file, cb) => {
        const ext = file.mimetype.split("/")[1];
        const unique = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
        cb(null, `img_${Date.now()}${unique}.${ext}`);
    },
});

const upload = multer({ storage: multerStorage });


const router = express.Router();

router.use(checkVersion);

router.post(
    "/home",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.homeSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.home
);

router.post(
    "/signMeUp",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.signMeUpSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.signMeUp
);

router.post(
    "/unRegisterEvent",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.unRegisterEventSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.unRegisterEvent
);

router.post(
    "/eventFullTemplate",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.eventFullTemplateSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.eventFullTemplate
);

router.post(
    "/inboxList",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.inboxListSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.inboxList
);
router.post(
    "/unReadCount",
    upload.none(),
    routeMiddlewares.authorize,
    userHomeCtrl.unReadCount
);
router.post(
    "/readInbox",
    upload.none(),
    routeMiddlewares.authorize,
    userHomeCtrl.readInbox
);

router.post(
    "/addReview",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.addReviewSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.addReview
);

router.post(
    "/showReviewTemplate",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.showReviewTemplateSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.showReviewTemplate
);

router.post(
    "/invitesList",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.invitesListSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.invitesList
);

router.post(
    "/cancelInvitation",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.cancelInvitationSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.cancelInvitation
);

router.post(
    "/inviteDetails",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.inviteDetailsSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.inviteDetails
);

router.post(
    "/getAllOffer",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.getAllOfferSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.getAllOffer
);

router.post(
    "/customTemplate",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.customTemplateSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.customTemplate
);
router.post(
    "/cancelEventTemplate",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.cancelEventTemplateSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.cancelEventTemplate
);

router.post('/eventReminderData',
    routeMiddlewares.validateRequest(userHomeValidation.cancelEventTemplateSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.eventReminderData
);

router.post(
    "/notifyRejectedData",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.notifyRejectedDataSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.notifyRejectedData
);

router.post(
    "/unReadChatCount",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.unReadChatCountSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.unReadChatCount
);
router.post(
    "/readChat",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.readChatSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.readChat
);
router.post(
    "/openNotification",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.openNotificationSchema),
    routeMiddlewares.authorize,
    userHomeCtrl.openNotification
);

module.exports = router;