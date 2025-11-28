const express = require('express');
const multer = require('multer');
const routeMiddlewares = require('../routeMiddlewares');
const categoryCtrl = require("../../controllers/admin/category.controller");
const router = express.Router();
const categorVallidation = require("../../validations/admin/category.validation")
const fs = require('fs');

const multerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname == 'img') {
            if (!fs.existsSync('public/category')) {
                fs.mkdirSync('public/category');
            }

            cb(null, "public/category");
        }
    },
    filename: (req, file, cb) => {
        const ext = file.mimetype.split("/")[1];
        const randomNum = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
        cb(null, `img_${Date.now()}${randomNum}.${ext}`);
    },
});

const upload = multer({ storage: multerStorage });

router.post('/addCategory',
    upload.single("img"),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(categorVallidation.addCatgeorySchema),
    categoryCtrl.addCatgeory
);

router.post("/getCategoryList",
    upload.single("img"),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(categorVallidation.getCategoryListSchema),
    categoryCtrl.getCategoryList
)

router.post("/updateCategory",
    upload.single("img"),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(categorVallidation.updateCategorySchema),
    categoryCtrl.updateCategory
)

router.post("/deleteCategory",
    routeMiddlewares.adminAuth,
    upload.none(),
    routeMiddlewares.validateRequest(categorVallidation.deleteCategorySchema),
    categoryCtrl.deleteCategory
)

module.exports = router