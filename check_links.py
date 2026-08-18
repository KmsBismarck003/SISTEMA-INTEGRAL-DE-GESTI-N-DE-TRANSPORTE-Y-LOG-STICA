import pymongo

client = pymongo.MongoClient("mongodb://localhost:27017/")
db = client["sig_log"]

print("--- CHECKING LINKED OPERATORS ---")
toluca_users = list(db.users.find({"branch": "Planta Toluca"}))
print(f"Toluca Users: {len(toluca_users)}")

for u in toluca_users:
    op_by_uid = db.operators.find_one({"userId": str(u["_id"])})
    op_by_email = db.operators.find_one({"email": u["email"]})
    if op_by_uid or op_by_email:
        print(f"User: {u['username']} ({u['email']})")
        if op_by_uid:
            print(f"  Linked by userId to operator: {op_by_uid['name']} (Branch: {op_by_uid['branch']})")
        if op_by_email:
            print(f"  Linked by email to operator: {op_by_email['name']} (Branch: {op_by_email['branch']})")
