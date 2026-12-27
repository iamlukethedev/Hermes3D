import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("department_bridge", Path(__file__).with_name("__init__.py"))
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)


class DepartmentBridgeTests(unittest.TestCase):
    def test_normalizes_and_deduplicates(self):
        frame = bridge.build_frame([
            {"id": "soc", "name": " SOC ", "profiles": ["a", "a", " b "]},
        ])
        self.assertEqual(frame["departments"], [{"id": "soc", "name": "SOC", "profiles": ["a", "b"]}])

    def test_invalid_configuration_and_empty_snapshot(self):
        self.assertIsNone(bridge.build_frame(None))
        self.assertIsNone(bridge.build_frame([{"id": "../bad", "name": "Bad", "profiles": []}]))
        self.assertIsNone(bridge.build_frame([{"id": "soc", "name": "SOC", "profiles": [None]}]))
        self.assertIsNone(bridge.build_frame([{"id": "soc", "name": "SOC", "profiles": []}] * 2))
        self.assertEqual(bridge.build_frame([])["departments"], [])
        self.assertFalse(bridge.publish_once({}, ""))


if __name__ == "__main__":
    unittest.main()
