import { auth } from "@/auth";
import clientPromise from "@/lib/db";
import { isId, isObject, readBody } from "../validation";

export async function POST(request: Request) {
    try {
        const session = await auth();
        const userId = session?.user?.id;
        if (!userId) {
            return Response.json({ error: "Not authenticated" }, { status: 401 });
        }

        const { carpoolId, carpoolData } = await readBody(request);
        if (!isId(carpoolId) || !isObject(carpoolData)) {
            return Response.json({ error: "Invalid carpool data" }, { status: 400 });
        }

        const client = await clientPromise;
        const collection = client.db("poolerz").collection("carpools");
        const existing = await collection.findOne({ carpoolID: carpoolId });
        if (!existing) {
            return Response.json({ error: "Carpool not found" }, { status: 404 });
        }

        const current = existing.createCarpoolData;
        const owner = current.creatorId === userId;
        const updates: Record<string, unknown> = {};
        if (owner) {
            for (const field of ["carpoolName", "carpoolLocation", "carpoolDays", "startTime", "endTime", "notes", "isClosed"]) {
                if (Object.hasOwn(carpoolData, field)) {
                    updates[`createCarpoolData.${field}`] = carpoolData[field];
                }
            }
        }

        // Profile edits send a full snapshot, but members can only change riders.
        if (owner || current.carpoolMembers?.includes(userId)) {
            if (Array.isArray(carpoolData.riders) && carpoolData.riders.every(isId)) {
                updates["createCarpoolData.riders"] = carpoolData.riders;
            }
        }
        if (!Object.keys(updates).length) {
            return Response.json({ error: "No permitted changes" }, { status: 403 });
        }

        await collection.updateOne({ _id: existing._id }, { $set: updates });
        return Response.json({ success: true, message: "Carpool data updated successfully" });
    } catch {
        return Response.json({ error: "Failed to update carpool data" }, { status: 500 });
    }
}
