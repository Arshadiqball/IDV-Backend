const mongoose = require('mongoose');
const { faker } = require('@faker-js/faker');
const EventMaster = require('../models/EventMaster');

// Ensure the strictQuery warning is suppressed
mongoose.set('strictQuery', true);

// Sample data for seeding events
const generateEvent = () => {
    const startDate = new Date(new Date().getTime() + (20 * 60 * 60 * 1000));
    const endDate = new Date(startDate.getTime() + (2 * 60 * 60 * 1000)); // +2 hours
    return {
        venue_id: mongoose.Types.ObjectId(), // Use an actual ObjectId or reference for the venue_id
        event_name: faker.lorem.words(3), // Event name (3 random words)
        event_date: startDate, 
        start_time: startDate, 
        end_time:endDate, 
        event_location: faker.location.city(), // Random city
        location: {
            coordinates: [faker.location.longitude(), faker.location.latitude()] // Use faker.location methods instead of deprecated faker.address methods
        },
        // reoccurrence: faker.helpers.arrayElement(['None', 'Daily', 'Weekly', 'Monthly']), // Random reoccurrence type
        // is_selected_date: faker.datatype.boolean().toString(), // True/False as string for selected date
        number_of_guest: faker.number.int({ min: 10, max: 500 }), // Corrected method for random number
        status: faker.helpers.arrayElement(['publish']), // Ensure valid status
    };
};

const seedEvents = async () => {
    try {
        // Connect to MongoDB (make sure you're connected before inserting)
        await mongoose.connect("mongodb+srv://leigh:APgsarb5BiRZ2uSU@ldvstaging.0el71.mongodb.net/ldv_dev", {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            serverSelectionTimeoutMS: 10000, //Increase timeout
            socketTimeoutMS: 30000,
        });

        // Generate and insert 10 events
        const events = Array.from({ length: 1000 }, generateEvent);
        await EventMaster.insertMany(events);
        console.log("✅ 10 events inserted successfully");
    } catch (err) {
        console.error("❌ Error inserting events:", err);
    } finally {
        mongoose.disconnect();
    }
};

// Run the seeder
seedEvents();
