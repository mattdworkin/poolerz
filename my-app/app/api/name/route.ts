import { auth } from "@/auth";
import clientPromise from "@/lib/db";
import { ObjectId } from "mongodb";

export async function GET(request: Request) {
    const session = await auth();
    if (!session?.user?.id) {
        return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    const userIds = new URL(request.url).searchParams.getAll("userId");
    if (!userIds.length || !userIds.every(id => ObjectId.isValid(id))) {
        return new Response("Valid user IDs are required", { status: 400 });
    }

    try {
        const client = await clientPromise;
        const users = client.db("poolerz").collection("users");
        const objectIds = userIds.map(id => new ObjectId(id));
        const userDocs = await users.find(
            { _id: { $in: objectIds } },
            { projection: { name: 1 } }
        ).toArray();

        return Response.json(Object.fromEntries(userDocs.map(user => [user._id.toString(), user.name])));
    } catch {
        return new Response("Internal Server Error", { status: 500 });
    }
}
