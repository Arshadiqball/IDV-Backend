const fs = require('fs');
const path = require('path');

function loadSystemPrompt(name) {
    const filePath = path.join(__dirname, '../ai.prompt.txt');

    if (fs.existsSync(filePath)) {
        const readFile = fs.readFileSync(filePath, 'utf8');

        const prompt = readFile.replace(/{{your_name}}/g, name);
        return prompt;
    }
    return '';
}

module.exports = loadSystemPrompt;
