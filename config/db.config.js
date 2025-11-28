const mongoose = require('mongoose');
mongoose.set('strictQuery', true);
const cronFunction = require('../utils/cron')

mongoose.connect(process.env.DB_URL || "mongodb+srv://leigh:ypo8fBH5QNzduKU@ldvstaging.0el71.mongodb.net/ldv_dev")
  .then(() => {
    console.log('Mongo Connected!');
    cronFunction();
  })
  .catch(error => {
    console.log("error while connecting to mongo database...", error);
  });

module.exports = mongoose
