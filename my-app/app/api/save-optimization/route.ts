import { isId, isObject, readBody } from "../validation";
import { NextResponse } from "next/server";
import clientPromise from "@/lib/db";
import { auth } from "@/auth";

interface Driver {
    name?: string;
    userId?: string;
}

interface OptimizationPayload {
    carpools?: { driverSchedule?: Record<string, string | Driver> }[];
}

// The request body is already detached from the client and JSON-serializable.
function sanitizeResults(results: OptimizationPayload) {
    if (Array.isArray(results.carpools)) {
        for (const carpool of results.carpools) {
            const schedule = carpool?.driverSchedule;
            if (!schedule) continue;
            for (const [day, driver] of Object.entries(schedule)) {
                if (driver && typeof driver === "object") {
                    schedule[day] = driver.name || driver.userId || JSON.stringify(driver);
                }
            }
        }
    }
    return results;
}

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        const { carpoolId, results } = await readBody(req);

        if (!isId(carpoolId) || !isObject(results)) {
            return NextResponse.json(
                { error: "Invalid carpoolId or results" },
                { status: 400 }
            );
        }

        const sanitizedResults = sanitizeResults(results);
        
        const client = await clientPromise;
        const db = client.db();
        
        const carpoolCollection = db.collection("carpools");

        const carpool = await carpoolCollection.findOne({ 
            $or: [
                { carpoolID: carpoolId },
                { carpoolId: carpoolId },
                { "createCarpoolData.carpoolId": carpoolId }
            ]
        });

        if (!carpool) {
            return NextResponse.json(
                { error: "Carpool not found" },
                { status: 404 }
            );
        }
        
        const createdBy = carpool.createCarpoolData?.createdBy || 
                          carpool.createdBy || 
                          carpool.createCarpoolData?.ownerId ||
                          carpool.ownerId ||
                          carpool.userId ||
                          carpool.createCarpoolData?.userId ||
                          carpool.creatorId ||
                          carpool.createCarpoolData?.creatorId ||
                          (carpool.createCarpoolData && carpool.createCarpoolData.createCarpoolData?.createdBy);
        
        if (createdBy !== session.user.id) {
            return NextResponse.json(
                { error: "Only the carpool owner can save optimization results" },
                { status: 403 }
            );
        }

        const optimizationCollection = db.collection("optimizationResults");
        const existingResults = await optimizationCollection.findOne({ carpoolId });

        if (existingResults) {
            await optimizationCollection.updateOne(
                { carpoolId },
                {
                    $set: {
                        results: sanitizedResults,
                        updatedAt: new Date(),
                    },
                }
            );
        } else {
            await optimizationCollection.insertOne({
                carpoolId,
                results: sanitizedResults,
                createdBy: session.user.id,
                createdAt: new Date(),
                updatedAt: new Date(),
            });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error in save-optimization API:", error);
        return NextResponse.json(
            { error: "Failed to save optimization results" },
            { status: 500 }
        );
    }
}
