import clientPromise from "@/lib/db";

// db information
const dbName = "poolerz";
const collectionName = "carpools";

// POST (create carpool data)
async function postCreateCarpoolData(carpoolId: string, createCarpoolData: CreateCarpoolData) {
    try {
        // make db connection
        const client = await clientPromise;
        const db = client.db(dbName);
        const collection = db.collection(collectionName);

        await collection.insertOne({ carpoolID: carpoolId, createCarpoolData });
        return { success: true };
    } catch (error) {
        console.error("Failed to POST create carpool data", error);
        throw error;
    }
}

// GET (CreateCarpoolData)
async function getCreateCarpoolData(query: Record<string, string>) {
    try {
        const client = await clientPromise;
        const db = client.db(dbName);
        const collection = db.collection(collectionName);

        const createCarpoolData = await collection.find(query).toArray();

        if (!createCarpoolData || createCarpoolData.length == 0) {
            return null;
        } else {
            return createCarpoolData;
        }
    } catch (error) {
        console.error("Failed to GET user form data", error);
        throw error;
    }
}

export {postCreateCarpoolData, getCreateCarpoolData};