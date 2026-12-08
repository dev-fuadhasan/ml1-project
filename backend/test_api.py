import unittest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)
examples = [
    {
        "Stress Level (1-10)": 1,
        "Sleep Hours": 6.2,
        "Caffeine Intake (mg/day)": 200,
        "Age": 46,
        "Family History of Anxiety": "Yes",
        "Alcohol Consumption (drinks/week)": 8,
        "Diet Quality (1-10)": 8,
        "Physical Activity (hrs/week)": 5.7,
        "Occupation": "Nurse",
        "Recent Major Life Event": "No"
    },
    {
        "Stress Level (1-10)": 10,
        "Sleep Hours": 6,
        "Caffeine Intake (mg/day)": 181,
        "Age": 29,
        "Family History of Anxiety": "No",
        "Alcohol Consumption (drinks/week)": 10,
        "Diet Quality (1-10)": 7,
        "Physical Activity (hrs/week)": 2.7,
        "Occupation": "Artist",
        "Recent Major Life Event": "Yes"
    },
    {
        "Stress Level (1-10)": 9,
        "Sleep Hours": 5,
        "Caffeine Intake (mg/day)": 420,
        "Age": 29,
        "Family History of Anxiety": "Yes",
        "Alcohol Consumption (drinks/week)": 9,
        "Diet Quality (1-10)": 4,
        "Physical Activity (hrs/week)": 0.3,
        "Occupation": "Scientist",
        "Recent Major Life Event": "No"
    }
]

class ApiTest(unittest.TestCase):
    def test_health(self):
        response = client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["model_version"], "multiclass-v1")
        self.assertEqual(set(response.json()["classes"]), {"0", "1", "2"})

    def test_predictions(self):
        names = ["Low anxiety score", "Moderate anxiety score", "High anxiety score"]
        for expected, sample in enumerate(examples):
            with self.subTest(expected=expected):
                response = client.post("/predict", json=sample)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json()["prediction"], expected)
                self.assertEqual(response.json()["classification"], names[expected])
                self.assertEqual(response.json()["model_version"], "multiclass-v1")

    def test_invalid(self):
        self.assertEqual(client.post("/predict", json={**examples[0], "Age": 100}).status_code, 422)
        self.assertEqual(client.post("/predict", json={**examples[0], "Occupation": "Unknown"}).status_code, 422)
        self.assertEqual(client.post("/predict", json={}).status_code, 422)

    def test_production_cors(self):
        response = client.options("/predict", headers={
            "Origin": "https://anxiety-classifier.vercel.app",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type"
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["access-control-allow-origin"], "https://anxiety-classifier.vercel.app")

if __name__ == "__main__":
    unittest.main()
