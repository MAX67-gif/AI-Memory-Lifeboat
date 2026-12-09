"""Pure synthetic fixture and evidence validator tests; no browser required."""
import importlib.util
import json
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('r31', Path(__file__).resolve().parents[1] / 'tools/profile_print_r31.py')
r31 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(r31)


class ResearchContract(unittest.TestCase):
    def test_fixed_fixture_and_exact_lengths(self):
        raw, tokens = r31.fixture(700, 8000)
        self.assertEqual(raw, r31.fixture(700, 8000)[0])
        mapping = json.loads(raw)[0]['mapping']
        self.assertEqual(len(mapping), 700)
        for i, node in enumerate(mapping.values(), 1):
            text = node['message']['content']['parts'][0]
            self.assertEqual(len(text), 8000)
            self.assertTrue(text.startswith(f'R31START{i:04d} '))
            self.assertTrue(text.endswith(f' R31END{i:04d}'))
        self.assertLess(len(raw), 64 * 1024**2)
        self.assertEqual(tokens, sum(n['message']['content']['parts'][0].count('R31BODY') for n in mapping.values()))

    def test_invalid_fixture_rejected(self):
        for n, chars in [(0,8000),(701,8000),(20,8001)]:
            with self.assertRaises(ValueError):
                r31.fixture(n, chars)

    def test_pdf_marker_and_body_validation(self):
        raw, tokens = r31.fixture(20, 1200)
        text = '1-20 / 20\n' + '\n'.join(n['message']['content']['parts'][0] for n in json.loads(raw)[0]['mapping'].values())
        self.assertTrue(r31.verify_text(text,20,tokens)['valid'])
        for corrupt in [text.replace('R31START0002','R31START0001'),text.replace('R31END0003',''),
                        text.replace('R31BODY','',1),text.replace('1-20 / 20','1-19 / 20'),text+r31.UNSELECTED,
                        text.replace('R31START0001','TEMP').replace('R31START0002','R31START0001').replace('TEMP','R31START0002')]:
            self.assertFalse(r31.verify_text(corrupt,20,tokens)['valid'])


if __name__ == '__main__':
    unittest.main()
