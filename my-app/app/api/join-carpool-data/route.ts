import { isId, readBody } from "../validation";
import { auth } from "@/auth";
import clientPromise from "@/lib/db";
import { postUserCarpoolData, getUserCarpoolData } from "@/lib/join-carpool-data";

// POST
export async function POST(request: Request) {
    // check if authenticated
    const session = await auth();
    if (!session?.user?.id) {
        return new Response(JSON.stringify({ error: "Not authenticated" }), {
            status: 401,
        });
    }
    try {
        const { joinCarpoolData } = await readBody(request);
        const { userId, joinData } = joinCarpoolData ?? {};
        const carpoolId = joinData?.carpools?.[0]?.carpoolId;
        if (!isId(userId) || !isId(carpoolId) ||
            !Array.isArray(joinData.carpools) || joinData.carpools.length !== 1) {
            return Response.json({ error: "Invalid data" }, { status: 400 });
        }
        if (userId !== session.user.id) {
            return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        // A join may only add the authenticated member, never replace pool settings.
        const client = await clientPromise;
        const pool = await client.db("poolerz").collection("carpools").updateOne(
            { carpoolID: carpoolId, "createCarpoolData.isClosed": { $ne: true } },
            { $addToSet: { "createCarpoolData.carpoolMembers": userId } }
        );
        if (!pool.matchedCount) {
            return Response.json({ error: "Carpool unavailable" }, { status: 404 });
        }

        const userCarpoolResult = await postUserCarpoolData(userId, joinData);
        if (userCarpoolResult?.success) {
            return new Response(
                JSON.stringify({ message: "Success with POST user-carpool-data", joinCode: carpoolId }),
                {
                    status: 200,
                }
            );
        } else {
            return new Response(
                JSON.stringify({ error: "Failure with POST user-carpool-data" }),
                {
                    status: 500,
                }
            );
        }
    } catch(error) {
        console.error("Error with POST user-carpool-data: ", error);
        return new Response(
            JSON.stringify({ error: "Internal Server Error" }),
            { status: 500 }
        );
    }
}

// GET
export async function GET(request: Request) {
    // check if authenticated
    const session = await auth();
    if (!session?.user?.id) {
        return new Response(JSON.stringify({ error: "Not authenticated" }), {
            status: 401,
        });
    }

    try {
        // get parameters
        const { searchParams } = new URL(request.url);
        const userIds = searchParams.getAll("userId");

        // check if parameters are valid
        if (!userIds.length || !userIds.every(isId)) {
            return new Response(
                JSON.stringify({ error: "Invalid parameters" }),
                {
                    status: 400,
                }
            );
        }

        // Retrieve the data from the database
        const userCarpoolData = await Promise.all(userIds.map(userId => getUserCarpoolData(userId)));

        // return success/failure
        if (userCarpoolData) {
            return new Response(JSON.stringify({ createCarpoolData: userCarpoolData }), {
                status: 200,
            });
        } else {
            return new Response(
                JSON.stringify({ error: "Failure with GET user-carpool-data" }),
                { status: 500 }
            );
        }
    } catch (error) {
        console.error("Error with GET user-carpool-data: ", error);
        return new Response(
            JSON.stringify({ error: "Internal Server Error" }),
            { status: 500 }
        );
    }
}