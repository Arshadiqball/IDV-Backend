const crypto = require('crypto');

const encryptDecrypt = (action, string) => {
    let output = false;
    const encryptMethod = 'aes-256-cbc';
    const secretKey = process.env.ENC_SECRET_KEY;
    const secretIv = process.env.ENC_SECRET_IV;

    const key = crypto.createHash('sha256').update(secretKey).digest('base64').substr(0, 32);

    const iv = crypto.createHash('sha256').update(secretIv).digest('base64').substr(0, 16);

    if (action == 'encrypt') {
        const cipher = crypto.createCipheriv(encryptMethod, key, iv);
        let encrypted = cipher.update(string, 'utf8', 'base64');
        encrypted += cipher.final('base64');
        output = encrypted;
    } else if (action == 'decrypt') {
        const decipher = crypto.createDecipheriv(encryptMethod, key, iv);
        let decrypted = decipher.update(string, 'base64', 'utf8');
        decrypted += decipher.final('utf8');
        output = decrypted;
    }

    if (!output) {
        output = string;
    }
    return output;
}

// let abc = encryptDecrypt('encrypt', 'AC28ac94c9817789a0255d19a45b492079')
// let abc = encryptDecrypt('decrypt', 'Gzv+CjL5dk1GW8KJqqZ3J4kd9v6l7IDYIyMI0KW+P7YlLk1wMF1gC+ZnTsD3dQwW')
// console.log("🚀 ~ abc:", abc)

module.exports = encryptDecrypt