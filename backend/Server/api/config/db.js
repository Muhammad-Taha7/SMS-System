import mongoose from "mongoose";
import dns from "dns";

export const ConnectionDB = async () => {
    try {
        // Use Google DNS servers to resolve the SRV records, which fixes 'querySrv ECONNREFUSED'
        // caused by some local ISP DNS servers blocking SRV queries.
        dns.setServers(['8.8.8.8', '8.8.4.4']);
        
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
