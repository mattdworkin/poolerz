import { isId, readBody } from "../validation";
import { auth } from "@/auth";
import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/db";

const dbName = "poolerz";
const USER_CARPOOL_COLLECTION = "user-carpool-data";
const CARPOOLS_COLLECTION = "carpools";

export async function POST(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }
        const body = await readBody(request);
        const { carpoolId, userId } = body;

        if (!isId(carpoolId) || !isId(userId)) {
            console.error("Missing carpoolId or userId");
            return NextResponse.json(
                { error: "Missing carpoolId or userId" },
                { status: 400 }
            );
        }

        if (userId !== session.user.id) {
            return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        const client = await clientPromise;
        const db = client.db(dbName);

        //  get the user's current carpool data
        const userCarpoolDb = db.collection(USER_CARPOOL_COLLECTION);
        const existingUser = await userCarpoolDb.findOne({ userId: userId });

        if (!existingUser) {
            return NextResponse.json(
                { error: "User not found" },
                { status: 404 }
            );
        }

        // filter out the carpool to leave
        const updatedCarpools = existingUser.userData.carpools.filter(
            (carpool: Carpool) => carpool.carpoolId !== carpoolId
        );

        // update user-carpool-data
        const userCarpoolResult = await userCarpoolDb.updateOne(
            { userId: userId },
            { 
                $set: { 
                    "userData.carpools": updatedCarpools
                }
            }
        );

        // update the carpool's members list
        const carpoolDb = db.collection(CARPOOLS_COLLECTION);
        const existingCarpool = await carpoolDb.findOne({ carpoolID: carpoolId });

        if (!existingCarpool) {
            return NextResponse.json(
                { error: "Carpool not found" },
                { status: 404 }
            );
        }

        // filter out the leaving user
        const updatedMembers = existingCarpool.createCarpoolData.carpoolMembers.filter(
            (memberId: string) => memberId !== userId
        );

        // update carpool members
        const carpoolResult = await carpoolDb.updateOne(
            { carpoolID: carpoolId },
            { 
                $set: { 
                    "createCarpoolData.carpoolMembers": updatedMembers
                }
            }
        );

        if (userCarpoolResult.modifiedCount === 0 && carpoolResult.modifiedCount === 0) {
            return NextResponse.json(
                { error: "No documents were modified" },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { 
                success: true, 
                message: "Successfully left carpool",
                userCarpoolResult,
                carpoolResult
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("Failed to leave carpool:", error);
        return NextResponse.json(
            { error: "Failed to leave carpool" },
            { status: 500 }
        );
    }
} 