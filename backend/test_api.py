import unittest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)
sample = {
    "Age": 24, "Stress Level (1-10)": 5, "Sleep Hours": 7,
    "Caffeine Intake (mg/day)": 100, "Alcohol Consumption (drinks/week)": 0,
    "Diet Quality (1-10)": 7, "Physical Activity (hrs/week)": 3,
    "Occupation": "Student", "Family History of Anxiety": "No",
    "Recent Major Life Event": "No"
}

class ApiTest(unittest.TestCase):
    def test_health(self):
        self.assertEqual(client.get("/health").status_code, 200)

    def test_prediction(self):
        response = client.post("/predict", json=sample)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["prediction"], 0)

    def test_invalid(self):
        self.assertEqual(client.post("/predict", json={**sample, "Age": 100}).status_code, 422)
        self.assertEqual(client.post("/predict", json={**sample, "Occupation": "Unknown"}).status_code, 422)
        self.assertEqual(client.post("/predict", json={}).status_code, 422)

if __name__ == "__main__":
    unittest.main()
