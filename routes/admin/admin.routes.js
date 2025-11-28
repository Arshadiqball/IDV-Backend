const adminCtrl = require('../../controllers/admin/admin.controller');
const config = require('../../config/common.config');
const express = require('express');
const multer = require('multer');
const ResponseFormatter = require('../../utils/response-formatter')
const adminValidation = require('../../validations/admin/admin.validation');
const routeMiddlewares = require('../routeMiddlewares');
const userHomeController = require('../../controllers/user/userHome.controller');
const userHomeValidation = require('../../validations/user/userHomeValidation');
const router = express.Router();

const multerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname == 'document') {
            if (!fs.existsSync('public/document')) {
                fs.mkdirSync('public/document');
            }

            cb(null, "public/document");
        }
    },
    filename: (req, file, cb) => {
        const ext = file.mimetype.split("/")[1];
        const randomNum = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
        cb(null, `img_${Date.now()}${randomNum}.${ext}`);
    },
});

const upload = multer({ storage: multerStorage });

router.post(
    "/login",
    upload.none(),
    routeMiddlewares.validateRequest(adminValidation.loginSchema),
    adminCtrl.login
);

router.post('/forgotPassword',
    upload.none(),
    routeMiddlewares.validateRequest(adminValidation.forgotPasswordSchema),
    adminCtrl.forgotPassword
);
router.post('/verifyOTP',
    upload.none(),
    routeMiddlewares.validateRequest(adminValidation.verifyOTPSchema),
    adminCtrl.verifyOTP
);
router.post('/resetPassword',
    upload.none(),
    routeMiddlewares.validateRequest(adminValidation.resetPasswordSchema),
    adminCtrl.resetPassword
);
router.post('/countData',
    upload.none(),
    routeMiddlewares.adminAuth,
    adminCtrl.countData
);
router.post('/refreshToken',
    upload.none(),
    routeMiddlewares.validateRequest(adminValidation.adminIdSchema),
    adminCtrl.refreshToken
);


router.post('/addOccupation',
    upload.none(),
    routeMiddlewares.validateRequest(adminValidation.addOccupationSchema),
    adminCtrl.addOccupation
);
router.post('/updateOccupation',
    upload.none(),
    routeMiddlewares.validateRequest(adminValidation.updateOccupationSchema),
    adminCtrl.updateOccupation
);
router.post('/deleteOccupation',
    upload.none(),
    routeMiddlewares.validateRequest(adminValidation.deleteOccupationSchema),
    adminCtrl.deleteOccupation
);
router.post('/occupationList',
    upload.none(),
    routeMiddlewares.validateRequest(adminValidation.mainOccupationIdSchema),
    adminCtrl.occupationList
);

router.post('/occupationNameList',
    upload.none(),
    adminCtrl.occupationNameList
);

router.post('/AdminNotificationList',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(adminValidation.AdminNotificationListSchema),
    adminCtrl.AdminNotificationList
);
router.post('/noShowMembers',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(adminValidation.AdminNotificationListSchema),
    adminCtrl.noShowMembers
);

router.post('/adminSessionClose',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(adminValidation.AdminSessionCloseSchema),
    adminCtrl.adminSessionClose);

router.post('/accessDashboad',
    upload.none(),
    routeMiddlewares.adminAuth,
    adminCtrl.accessDashboad
);

router.post(
    "/getDashboardMetrics",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.getDashboardMetricsSchema),
    routeMiddlewares.adminAuth,
    userHomeController.getDashboardMetrics
)

router.post(
    "/getCompletedEvents",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.getCompletedEventsSchema),
    routeMiddlewares.adminAuth,
    userHomeController.getCompletedEvents
)

router.post(
    "/getGuestsByEventId",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.getGuestsByEventIdSchema),
    routeMiddlewares.adminAuth,
    userHomeController.getGuestsByEventId

)

router.post(
    "/getGloblereachList",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.getDashboardMetricsSchema),
    routeMiddlewares.adminAuth,
    userHomeController.getGloblereachList
)

router.post(
    "/getImposterProfileList",
    upload.none(),
    routeMiddlewares.validateRequest(userHomeValidation.getDashboardMetricsSchema),
    routeMiddlewares.adminAuth,
    userHomeController.getImposterProfileList
)

module.exports = router