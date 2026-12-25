import { isId, isObject, readBody } from "../validation";
import { auth } from "@/auth";
import { postUserFormData, getUserFormData } from "@/lib/user-form-data";

// POST
export async function POST(request: Request) {
    const session = await auth();
    if (!session?.user?.id) {
        return new Response(JSON.stringify({ error: "Not authenticated" }), {
            status: 401,
        });
    }

    try {
        const { userId, userFormData } = await readBody(request);

        if (!isId(userId) || !isObject(userFormData)) {
            return new Response(
                JSON.stringify({
                    error: "Invalid data",
                }),
                { status: 400 }
            );
        }

        // POST the data
        if (userId !== session.user.id) {
            return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        const result = await postUserFormData(userId, userFormData);

        // return success/failure
        if (result && result.success) {
            return new Response(
                JSON.stringify({ message: "Success with POST user-form-data" }),
                {
                    status: 200,
                }
            );
        } else {
            return new Response(
                JSON.stringify({ error: "Failure with POST user-form-data" }),
                {
                    status: 500,
                }
            );
        }
    } catch (error) {
        console.error("Error with POST user-form-data: ", error);
        return new Response(
            JSON.stringify({ error: "Internal Server Error" }),
            { status: 500 }
        );
    }
}

// GET
export async function GET(request: Request) {
    const session = await auth();
    if (!session?.user?.id) {
        return new Response(JSON.stringify({ error: "Not authenticated" }), {
            status: 401,
        });
    }

    try {
        const { searchParams } = new URL(request.url);
        const userIds = searchParams.getAll("userId");

        if (!userIds.length || !userIds.every(isId)) {
            return new Response(
                JSON.stringify({ error: "Invalid parameters" }),
                {
                    status: 400,
                }
            );
        }

        // GET the data
        const userFormData = await Promise.all(userIds.map(userId => getUserFormData(userId))); // currently returns "" if none

        // return success/failure
        if (userFormData.length === 0 || userFormData) {
            return new Response(JSON.stringify({ userFormData }), {
                status: 200,
            });
        } else {
            return new Response(
                JSON.stringify({ error: "Failure with GET user-form-data" }),
                { status: 500 }
            );
        }
    } catch (error) {
        console.error("Error with GET user-form-data: ", error);
        return new Response(
            JSON.stringify({ error: "Internal Server Error" }),
            { status: 500 }
        );
    }
}
