import mongoose from "mongoose";
import { logger } from "../utils";

const connectDB = async () => {
    try {
        const mongoURI = process.env.MONGODB_URI
        if (!mongoURI) {
            throw new Error("Invalid MongoDB URI !")
        }
        const conn = await mongoose.connect(mongoURI);
        logger.info(`DB connected to: ${conn.connection.host}`);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error(`MongoDB connection failed: ${message}`);
    }
}

export default connectDB;