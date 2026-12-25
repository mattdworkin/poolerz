import { isId, isObject, readBody } from "../validation";
import { auth } from "@/auth";
import { postCreateCarpoolData, getCreateCarpoolData } from "@/lib/create-carpool-data";
import { customAlphabet } from 'nanoid';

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
        // get passed-in data
        const {createCarpoolData} = await readBody(request);

        // check if data is valid
        if (!isObject(createCarpoolData) || !isId(createCarpoolData.creatorId)) {
            return new Response(
                JSON.stringify({
                    error: "Invalid data",
                }),
                { status: 400 }
            );
        }

        if (createCarpoolData.creatorId !== session.user.id ||
            !Array.isArray(createCarpoolData.carpoolMembers) ||
            createCarpoolData.carpoolMembers.length !== 1 ||
            createCarpoolData.carpoolMembers[0] !== session.user.id) {
            return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        // creating random carpoolID
        let carpoolId = "";
        let existingData;
        const ALPHANUMERIC = '0123456789abcdefghijklmnopqrstuvwxyz';
        const nanoid = customAlphabet(ALPHANUMERIC, 6);
        // use a do-while loop to generate and check the ID
        do {
            carpoolId = nanoid();
            existingData = await getCreateCarpoolData({"carpoolID" : carpoolId});
        } while (existingData); // continue looping if any record is found

        const result = await postCreateCarpoolData(carpoolId, createCarpoolData);

        // return success/failure
        if (result && result.success) {
            return new Response(
                JSON.stringify({ message: "Success with POST create-carpool-data", joinCode: carpoolId }),
                {
                    status: 200,
                }
            );
        } else {
            return new Response(
                JSON.stringify({ error: "Failure with POST create-carpool-data" }),
                {
                    status: 500,
                }
            );
        }
    } catch (error) {
        console.error("Error with POST create-carpool-data: ", error);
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
        const carpoolId = searchParams.get("carpoolId");
        const creatorId = searchParams.get("creatorId");

        // check if parameters are valid
        if (!carpoolId && !creatorId) {
            return new Response(
                JSON.stringify({ error: "Invalid parameters" }),
                {
                    status: 400,
                }
            );
        }

        // GET the data
        // Build query conditions based on provided parameters
        if (creatorId && creatorId !== session.user.id) {
            return Response.json({ error: "Forbidden" }, { status: 403 });
        }
        const query: Record<string, string> = carpoolId
            ? { carpoolID: carpoolId }
            : { "createCarpoolData.creatorId": session.user.id };
        const createCarpoolData = await getCreateCarpoolData(query);

        // return success/failure
        if (createCarpoolData) {
            return new Response(JSON.stringify({ createCarpoolData }), {
                status: 200,
            });
        } else {
            return new Response(
                JSON.stringify({ error: "Failure with GET create-carpool-data" }),
                { status: 500 }
            );
        }
    } catch (error) {
        console.error("Error with GET create-carpool-data: ", error);
        return new Response(
            JSON.stringify({ error: "Internal Server Error" }),
            { status: 500 }
        );
    }
}