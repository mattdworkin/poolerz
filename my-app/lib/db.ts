// this approach is taken from https://github.com/vercel/next.js/tree/canary/examples/with-mongodb
import { MongoClient, ServerApiVersion } from "mongodb";

if (!process.env.MONGODB_URI) {
    throw new Error('Invalid/Missing environment variable: "MONGODB_URI"');
}

const uri = process.env.MONGODB_URI;
const options = {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    },
};

const connect = () => new MongoClient(uri, options).connect();

// Share the pool across hot reloads in development and module imports in production.
const mongoGlobal = globalThis as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
};
const clientPromise = process.env.NODE_ENV === "development"
    ? (mongoGlobal._mongoClientPromise ??= connect())
    : connect();

export default clientPromise;
