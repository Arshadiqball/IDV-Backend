const { faker } = require('@faker-js/faker');
const mongoose = require('mongoose');
const UserMaster = require('../models/UserMaster');

const occupations = [
    "66317b0f0c1ae6b32435b5a1",
    "66317b1d0c1ae6b32435b5a2",
    "66317b2c0c1ae6b32435b5a3",
];

const generateUser = (occupations = []) => {
    const gender = faker.person.sexType(); // 'male' or 'female'
    const firstName = faker.person.firstName(gender);
    const lastName = faker.person.lastName(gender);
    const email = faker.internet.email({ firstName, lastName });
    const country = faker.location.country();
    const phone = faker.phone.number('9#########');
    const lat = faker.location.latitude();
    const lng = faker.location.longitude();

    return {
        profile: faker.image.avatar(),
        user_name: firstName,
        last_name: lastName,
        company_name: faker.company.name(),
        email: email,
        country_code: '+91',
        ccode: 'IN',
        phone: phone,
        dob: faker.date.past({ years: 30, refDate: new Date(2000, 0, 1) }).toISOString().split('T')[0],
        country: country,
        nationality: country,
        instagram_handler: `@${faker.internet.username({ firstName, lastName })}`,
        followers: faker.number.int({ min: 100, max: 10000 }).toString(),
        referral_code: faker.string.alphanumeric(8),
        used_referral_code: null,
        number_of_venues: faker.number.int({ min: 1, max: 5 }).toString(),
        venue_location: faker.location.city(),
        occupation: faker.helpers.arrayElement(occupations),
        main_occupation: faker.helpers.arrayElement(occupations),
        is_instagram_access: faker.datatype.boolean(),
        event_open_for_Registration: faker.datatype.boolean().toString(),
        auto_select_member: faker.datatype.boolean().toString(),
        google_review_link: faker.internet.url(),
        location: {
            coordinates: [parseFloat(lng), parseFloat(lat)],
        },
        website: faker.internet.url(),
        what_we_offer: faker.helpers.arrayElements(
            ["DJ", "Live Music", "Cocktails", "Dance Floor", "Food Truck"],
            faker.number.int({ min: 1, max: 3 })
        ),
        description: faker.lorem.sentences(2),
        create_event: faker.datatype.boolean(),
        approve_member: faker.helpers.arrayElement(['LDV', 'venue & LDV', 'both']),
        password: 'Test@123', // Plaintext for seed; hash it in production
        origional_password: 'Test@123',
        user_type: faker.helpers.arrayElement(['member']),
        super_venue_id: null,
        is_admin_approved: faker.helpers.arrayElement(['pending', 'approved', 'decline', 'need_changes']),
        freeze: faker.datatype.boolean(),
        is_profile_score_update: faker.datatype.boolean(),
        is_favourite: faker.datatype.boolean(),
        is_on_chat: faker.datatype.boolean() ? 'true' : 'false',
        ucode: faker.string.alphanumeric(6),
        token: '',
        device_type: faker.helpers.arrayElement(['iOS', 'android']),
        device_token: faker.string.alphanumeric(24),
        created_at: new Date(),
        updated_at: new Date(),
        deleted_at: null,
        deleted_by: '',
        freeze_at: null,
        is_social_type: faker.helpers.arrayElement(['is_google', 'is_apple', '']),
        is_google: faker.datatype.boolean() ? '1' : '0',
        google_id: faker.string.uuid(),
        is_apple: faker.datatype.boolean() ? '1' : '0',
        apple_id: faker.string.uuid(),
        reason: null,
        freeze_reason: '',
        reject_reason: null,
        order: faker.number.int({ min: 100, max: 1000 }),
    };
};

const seedUsers = async () => {
    try {
        // Set Mongoose strictQuery option to true to suppress deprecation warning
        mongoose.set('strictQuery', true);

        // Use a more robust connection setup
        await mongoose.connect("mongodb+srv://leigh:ypo8fBH5QNzduKU@ldvstaging.0el71.mongodb.net/ldv_dev", {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            serverSelectionTimeoutMS: 10000, // Increase timeout
            socketTimeoutMS: 30000,
        });

        // Generate users, passing occupations array
        const users = Array.from({ length: 5000 }, () => generateUser(occupations));
        
        // Insert users into the database
        await UserMaster.insertMany(users);

        console.log("✅ 50 users inserted successfully");
    } catch (err) {
        console.error("❌ Error inserting users:", err);
    } finally {
        mongoose.disconnect();
    }
};

seedUsers();
