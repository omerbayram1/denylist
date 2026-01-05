#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import time

class NewFeaturesAPITester:
    def __init__(self, base_url="https://pirateadventure-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session_token = None
        self.admin_session_token = None
        self.test_user_id = None
        self.admin_user_id = None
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

    def test_email_registration(self):
        """Test email/password registration"""
        print("\n🔍 Testing Email Registration...")
        
        timestamp = int(time.time())
        test_email = f"test.pirate.{timestamp}@example.com"
        test_password = "TestPassword123!"
        test_name = f"Test Kaptan {timestamp}"
        
        try:
            response = requests.post(f"{self.api_url}/auth/register", 
                json={
                    "email": test_email,
                    "password": test_password,
                    "name": test_name
                },
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'user' in data and 'message' in data:
                    self.log_test("Email Registration", True)
                    # Store session for further tests
                    cookies = response.cookies
                    if 'session_token' in cookies:
                        self.session_token = cookies['session_token']
                        self.test_user_id = data['user']['user_id']
                    return True
                else:
                    self.log_test("Email Registration", False, "Missing response fields")
            else:
                self.log_test("Email Registration", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("Email Registration", False, str(e))
        
        return False

    def test_email_login(self):
        """Test email/password login"""
        print("\n🔍 Testing Email Login...")
        
        # First register a user
        timestamp = int(time.time())
        test_email = f"login.test.{timestamp}@example.com"
        test_password = "LoginTest123!"
        test_name = f"Login Test {timestamp}"
        
        try:
            # Register
            reg_response = requests.post(f"{self.api_url}/auth/register", 
                json={
                    "email": test_email,
                    "password": test_password,
                    "name": test_name
                },
                timeout=10
            )
            
            if reg_response.status_code != 200:
                self.log_test("Email Login (Setup)", False, "Registration failed")
                return False
            
            # Now test login
            login_response = requests.post(f"{self.api_url}/auth/login", 
                json={
                    "email": test_email,
                    "password": test_password
                },
                timeout=10
            )
            
            if login_response.status_code == 200:
                data = login_response.json()
                if 'user' in data and 'message' in data:
                    self.log_test("Email Login", True)
                    return True
                else:
                    self.log_test("Email Login", False, "Missing response fields")
            else:
                self.log_test("Email Login", False, f"Status: {login_response.status_code}")
                
        except Exception as e:
            self.log_test("Email Login", False, str(e))
        
        return False

    def test_ship_types_api(self):
        """Test ship types API returns all 5 ship types"""
        print("\n🔍 Testing Ship Types API...")
        
        try:
            response = requests.get(f"{self.api_url}/ships/types", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                expected_ships = ["kadirga", "kalyon", "firkateyn", "korsan_gemisi", "amiral_gemisi"]
                
                if all(ship in data for ship in expected_ships):
                    # Check if ships have required fields
                    first_ship = data[expected_ships[0]]
                    required_fields = ['name_tr', 'name_en', 'hull', 'cannons', 'price_gold', 'price_diamond']
                    
                    if all(field in first_ship for field in required_fields):
                        self.log_test("Ship Types API (5 ships)", True)
                        return True
                    else:
                        self.log_test("Ship Types API (5 ships)", False, "Missing required ship fields")
                else:
                    missing = [ship for ship in expected_ships if ship not in data]
                    self.log_test("Ship Types API (5 ships)", False, f"Missing ships: {missing}")
            else:
                self.log_test("Ship Types API (5 ships)", False, f"Status: {response.status_code}")
                
        except Exception as e:
            self.log_test("Ship Types API (5 ships)", False, str(e))
        
        return False

    def test_diamond_currency(self):
        """Test diamond currency system"""
        print("\n🔍 Testing Diamond Currency...")
        
        if not self.session_token:
            self.log_test("Diamond Currency", False, "No session token")
            return False
        
        try:
            headers = {'Cookie': f'session_token={self.session_token}'}
            response = requests.get(f"{self.api_url}/player", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if 'diamonds' in data:
                    self.log_test("Diamond Currency (Player Profile)", True)
                    
                    # Test diamond shop
                    shop_response = requests.get(f"{self.api_url}/shop/diamonds", timeout=10)
                    if shop_response.status_code == 200:
                        shop_data = shop_response.json()
                        if 'ships' in shop_data and 'boosters' in shop_data and 'resources' in shop_data:
                            self.log_test("Diamond Shop API", True)
                            return True
                        else:
                            self.log_test("Diamond Shop API", False, "Missing shop sections")
                    else:
                        self.log_test("Diamond Shop API", False, f"Status: {shop_response.status_code}")
                else:
                    self.log_test("Diamond Currency (Player Profile)", False, "No diamonds field in player data")
            else:
                self.log_test("Diamond Currency (Player Profile)", False, f"Status: {response.status_code}")
                
        except Exception as e:
            self.log_test("Diamond Currency", False, str(e))
        
        return False

    def test_admin_panel_access(self):
        """Test admin panel access for kordugumm42@gmail.com"""
        print("\n🔍 Testing Admin Panel Access...")
        
        # Create admin user session
        try:
            import subprocess
            timestamp = int(time.time())
            admin_user_id = f"admin-user-{timestamp}"
            admin_session_token = f"admin_session_{timestamp}"
            
            mongo_script = f"""
use('test_database');
var userId = '{admin_user_id}';
var sessionToken = '{admin_session_token}';
db.users.insertOne({{
  user_id: userId,
  email: 'kordugumm42@gmail.com',
  name: 'Admin Test',
  is_admin: true,
  language: 'tr',
  created_at: new Date()
}});
db.players.insertOne({{
  player_id: 'admin_player_{timestamp}',
  user_id: userId,
  name: 'Admin Kaptan',
  gold: 10000,
  diamonds: 100,
  reputation: 1000,
  level: 10,
  experience: 0,
  alliance: null,
  ship: {{
    ship_id: 'admin_ship_{timestamp}',
    name: 'Admin Kalyonu',
    hull: 200,
    max_hull: 200,
    sails: 80,
    cannons: 20,
    cannon_damage: 30,
    crew_capacity: 100,
    cargo_capacity: 200,
    speed: 15
  }},
  crew: [],
  inventory: {{food: 100, wood: 50, iron: 30, silk: 10, spice: 5, gems: 2}},
  position: {{x: 700, y: 150}},
  battles_won: 50,
  battles_lost: 5,
  total_loot: 50000,
  created_at: new Date()
}});
db.user_sessions.insertOne({{
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
}});
print('SUCCESS: Admin session created');
"""
            
            result = subprocess.run(
                ['mongosh', '--eval', mongo_script],
                capture_output=True,
                text=True,
                timeout=30
            )
            
            if result.returncode == 0 and 'SUCCESS: Admin session created' in result.stdout:
                self.admin_session_token = admin_session_token
                self.admin_user_id = admin_user_id
                
                # Test admin stats endpoint
                headers = {'Authorization': f'Bearer {admin_session_token}'}
                response = requests.get(f"{self.api_url}/admin/stats", headers=headers, timeout=10)
                
                if response.status_code == 200:
                    data = response.json()
                    if 'total_users' in data and 'total_players' in data and 'total_battles' in data:
                        self.log_test("Admin Panel Access", True)
                        return True
                    else:
                        self.log_test("Admin Panel Access", False, "Missing admin stats fields")
                else:
                    self.log_test("Admin Panel Access", False, f"Status: {response.status_code}")
            else:
                self.log_test("Admin Panel Access", False, f"MongoDB error: {result.stderr}")
                
        except Exception as e:
            self.log_test("Admin Panel Access", False, str(e))
        
        return False

    def test_admin_gift_functionality(self):
        """Test admin gift functionality"""
        print("\n🔍 Testing Admin Gift Functionality...")
        
        if not self.admin_session_token or not self.test_user_id:
            self.log_test("Admin Gift Functionality", False, "Missing admin session or test user")
            return False
        
        try:
            headers = {'Authorization': f'Bearer {self.admin_session_token}', 'Content-Type': 'application/json'}
            
            # Get player ID from test user
            player_response = requests.get(f"{self.api_url}/admin/players", headers=headers, timeout=10)
            if player_response.status_code != 200:
                self.log_test("Admin Gift Functionality", False, "Cannot fetch players list")
                return False
            
            players_data = player_response.json()
            test_player = None
            for player in players_data.get('players', []):
                if player.get('user_id') == self.test_user_id:
                    test_player = player
                    break
            
            if not test_player:
                self.log_test("Admin Gift Functionality", False, "Test player not found")
                return False
            
            # Test gift giving
            gift_data = {
                "player_id": test_player['player_id'],
                "gold": 1000,
                "diamonds": 10,
                "ship_type": "kalyon"
            }
            
            response = requests.post(f"{self.api_url}/admin/gift", 
                headers=headers, json=gift_data, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if 'message' in data and 'player' in data:
                    self.log_test("Admin Gift Functionality", True)
                    return True
                else:
                    self.log_test("Admin Gift Functionality", False, "Missing gift response fields")
            else:
                self.log_test("Admin Gift Functionality", False, f"Status: {response.status_code}")
                
        except Exception as e:
            self.log_test("Admin Gift Functionality", False, str(e))
        
        return False

    def test_battle_enemies_api(self):
        """Test battle enemies API"""
        print("\n🔍 Testing Battle Enemies API...")
        
        if not self.session_token:
            self.log_test("Battle Enemies API", False, "No session token")
            return False
        
        try:
            headers = {'Cookie': f'session_token={self.session_token}'}
            response = requests.get(f"{self.api_url}/battle/enemies", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    # Check if enemies have required fields
                    first_enemy = data[0]
                    required_fields = ['enemy_id', 'name', 'hull', 'cannons', 'level']
                    
                    if all(field in first_enemy for field in required_fields):
                        self.log_test("Battle Enemies API", True)
                        return True
                    else:
                        self.log_test("Battle Enemies API", False, "Missing required enemy fields")
                else:
                    self.log_test("Battle Enemies API", False, "No enemies returned")
            else:
                self.log_test("Battle Enemies API", False, f"Status: {response.status_code}")
                
        except Exception as e:
            self.log_test("Battle Enemies API", False, str(e))
        
        return False

    def test_ship_repair_functionality(self):
        """Test both normal and instant ship repair"""
        print("\n🔍 Testing Ship Repair Functionality...")
        
        if not self.session_token:
            self.log_test("Ship Repair Functionality", False, "No session token")
            return False
        
        try:
            headers = {'Cookie': f'session_token={self.session_token}', 'Content-Type': 'application/json'}
            
            # Test normal repair
            repair_response = requests.post(f"{self.api_url}/ship/repair", headers=headers, timeout=10)
            
            if repair_response.status_code == 200:
                repair_data = repair_response.json()
                if 'message' in repair_data:
                    self.log_test("Normal Ship Repair", True)
                    
                    # Test instant repair
                    instant_response = requests.post(f"{self.api_url}/ship/speed-repair", headers=headers, timeout=10)
                    
                    if instant_response.status_code == 200:
                        instant_data = instant_response.json()
                        if 'message' in instant_data:
                            self.log_test("Instant Ship Repair", True)
                            return True
                        else:
                            self.log_test("Instant Ship Repair", False, "Missing instant repair response")
                    else:
                        self.log_test("Instant Ship Repair", False, f"Status: {instant_response.status_code}")
                else:
                    self.log_test("Normal Ship Repair", False, "Missing repair response")
            else:
                self.log_test("Normal Ship Repair", False, f"Status: {repair_response.status_code}")
                
        except Exception as e:
            self.log_test("Ship Repair Functionality", False, str(e))
        
        return False

    def cleanup_test_data(self):
        """Clean up test data from MongoDB"""
        try:
            import subprocess
            cleanup_users = []
            if self.test_user_id:
                cleanup_users.append(self.test_user_id)
            if self.admin_user_id:
                cleanup_users.append(self.admin_user_id)
            
            if cleanup_users:
                user_list = "', '".join(cleanup_users)
                mongo_script = f"""
use('test_database');
db.users.deleteMany({{user_id: {{$in: ['{user_list}']}}}});
db.players.deleteMany({{user_id: {{$in: ['{user_list}']}}}});
db.user_sessions.deleteMany({{user_id: {{$in: ['{user_list}']}}}});
print('Cleanup completed');
"""
                subprocess.run(['mongosh', '--eval', mongo_script], timeout=10)
                print("🧹 Test data cleaned up")
        except Exception as e:
            print(f"⚠️ Cleanup failed: {e}")

    def run_all_tests(self):
        """Run all new feature tests"""
        print("🚀 Starting New Features API Tests...")
        print(f"🎯 Testing: {self.base_url}")
        
        # Test new features
        self.test_email_registration()
        self.test_email_login()
        self.test_ship_types_api()
        self.test_diamond_currency()
        self.test_admin_panel_access()
        self.test_admin_gift_functionality()
        self.test_battle_enemies_api()
        self.test_ship_repair_functionality()
        
        # Print summary
        print(f"\n📊 New Features Test Summary:")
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
    tester = NewFeaturesAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())