import pymongo

client = pymongo.MongoClient("mongodb://localhost:27017/")
db = client["sig_log"]

print("--- Initial Fuel Records ---")
for record in db["fuel_records"].find():
    print(f"ID: {record['_id']}, Status: {record.get('status')}, Vehicle: {record.get('vehicleId')}")

# Update records with null status to APPROVED
res = db["fuel_records"].update_many(
    {"status": {"$exists": False}},
    {"$set": {"status": "APPROVED"}}
)
print(f"\nUpdated {res.modified_count} records to APPROVED.")

res2 = db["fuel_records"].update_many(
    {"status": None},
    {"$set": {"status": "APPROVED"}}
)
print(f"Updated {res2.modified_count} None status records to APPROVED.")

print("\n--- Final Fuel Records ---")
for record in db["fuel_records"].find():
    print(f"ID: {record['_id']}, Status: {record.get('status')}, Vehicle: {record.get('vehicleId')}")
