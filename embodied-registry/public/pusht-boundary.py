"""Run once per LeRobot release with a pinned local snapshot. Outputs JSON on stdout."""
import hashlib
import json
import os
import sys
from importlib.metadata import version
from pathlib import Path
from tempfile import TemporaryDirectory

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["HF_DATASETS_DISABLE_PROGRESS_BARS"] = "1"
from lerobot.datasets.lerobot_dataset import LeRobotDataset
import pyarrow.parquet as pq

PIN = "7628202a2180972f291ba1bc6723834921e72c19"
files = {
    "data/chunk-000/file-000.parquet": "9ABC0431F12D10C33B5B37B1BF1E6E557C8AE1C8C29FB86658969E48FCBBBF01",
    "meta/episodes/chunk-000/file-000.parquet": "BC1226F33D3D1635EC1954F9942073709BE8E106FDE5F4F16B9D52EDC4E0EBC4",
    "meta/info.json": "0B46BECC21AD92B117DA1E95DAF44110BB21D0BDE75638B4AD167C8CCD959D38",
    "meta/stats.json": "2A58F97DF48893274C587FDF09F5CECB31FE385B1E188A82197A8972CCFB9D6D",
    "meta/tasks.parquet": "95535F5152771BC0A6AB0FD93D23D7C1FECD9B7A13DC117852DFDD94F5B2C711",
}

def run(source, root):
    for name, digest in files.items():
        data = (source / name).read_bytes()
        if hashlib.sha256(data).hexdigest().upper() != digest:
            raise ValueError(f"Unexpected file at {name}. Use lerobot/pusht {PIN}")
        dest = root / name
        dest.parent.mkdir(exist_ok=True, parents=True)
        dest.write_bytes(data)
    meta = root / "meta/info.json"
    info = json.loads(meta.read_bytes())
    info["features"].pop("observation.image")
    meta.write_text(json.dumps(info), encoding="utf8")
    ep = pq.read_table(root / "meta/episodes/chunk-000/file-000.parquet").slice(0, 1).to_pylist()[0]
    assert (ep["episode_index"], ep["dataset_from_index"], ep["dataset_to_index"], info["fps"]) == (0, 0, 161, 10)
    cases = []
    for width in (3, 16):
        ds = LeRobotDataset("lerobot/pusht", root=root, revision=PIN, download_videos=False,
                            delta_timestamps={"action": [i / 10 for i in range(width)]})
        for anchor in (158, 159, 160):
            sample = ds[anchor]
            assert int(sample["index"]) == anchor and int(sample["episode_index"]) == 0
            assert "pad.time.action" not in sample
            mask = sample["action_is_pad"].tolist()
            x = sample["action"][:, 0].tolist()
            assert x == [[159, 161, 164][min(anchor + i, 160) - 158] for i in range(width)]
            assert mask == [anchor + i > 160 for i in range(width)]
            cases.append(dict(width=width, anchor=anchor, action_x=x, action_is_pad=mask))
    return dict(dataset="lerobot/pusht", revision=PIN, episode=0, fps=10, omitted="observation.image",
                packages={p: version(p) for p in ("lerobot","torch","datasets","pyarrow","numpy","pandas","draccus")},
                cases=cases)

if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable Python assertions")
    with TemporaryDirectory() as tmp:
        print(json.dumps(run(Path(sys.argv[1]), Path(tmp)), indent=2))
