import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;

async function updateDB() {
    try {
        await mongoose.connect(MONGO_URI);
        const db = mongoose.connection.db;
        const result = await db.collection("students").updateMany(
            { projectStatus: "not started" },
            { $set: { projectStatus: "Joined" } }
        );
        console.log(`Updated ${result.modifiedCount} documents from "not started" to "Joined".`);
    } catch (e) {
        console.error(e);
    } finally {
        mongoose.disconnect();
    }
}
updateDB();
