import requests
import json

API_BASE_URL = "http://localhost:8001"

user_data = {
    'google_id': '123456789012345678901',
    'email': 'test@example.com',
    'name': 'Test User',
    'picture': 'https://example.com/avatar.jpg'
}

print('Sending request to /auth/google...')
try:
    response = requests.post(f'{API_BASE_URL}/auth/google', json=user_data, timeout=10)
    print(f'Status: {response.status_code}')
    if response.status_code == 200:
        data = response.json()
        print('✅ Success!')
        print(f'User ID: {data["user"]["id"]}')
        print(f'Token: {data["access_token"][:30]}...')
    else:
        print(f'Response: {response.text}')
except Exception as e:
    print(f'Error: {e}')