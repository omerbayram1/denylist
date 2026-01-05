#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import time

class PirateGameAPITester:
    def __init__(self, base_url="https://pirateadventure-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session_token = None
        self.test_user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.passed_tests = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            self.passed_tests.append(name)
            print(f"✅ {name} - PASSED")
        else:
            self.failed_tests.append({"test": name, "details": details})
            print(f"❌ {name} - FAILED: {details}")

    def test_public_endpoints(self):
        """Test endpoints that don't require authentication"""
        print("\n🔍 Testing Public Endpoints...")
        
        # Test map locations
        try:
            response = requests.get(f"{self.api_url}/map/locations", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    # Check if locations have required fields
                    first_loc = data[0]
                    required_fields = ['location_id', 'name', 'name_en', 'type', 'x', 'y']
                    if all(field in first_loc for field in required_fields):
                        self.log_test("GET /api/map/locations", True)
                    else:
                        self.log_test("GET /api/map/locations", False, "Missing required fields in location data")
                else:
                    self.log_test("GET /api/map/locations", False, "Empty or invalid location data")
            else:
                self.log_test("GET /api/map/locations", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/map/locations", False, str(e))

        # Test leaderboard
        try:
            response = requests.get(f"{self.api_url}/leaderboard", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("GET /api/leaderboard", True)
                else:
                    self.log_test("GET /api/leaderboard", False, "Invalid leaderboard data format")
            else:
                self.log_test("GET /api/leaderboard", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/leaderboard", False, str(e))

    def create_test_user_session(self):
        """Create test user and session in MongoDB for authenticated testing"""
        print("\n🔍 Creating Test User Session...")
        
        try:
            import subprocess
            timestamp = int(time.time())
            user_id = f"test-user-{timestamp}"
            session_token = f"test_session_{timestamp}"
            
            mongo_script = f"""
use('test_database');
var userId = '{user_id}';
var sessionToken = '{session_token}';
db.users.insertOne({{
  user_id: userId,
  email: 'test.user.{timestamp}@example.com',
  name: 'Test Kaptan',
  picture: 'https://via.placeholder.com/150',
  language: 'tr',
  created_at: new Date()
}});
db.players.insertOne({{
  player_id: 'player_{timestamp}',
  user_id: userId,
  name: 'Kaptan Test',
  gold: 1000,
  reputation: 0,
  level: 1,
  experience: 0,
  alliance: null,
  ship: {{
    ship_id: 'ship_test_{timestamp}',
    name: 'Kalyoncu',
    hull: 100,
    max_hull: 100,
    sails: 50,
    cannons: 10,
    cannon_damage: 15,
    crew_capacity: 50,
    cargo_capacity: 100,
    speed: 10
  }},
  crew: [],
  inventory: {{food: 50, wood: 20, iron: 10, silk: 0, spice: 0, gems: 0}},
  position: {{x: 500, y: 400}},
  battles_won: 0,
  battles_lost: 0,
  total_loot: 0,
  created_at: new Date()
}});
db.user_sessions.insertOne({{
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
}});
print('SUCCESS: Session created');
"""
            
            result = subprocess.run(
                ['mongosh', '--eval', mongo_script],
                capture_output=True,
                text=True,
                timeout=30
            )
            
            if result.returncode == 0 and 'SUCCESS: Session created' in result.stdout:
                self.session_token = session_token
                self.test_user_id = user_id
                self.log_test("Create Test User Session", True)
                print(f"📝 Session Token: {session_token}")
                return True
            else:
                self.log_test("Create Test User Session", False, f"MongoDB error: {result.stderr}")
                return False
                
        except Exception as e:
            self.log_test("Create Test User Session", False, str(e))
            return False

    def test_authenticated_endpoints(self):
        """Test endpoints that require authentication"""
        if not self.session_token:
            print("⚠️ Skipping authenticated tests - no session token")
            return
            
        print("\n🔍 Testing Authenticated Endpoints...")
        headers = {
            'Authorization': f'Bearer {self.session_token}',
            'Content-Type': 'application/json'
        }

        # Test auth/me
        try:
            response = requests.get(f"{self.api_url}/auth/me", headers=headers, timeout=10)
            if response.status_code == 200:
                data = response.json()
                if 'user_id' in data and 'email' in data:
                    self.log_test("GET /api/auth/me", True)
                else:
                    self.log_test("GET /api/auth/me", False, "Missing user data fields")
            else:
                self.log_test("GET /api/auth/me", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/auth/me", False, str(e))

        # Test player profile
        try:
            response = requests.get(f"{self.api_url}/player", headers=headers, timeout=10)
            if response.status_code == 200:
                data = response.json()
                if 'player_id' in data and 'ship' in data and 'inventory' in data:
                    self.log_test("GET /api/player", True)
                else:
                    self.log_test("GET /api/player", False, "Missing player data fields")
            else:
                self.log_test("GET /api/player", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/player", False, str(e))

        # Test NPC battle
        try:
            response = requests.post(f"{self.api_url}/battle/npc", headers=headers, timeout=15)
            if response.status_code == 200:
                data = response.json()
                if 'victory' in data and 'loot' in data:
                    self.log_test("POST /api/battle/npc", True)
                else:
                    self.log_test("POST /api/battle/npc", False, "Missing battle result fields")
            else:
                self.log_test("POST /api/battle/npc", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("POST /api/battle/npc", False, str(e))

        # Test ship repair
        try:
            response = requests.post(f"{self.api_url}/ship/repair", headers=headers, timeout=10)
            if response.status_code == 200:
                data = response.json()
                if 'message' in data:
                    self.log_test("POST /api/ship/repair", True)
                else:
                    self.log_test("POST /api/ship/repair", False, "Missing repair response")
            else:
                self.log_test("POST /api/ship/repair", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("POST /api/ship/repair", False, str(e))

        # Test crew hire
        try:
            crew_data = {"role": "topcu", "name": "Test Topcu"}
            response = requests.post(f"{self.api_url}/crew/hire", 
                                   headers=headers, json=crew_data, timeout=10)
            if response.status_code == 200:
                data = response.json()
                if 'crew_member' in data:
                    self.log_test("POST /api/crew/hire", True)
                else:
                    self.log_test("POST /api/crew/hire", False, "Missing crew hire response")
            else:
                self.log_test("POST /api/crew/hire", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("POST /api/crew/hire", False, str(e))

        # Test market trade
        try:
            trade_data = {"item": "food", "quantity": 5, "action": "buy"}
            response = requests.post(f"{self.api_url}/market/trade", 
                                   headers=headers, json=trade_data, timeout=10)
            if response.status_code == 200:
                data = response.json()
                if 'gold' in data and 'inventory' in data:
                    self.log_test("POST /api/market/trade", True)
                else:
                    self.log_test("POST /api/market/trade", False, "Missing trade response")
            else:
                self.log_test("POST /api/market/trade", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("POST /api/market/trade", False, str(e))

        # Test PvP targets
        try:
            response = requests.get(f"{self.api_url}/leaderboard/pvp-targets", headers=headers, timeout=10)
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("GET /api/leaderboard/pvp-targets", True)
                else:
                    self.log_test("GET /api/leaderboard/pvp-targets", False, "Invalid PvP targets format")
            else:
                self.log_test("GET /api/leaderboard/pvp-targets", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/leaderboard/pvp-targets", False, str(e))

    def cleanup_test_data(self):
        """Clean up test data from MongoDB"""
        if not self.test_user_id:
            return
            
        try:
            import subprocess
            mongo_script = f"""
use('test_database');
db.users.deleteMany({{user_id: '{self.test_user_id}'}});
db.players.deleteMany({{user_id: '{self.test_user_id}'}});
db.user_sessions.deleteMany({{user_id: '{self.test_user_id}'}});
print('Cleanup completed');
"""
            subprocess.run(['mongosh', '--eval', mongo_script], timeout=10)
            print("🧹 Test data cleaned up")
        except Exception as e:
            print(f"⚠️ Cleanup failed: {e}")

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Pirate Game API Tests...")
        print(f"🎯 Testing: {self.base_url}")
        
        # Test public endpoints
        self.test_public_endpoints()
        
        # Create test user and test authenticated endpoints
        if self.create_test_user_session():
            self.test_authenticated_endpoints()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {len(self.failed_tests)}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ Failed Tests:")
            for test in self.failed_tests:
                print(f"  - {test['test']}: {test['details']}")
        
        if self.passed_tests:
            print(f"\n✅ Passed Tests:")
            for test in self.passed_tests:
                print(f"  - {test}")
        
        # Cleanup
        self.cleanup_test_data()
        
        return self.tests_passed == self.tests_run

def main():
    tester = PirateGameAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())