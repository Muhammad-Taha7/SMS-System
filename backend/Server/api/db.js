import mongoose from "mongoose";
import dns from "dns";

export const ConnectionDB = async () => {
    try {
        const connection = await mongoose.connect(process.env.MONGO_URL, {
            serverSelectionTimeoutMS: 5000,
            family: 4 // Force IPv4
        });
        console.log(`MongoDB is connected`);
    } catch (error) {
        console.error(`MongoDB connection error: ${error.message}`);
        process.exit(1);
    }
}
