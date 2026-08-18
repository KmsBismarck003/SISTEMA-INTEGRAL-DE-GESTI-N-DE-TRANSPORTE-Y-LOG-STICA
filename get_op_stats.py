import pymongo
from bson import ObjectId

client = pymongo.MongoClient("mongodb://localhost:27017/")
db = client["sig_log"]

print("--- TOLUCA OPERATORS STATISTICS ---")
# Find Toluca operators
toluca_ops = list(db.operators.find({"branch": "Planta Toluca"}))
print(f"Found {len(toluca_ops)} operators in Planta Toluca.\n")

for op in toluca_ops:
    op_id = str(op["_id"])
    # All deliveries for this operator
    dlvs = list(db.deliveries.find({"operatorId": op_id}))
    completed = [d for d in dlvs if d["status"] in ["ENTREGADO", "COMPLETADO"]]
    delayed = [d for d in completed if d.get("delayMin", 0) > 0]
    incidents = [d for d in dlvs if d.get("incidents") and len(d["incidents"]) > 0]
    
    print(f"Operator: {op['name']} ({op['email']})")
    print(f"  Total Deliveries: {len(dlvs)}")
    print(f"  Completed: {len(completed)}")
    print(f"  Delayed: {len(delayed)}")
    print(f"  With Incidents: {len(incidents)}")
    if len(completed) > 0:
        avg_delay = sum(d.get("delayMin", 0) for d in completed) / len(completed)
        print(f"  Avg Delay: {avg_delay:.2f} min")
    print("-" * 40)
