
const stringUtils = {

    // Function to sanatize string
    escapeRegex:(string) => {
        return string.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
    } 
}

module.exports = stringUtils

