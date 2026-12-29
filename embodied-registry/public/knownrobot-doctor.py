"""KnownRobot offline diagnostics. Python 3.10+, standard library only."""
import argparse
import importlib.metadata
import json
from pathlib import Path
import platform
import re
import sys

LIMIT = 1024 * 1024
FIELDS = ("type", "model_type", "fps", "chunk_size", "n_action_steps", "n_obs_steps",
          "codebase_version", "robot_type", "normalization_mapping", "input_features",
          "output_features", "input_shapes", "output_shapes", "features")
BOUNDARY = "Metadata only. No code, weights or robot actions executed. Review before sharing."


def load(path):
    source = Path(path)
    if not source.is_file():
        raise ValueError("Expected a regular JSON file.")
    with source.open("rb") as stream:
        raw = stream.read(LIMIT + 1)
    if len(raw) > LIMIT:
        raise ValueError("Configuration exceeds 1 MiB.")
    def unique(pairs):
        result = dict(pairs)
        if len(result) != len(pairs):
            raise ValueError("Duplicate JSON keys.")
        return result
    data = json.loads(raw, object_pairs_hook=unique)
    json.dumps(data, allow_nan=False)
    if not isinstance(data, dict):
        raise ValueError("Expected an object.")
    return data


def inspect_config(data):
    config = data.get("policy", data)
    if not isinstance(config, dict):
        raise ValueError("Invalid policy.")
    result = {}
    for key in FIELDS:
        if key not in config:
            continue
        value = config[key]
        if key.endswith(("features", "shapes")):
            if not isinstance(value, dict) or len(value) > 128:
                raise ValueError("Invalid feature map.")
            for name, spec in value.items():
                if not re.fullmatch(r"[\w.-]{1,96}", name):
                    raise ValueError("Unsupported feature name.")
                dims = spec.get("shape") if isinstance(spec, dict) else spec
                if not isinstance(dims, list) or not dims or not all(type(n) is int and n > 0 for n in dims):
                    raise ValueError("Invalid feature dimensions.")
                result[key + "/" + name] = dims
        elif key == "normalization_mapping":
            if not isinstance(value, dict):
                raise ValueError("Invalid normalization mapping.")
            for name, method in value.items():
                if re.fullmatch(r"[\w.-]{1,64}", name) and isinstance(method, str) and re.fullmatch(r"[\w.-]{1,64}", method):
                    result[key + "/" + name] = method
        elif key in ("fps", "chunk_size", "n_action_steps", "n_obs_steps"):
            if type(value) not in (int, float) or value <= 0 or (key != "fps" and type(value) is not int):
                raise ValueError("Invalid timing field.")
            result[key] = value
        elif isinstance(value, str) and re.fullmatch(r"[\w.-]{1,64}", value):
            result[key] = value
    if not result:
        raise ValueError("No supported metadata.")
    return result


def analyze(data, reference=None):
    fields = inspect_config(data)
    versions = {"python": platform.python_version(), "os": platform.system()}
    for package in ("lerobot", "torch", "numpy", "transformers"):
        try:
            versions[package] = importlib.metadata.version(package)
        except importlib.metadata.PackageNotFoundError:
            versions[package] = "not detected"
    warnings, changes, patch = [], [], []
    if "fps" not in fields:
        warnings.append("Rate unknown. Check the command clock separately from dataset FPS.")
    if not any("/" in k and not k.startswith("normalization") for k in fields):
        warnings.append("No feature dimensions found. Inspect the processor.")
    if fields.get("n_action_steps", 0) > fields.get("chunk_size", float("inf")):
        warnings.append("Action steps exceed chunk size. Check the training configuration.")
    if reference is not None:
        target = inspect_config(reference)
        prefix = "/policy/" if "policy" in data else "/"
        if ("features" in data) != ("features" in reference):
            raise ValueError("Use two policy configs or two dataset info files.")
        for key in sorted(fields.keys() | target.keys()):
            if fields.get(key) != target.get(key):
                changes.append({"field": key, "local": fields.get(key), "reference": target.get(key)})
        # Only propose restoring existing scheduling values from the operator's reference.
        same = (fields.get("type") or fields.get("model_type"))
        left = data.get("policy", data)
        right = reference.get("policy", reference)
        def unchanged(obj):
            return {k: v for k, v in obj.items() if k not in ("n_action_steps", "n_obs_steps")}

        def outer(obj):
            return dict(obj, policy=None) if "policy" in obj else None

        if outer(data) == outer(reference) and unchanged(left) == unchanged(right) and "n_action_steps" in target and same and same == (target.get("type") or target.get("model_type")) and all(
            c["field"] in ("n_action_steps", "n_obs_steps") for c in changes
        ) and target.get("n_action_steps", 0) <= target.get("chunk_size", 0) and "chunk_size" in target:
            for item in changes:
                if item["local"] is not None and item["reference"] is not None:
                    path = prefix + item["field"]
                    patch.extend([{"op": "test", "path": path, "value": item["local"]},
                                  {"op": "replace", "path": path, "value": item["reference"]}])
        if changes:
            warnings.append("Review the reference and test offline. Never edit tensor widths to hide a mismatch.")
    return {"schema": "knownrobot-doctor/1", "environment": versions, "fields": fields,
            "warnings": warnings, "changes": changes, "review_only_patch": patch, "scope": BOUNDARY}


def options(parser):
    parser.add_argument("config", help="Local LeRobot config.json or meta/info.json")
    parser.add_argument("--reference", help="Trusted same-kind JSON file to compare against")
    parser.add_argument("--format", choices=("text", "json", "issue", "patch"), default="text")
    parser.add_argument("--strict", action="store_true", help="Exit 2 on warnings or changes")


def run(args):
    try:
        if args.format == "patch" and not args.reference:
            raise ValueError("Reference required.")
        report = analyze(load(args.config), load(args.reference) if args.reference else None)
    except (ValueError, OSError, RecursionError, TypeError, OverflowError):
        print("Could not inspect input. Use readable same-kind LeRobot JSON files (up to 1 MiB each).", file=sys.stderr)
        return 1
    if args.format in ("json", "patch"):
        print(json.dumps(report if args.format == "json" else report["review_only_patch"], indent=2))
    else:
        if args.format == "issue":
            print("## LeRobot configuration review\n\n### Reproduction\n- Public revision: [add pin]\n"
                  "- Run KnownRobot doctor on the pinned configuration.\n- Expected: [describe]\n"
                  "- Observed: [describe]\n\n### Local diagnostics")
        print(BOUNDARY)
        print("Environment:", json.dumps(report["environment"]))
        print("Supported declarations:", len(report["fields"]))
        for item in report["changes"]:
            print("-", item["field"], item["local"], "->", item["reference"])
        for warning in report["warnings"]:
            print("-", warning)
        print("Review-only replacements:", len(report["review_only_patch"]) // 2)
    return 2 if args.strict and (report["warnings"] or report["changes"]) else 0


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    options(cli)
    sys.exit(run(cli.parse_args()))
