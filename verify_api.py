import requests

BASE_URL = "http://localhost:8080/api"

print("--- VERIFYING BACKEND API INTEGRITY ---")

# Step 1: Login to get JWT token
login_url = f"{BASE_URL}/auth/signin"
credentials = {
    "username": "super_planta_toluca",
    "password": "gearsof2"
}

try:
    print(f"Logging in as {credentials['username']}...")
    login_response = requests.post(login_url, json=credentials)
    if login_response.status_code != 200:
        print(f"Login failed! Status: {login_response.status_code}")
        print(login_response.text)
        exit(1)
        
    login_data = login_response.json()
    token = login_data.get("accessToken")
    print("Login successful! Token acquired.")
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    # Step 2: Fetch operators
    print("\nFetching operators for Planta Toluca...")
    ops_response = requests.get(f"{BASE_URL}/operators", headers=headers)
    if ops_response.status_code != 200:
        print(f"Failed to fetch operators! Status: {ops_response.status_code}")
        print(ops_response.text)
        exit(1)
        
    operators = ops_response.json()
    print(f"Received {len(operators)} operators:")
    for op in operators:
        print(f"- Name: {op['name']}, Email: {op['email']}, Branch: {op['branch']}, Status: {op['status']}")
        
    # Step 3: Fetch deliveries
    print("\nFetching deliveries for Planta Toluca...")
    dlvs_response = requests.get(f"{BASE_URL}/deliveries", headers=headers)
    if dlvs_response.status_code != 200:
        print(f"Failed to fetch deliveries! Status: {dlvs_response.status_code}")
        print(dlvs_response.text)
        exit(1)
        
    deliveries = dlvs_response.json()
    print(f"Received {len(deliveries)} deliveries scoped for Planta Toluca.")
    
except Exception as e:
    print(f"An error occurred: {e}")
