import "server-only";

import { Db, MongoClient, ServerApiVersion } from "mongodb";

export interface TenantCredentials {
    tenantId: string;
    clientId: string;
    clientSecret: string;
}

const TENANT_CREDENTIALS_COLLECTION = "tenant-credentials";

function getDatabaseUri() {
    const databaseUri = process.env.MONGODB_URI;

    if (!databaseUri) {
        throw new Error("DATABASE_URI environment variable is not set");
    }

    return databaseUri;
}

function getTenantCredentialsCollection(db: Db) {
    return db.collection<TenantCredentials>(TENANT_CREDENTIALS_COLLECTION);
}

/**
 * Standalone utility function for MongoDB operations with automatic connection management.
 * Connects to MongoDB, executes the operation, and closes the connection automatically.
 * @param operation - The database operation to execute
 * @param databaseName - Optional database name (defaults to "assistant-db")
 * @returns Promise<T> - The result of the operation
 */
export async function withMongoSession<T>(
    operation: (db: Db) => Promise<T>,
    databaseName: string = "marketplace-keystone"
): Promise<T> {
    const client = new MongoClient(getDatabaseUri(), {
        serverApi: {
            version: ServerApiVersion.v1,
            strict: true,
            deprecationErrors: true,
        },
    });

    try {
        await client.connect();
        const db = client.db(databaseName);
        return await operation(db);
    } finally {
        await client.close();
    }
}

export async function getTenantCredentials(
    tenantId: string
): Promise<TenantCredentials | null> {
    return withMongoSession(async (db) => {
        const tenantCredentials = await getTenantCredentialsCollection(
            db
        ).findOne(
            { tenantId },
            {
                projection: {
                    _id: 0,
                },
            }
        );

        return tenantCredentials;
    });
}

export async function saveTenantCredentials(
    tenantCredentials: TenantCredentials
): Promise<TenantCredentials> {
    return withMongoSession(async (db) => {
        await getTenantCredentialsCollection(db).updateOne(
            { tenantId: tenantCredentials.tenantId },
            {
                $set: tenantCredentials,
            },
            { upsert: true }
        );

        return tenantCredentials;
    });
}
