const userCtrl = require('../../controllers/user/user.controller');
const config = require('../../config/common.config');
const express = require('express');
const ResponseFormatter = require('../../utils/response-formatter');
const userValidation = require('../../validations/user/userValidations');
const routeMiddlewares = require('../routeMiddlewares');
const multer = require('multer');
const fs = require('fs');
const publicPath = basedir + "/public/";
const { checkVersion } = require('../routeMiddlewares');
const userHomeValidation = require('../../validations/user/userHomeValidation');
const userHomeController = require('../../controllers/user/userHome.controller');
const categoryCtrl = require('../../controllers/admin/category.controller');
const venueController = require('../../controllers/admin/venue.controller');
const venueValidation = require('../../validations/admin/venue.validations');
const dressCodeCtrl = require('../../controllers/admin/dressCode.controller');
const dressCodeVallidation = require('../../validations/admin/dressCode.validation');

//Configuration for Multer
const multerStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname == 'images' || file.fieldname == 'profile') {
      if (!fs.existsSync('public/profile')) {
        fs.mkdirSync('public/profile');
      }
      cb(null, "public/profile");
    } else if (file.fieldname == 'chat_img') {
      if (!fs.existsSync('public/chat_img')) {
        fs.mkdirSync('public/chat_img');
      }
      cb(null, "public/chat_img");
    }
  },
  filename: (req, file, cb) => {
    const ext = file.mimetype.split("/")[1];
    const unique = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
    cb(null, `img_${Date.now()}${unique}.${ext}`);
  },
});

const upload = multer({ storage: multerStorage });


const formatter = new ResponseFormatter();
const router = express.Router();

router.post(
  "/addDummyGuest",
  userCtrl.addDummyGuest
);

router.post(
  "/setChatMedia",
  upload.single('chat_img'),
  routeMiddlewares.validateRequest(userValidation.setChatMediaSchema),
  userCtrl.setChatMedia
);

router.post(
  "/getDashboardMetrics",
  upload.none(),
  routeMiddlewares.validateRequest(userHomeValidation.getDashboardMetricsSchema),
  routeMiddlewares.authorize,
  userHomeController.getDashboardMetrics
)

router.post(
  "/getCompletedEvents",
  upload.none(),
  routeMiddlewares.validateRequest(userHomeValidation.getCompletedEventsSchema),
  routeMiddlewares.authorize,
  userHomeController.getCompletedEvents
)

router.post(
  "/getGuestsByEventId",
  upload.none(),
  routeMiddlewares.validateRequest(userHomeValidation.getGuestsByEventIdSchema),
  routeMiddlewares.authorize,
  userHomeController.getGuestsByEventId

)

router.post(
  "/getGloblereachList",
  upload.none(),
  routeMiddlewares.validateRequest(userHomeValidation.getDashboardMetricsSchema),
  routeMiddlewares.authorize,
  userHomeController.getGloblereachList
)

router.post(
  "/getImposterProfileList",
  upload.none(),
  routeMiddlewares.validateRequest(userHomeValidation.getDashboardMetricsSchema),
  routeMiddlewares.authorize,
  userHomeController.getImposterProfileList
)

router.post(
  '/getExportData',
  upload.none(),
  routeMiddlewares.validateRequest(userHomeValidation.getDashboardMetricsSchema),
  routeMiddlewares.authorize,
  userHomeController.getExportData
)

router.post(
  "/dashboardLogin",
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.loginUserSchema),
  userCtrl.login
);

router.post(
  '/blockedMemberListByVenue',
  routeMiddlewares.authorize,
  routeMiddlewares.validateRequest(venueValidation.blockedMemberListByVenueSchema),
  venueController.blockedMemberListByVenue
);

router.use(checkVersion);

router.post(
  "/getDropdownData",
  upload.none(),
  userCtrl.getDropdownData
);
router.post(
  "/refreshToken",
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.refreshTokenSchema),
  userCtrl.refreshToken
);
router.post(
  "/sendOTP",
  upload.none(),
  routeMiddlewares.checkVersion,
  routeMiddlewares.validateRequest(userValidation.sendOTPSchema),
  userCtrl.sendOTP
);
router.post(
  "/verifySignupOtp",
  upload.none(),
  routeMiddlewares.checkVersion,
  routeMiddlewares.validateRequest(userValidation.verifySignupOtpSchema),
  userCtrl.verifySignupOtp
);

router.post('/isRegister',
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.isRegisterSchema),
  userCtrl.isRegister
);

router.post(
  "/signup",
  upload.any(),
  routeMiddlewares.validateRequest(userValidation.signupSchema),
  userCtrl.signup
);

router.post(
  "/updateUserDetails",
  upload.any(),
  routeMiddlewares.validateRequest(userValidation.updateUserDetailsSchema),
  userCtrl.updateUserDetails
);

router.post(
  '/forgotPassword',
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.forgotPasswordSchema),
  userCtrl.forgotPassword
);
router.post(
  '/verifyOTP',
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.verifyOTPSchema),
  userCtrl.verifyOTP
);
router.post(
  '/resetPassword',
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.resetPasswordSchema),
  userCtrl.resetPassword
);

router.post(
  "/login",
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.loginUserSchema),
  userCtrl.login
);

router.post(
  "/logOut",
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.logoutSchema),
  routeMiddlewares.authorize,
  userCtrl.logOut
);

router.post(
  "/deleteAccount",
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.deleteAccountSchema),
  routeMiddlewares.authorize,
  userCtrl.deleteAccount
);

router.post(
  "/changePassword",
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.changePasswordSchema),
  routeMiddlewares.authorize,
  userCtrl.changePassword
);

router.post(
  "/contactUs",
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.contactUsSchema),
  userCtrl.contactUs
);

router.post(
  "/updateProfile",
  upload.any(),
  routeMiddlewares.validateRequest(userValidation.updateProfileSchema),
  userCtrl.updateProfile
);

router.post(
  "/userDetails",
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.userDetailsSchema),
  userCtrl.userDetails
);

router.post(
  "/updateGeneralAlert",
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.userDetailsSchema),
  userCtrl.updateGeneralAlert
);

router.post(
  "/restoreUserAccount",
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.restoreUserAccountSchema),
  userCtrl.restoreUserAccount
);

router.post(
  "/updateIsConsiderNew",
  upload.none(),
  routeMiddlewares.validateRequest(userValidation.updateIsConsiderNewSchema),
  userCtrl.updateIsConsiderNew
);

router.post(
  "/getCategoryList",
  upload.none(),
  categoryCtrl.getCategoryList
)
router.post("/getDressCodeList",
    routeMiddlewares.validateRequest(dressCodeVallidation.getDressCodeListSchema),
    dressCodeCtrl.getDressCodeList
)
module.exports = router;