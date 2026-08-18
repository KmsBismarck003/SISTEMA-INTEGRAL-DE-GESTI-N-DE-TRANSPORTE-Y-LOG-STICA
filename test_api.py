import urllib.request
import urllib.parse
import json

base_url = "http://localhost:8080/api"

def make_request(url, data=None, headers=None, method="GET"):
    if headers is None:
        headers = {}
    
    req_data = None
    if data is not None:
        req_data = json.dumps(data).encode("utf-8")
        headers["Content-Type"] = "application/json"
    
    req = urllib.request.Request(url, data=req_data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as response:
            status = response.status
            body = response.read().decode("utf-8")
            return status, body
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8")
    except Exception as e:
        return 500, str(e)

# 1. Login as operator (cuenta demo sembrada por DatabaseSeeder; no existe un usuario "operator")
print("Logging in as operator...")
status, body = make_request(f"{base_url}/auth/login", data={"username": "op_planta_toluca_1", "password": "gearsof2"}, method="POST")
token = json.loads(body)["token"]

# 2. Get operator's deliveries
print("\nFetching operator deliveries...")
headers = {"Authorization": f"Bearer {token}"}
status, body = make_request(f"{base_url}/deliveries", headers=headers, method="GET")
print(f"Status: {status}")
deliveries = json.loads(body)
print(f"Found {len(deliveries)} deliveries.")

if len(deliveries) > 0:
    d = deliveries[0]
    print(f"First delivery details: ID={d['id']}, Code={d['deliveryCode']}, Status={d['status']}")
    
    # 3. Call status transition to RETORNANDO
    print(f"\nAttempting status transition of delivery {d['id']} to RETORNANDO...")
    status_url = f"{base_url}/deliveries/{d['id']}/status?status=RETORNANDO"
    res_status, res_body = make_request(status_url, headers=headers, method="PUT")
    print(f"Transition Response Code: {res_status}")
    print(res_body[:300])
else:
    print("No deliveries found for this operator.")
