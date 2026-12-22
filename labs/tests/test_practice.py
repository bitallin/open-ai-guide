import ast
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from practice import create, TASKS


class Exercises(TestCase):
    def test_only_target_functions_are_removed(self):
        for track, (module, tasks) in TASKS.items():
            with self.subTest(track=track), TemporaryDirectory() as tmp:
                dest = Path(tmp) / track
                create(track, dest)
                with self.assertRaises(FileExistsError):
                    create(track, dest)
                source = dest / "lab" / (module + ".py")
                tree = ast.parse(source.read_text())
                stubs = {node.name for node in tree.body if isinstance(node, ast.FunctionDef)
                         and len(node.body) == 1 and isinstance(node.body[0], ast.Raise)}
                self.assertEqual(stubs, set(tasks))
                self.assertTrue((dest / "tests" / f"test_{module}.py").exists())
