from pymongo import MongoClient
import os
from dotenv import load_dotenv
load_dotenv()


def get_tenant_config(tenant_id):
    uri = os.getenv("MONGODB_URI")
    client = MongoClient(uri)
    db = client["marketplace-keystone"]
    collection = db["tenant-credentials"]
    tenant_config = collection.find_one({"tenantId": tenant_id})
    return tenant_config