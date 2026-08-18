import pymongo
import json
from bson import json_util

client = pymongo.MongoClient("mongodb://localhost:27017/")
db = client["sig_log"]

print("--- USERS ---")
for user in db["users"].find():
    # Remove password for display
    if "password" in user:
        user["password"] = "REDACTED"
    print(json.dumps(user, default=json_util.default, indent=2))

print("--- OPERATORS ---")
for op in db["operators"].find():
    print(json.dumps(op, default=json_util.default, indent=2))

print("--- DELIVERIES ---")
for d in db["deliveries"].find():
    print(json.dumps(d, default=json_util.default, indent=2))
