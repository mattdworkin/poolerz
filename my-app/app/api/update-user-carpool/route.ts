import { isId, isObject, readBody } from "../validation";
import { auth } from "@/auth";
import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/db";

const dbName = "poolerz";
const collectionName = "user-carpool-data";

export async function POST(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }
        const body = await readBody(request);
        const { userId, carpoolId, carpoolData, userLocation } = body;

        if (!isId(userId) || !isId(carpoolId) || !isObject(carpoolData) || carpoolData.carpoolId !== carpoolId) {
            return NextResponse.json(
                { error: "Missing userId, carpoolId, or carpoolData" },
                { status: 400 }
            );
        }

        if (userId !== session.user.id) {
            return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        const client = await clientPromise;
        const db = client.db(dbName);
        const collection = db.collection(collectionName);

        const existingUser = await collection.findOne({ userId: userId });

        if (!existingUser) {
            return NextResponse.json(
                { error: "User not found" },
                { status: 404 }
            );
        }

        const existingCarpools = existingUser.userData.carpools || [];

        const carpoolIndex = existingCarpools.findIndex(
            (carpool: Carpool) => carpool.carpoolId === carpoolId
        );

        if (carpoolIndex === -1) {
            return NextResponse.json(
                { error: "Carpool not found in user's data" },
                { status: 404 }
            );
        }

        existingCarpools[carpoolIndex] = carpoolData;

        const updateObj: Record<string, unknown> = {
            "userData.carpools": existingCarpools
        };

        if (userLocation) {
            updateObj["userData.userLocation"] = userLocation;
        }

        await collection.updateOne(
            { userId: userId },
            { $set: updateObj }
        );

        return NextResponse.json(
            { success: true, message: "User carpool data updated successfully" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Failed to update user carpool data", error);
        return NextResponse.json(
            { error: "Failed to update user carpool data" },
            { status: 500 }
        );
    }
} 