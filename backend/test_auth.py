#!/usr/bin/env python3
"""
Test script for Aura authentication flow
Run this to test the complete authentication system
"""

import requests

API_BASE_URL = "http://localhost:8000"

def test_auth_flow():
    print("🧪 Testing Aura Authentication Flow")
    print("=" * 50)

    # Test 1: Health check
    print("\n1. Testing health endpoint...")
    try:
        response = requests.get(f"{API_BASE_URL}/health")
        if response.status_code == 200:
            print("✅ Health check passed")
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return
    except Exception as e:
        print(f"❌ Health check error: {e}")
        return

    # Test 2: Simulate Google OAuth user data
    print("\n2. Simulating Google OAuth login...")
    user_data = {
        "google_id": "123456789012345678901",
        "email": "test@example.com",
        "name": "Test User",
        "picture": "https://example.com/avatar.jpg"
    }

    try:
        response = requests.post(f"{API_BASE_URL}/auth/google", json=user_data)
        if response.status_code == 200:
            auth_data = response.json()
            token = auth_data["access_token"]
            user = auth_data["user"]
            print("✅ User authentication successful")
            print(f"   User ID: {user['id']}")
            print(f"   Token: {token[:20]}...")
        else:
            print(f"❌ Authentication failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return
    except Exception as e:
        print(f"❌ Authentication error: {e}")
        return

    # Test 3: Test protected endpoints
    print("\n3. Testing protected endpoints...")

    headers = {"Authorization": f"Bearer {token}"}

    # Test /auth/me
    try:
        response = requests.get(f"{API_BASE_URL}/auth/me", headers=headers)
        if response.status_code == 200:
            user_info = response.json()
            print("✅ /auth/me endpoint works")
            print(f"   Current user: {user_info['name']} ({user_info['email']})")
        else:
            print(f"❌ /auth/me failed: {response.status_code}")
    except Exception as e:
        print(f"❌ /auth/me error: {e}")

    # Test creating an article
    try:
        article_data = {
            "source": "Test Source",
            "title": "Test Article",
            "description": "This is a test article",
            "url": "https://example.com"
        }
        response = requests.post(f"{API_BASE_URL}/articles", json=article_data, headers=headers)
        if response.status_code == 200:
            article = response.json()
            print("✅ Article creation successful")
            print(f"   Article ID: {article['id']}")
        else:
            print(f"❌ Article creation failed: {response.status_code}")
    except Exception as e:
        print(f"❌ Article creation error: {e}")

    # Test listing articles
    try:
        response = requests.get(f"{API_BASE_URL}/articles", headers=headers)
        if response.status_code == 200:
            articles = response.json()
            print("✅ Article listing successful")
            print(f"   Total articles: {len(articles)}")
        else:
            print(f"❌ Article listing failed: {response.status_code}")
    except Exception as e:
        print(f"❌ Article listing error: {e}")

    print("\n🎉 Authentication flow test completed!")
    print("\nNext steps:")
    print("1. Start the backend: uvicorn main:app --reload")
    print("2. Start the frontend: cd frontend && npm run dev")
    print("3. Visit http://localhost:5173 and login with Google")
    print("4. Check browser console for API calls")

if __name__ == "__main__":
    test_auth_flow()