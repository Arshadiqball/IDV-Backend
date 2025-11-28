var firebase = require('firebase-admin');
var path = require('path');
var serviceAccount = require('./firebase_config.json');
firebase.initializeApp({
    credential: firebase.credential.cert(serviceAccount)
})
async function sendFirebaseNotification(device_token, title, body, data = {}, sound = "") {

    // var message = {
    //     token: device_token,
    //     // registration_ids: device_token, // Multiple tokens in an array
    //     notification: {
    //         title: title,
    //         body: body
    //     },
    //     data: data
    // };
    const message = {
        token: device_token,
        notification: {
            title: title,
            body: body
        },
        data: data,
        android: {
            notification: {
                sound: sound || 'default',
                channel_id: path.parse(sound).name || 'none',
            },
        },
        apns: {
            payload: {
                aps: {
                    sound: sound || 'default',
                },
            },
        },
    };
    try {
        var response = await firebase.messaging().send(message);
        console.log('notification response-->>>', response);
    } catch (error) {
        console.log('notification error-->>>', error);
    }

}

const MAX_BATCH_SIZE = 500;
const MAX_CONCURRENT_BATCHES = 10;

async function sendFirebaseNotificationToMultiple(device_tokens, title, body, data = {}, sound = "") {
    if (!Array.isArray(device_tokens) || device_tokens.length === 0) {
        console.log("No valid device tokens provided");
        return;
    }

    const chunks = [];
    for (let i = 0; i < device_tokens.length; i += MAX_BATCH_SIZE) {
        chunks.push(device_tokens.slice(i, i + MAX_BATCH_SIZE));
    }

    // Limit concurrency
    const results = [];
    for (let i = 0; i < chunks.length; i += MAX_CONCURRENT_BATCHES) {
        const currentChunks = chunks.slice(i, i + MAX_CONCURRENT_BATCHES);

        const batchPromises = currentChunks.map(tokens => {
            const message = {
                tokens,
                notification: {
                    title,
                    body
                },
                data,
                android: {
                    notification: {
                        sound: sound || 'default',
                        channel_id: path.parse(sound).name || 'default',
                    },
                },
                apns: {
                    payload: {
                        aps: {
                            sound: sound || 'default',
                        },
                    },
                },
            };

            return firebase.messaging().sendEachForMulticast(message);
        });

        // Await current batch of concurrent sends
        const batchResults = await Promise.allSettled(batchPromises);
        results.push(...batchResults);
    }

    // Log summary
    let totalSuccess = 0;
    let totalFailure = 0;

    results.forEach((res, idx) => {
        if (res.status === 'fulfilled') {
            totalSuccess += res.value.successCount;
            totalFailure += res.value.failureCount;
        } else {
            console.error(`Batch ${idx} failed:`, res.reason);
            totalFailure += MAX_BATCH_SIZE; // assume entire batch failed
        }
    });

    console.log(`Notifications sent: ${totalSuccess} successful, ${totalFailure} failed`);
}

module.exports = { sendFirebaseNotification, sendFirebaseNotificationToMultiple }