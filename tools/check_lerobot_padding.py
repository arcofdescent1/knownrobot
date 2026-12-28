"""Run from a LeRobot checkout containing both pins. Requires torch and numpy."""
import ast
from collections.abc import Sequence
from types import SimpleNamespace
from subprocess import check_output

import numpy as np
import torch

print(torch.__version__, np.__version__)
for rev, mask in [
    ("aa2cdaeffedf0919f8a9e3ca26fa21d5fdbb3cea", "action_is_pad"),
    ("28f77e99b34ad1fd28c52a09a82aedcf83f4f430", "pad.time.action"),
]:
    def source(path):
        return ast.parse(check_output(["git", "show", rev + ":src/lerobot/" + path + ".py"]))

    ns = dict(np=np, torch=torch, Sequence=Sequence)
    if mask.startswith("pad."):
        ns["PAD_TIME"] = next(ast.literal_eval(n.value) for n in
            source("utils/constants").body if isinstance(n, ast.Assign)
            and getattr(n.targets[0], "id", None) == "PAD_TIME")
    for module, name in [("utils", "delta_window"), ("dataset_reader", "_get_query_indices")]:
        fn, = [n for n in ast.walk(source("datasets/" + module))
               if isinstance(n, ast.FunctionDef) and n.name == name]
        exec(compile(ast.Module(body=[fn], type_ignores=[]), module, "exec"), ns)

    reader = SimpleNamespace(delta_indices={"action": [0, 1, 2]},
        _meta=SimpleNamespace(episodes=[dict(dataset_from_index=10, dataset_to_index=14)]))
    for anchor, expected, bits in [(11,[11,12,13],[0,0,0]), (12,[12,13,13],[0,0,1]),
                                    (13,[13,13,13],[0,1,1])]:
        rows, flags = ns["_get_query_indices"](reader, anchor, 0)
        assert rows["action"] == expected and flags[mask].tolist() == bits
        print(rev[:8], anchor, rows["action"], mask, flags[mask].tolist())
