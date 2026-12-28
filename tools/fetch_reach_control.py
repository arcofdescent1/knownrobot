"""Paired FetchReach-v4 control experiment. See docs/evaluation.md for versions."""
import csv
import sys

import gymnasium as gym
import gymnasium_robotics
import numpy as np

gym.register_envs(gymnasium_robotics)
env = gym.make("FetchReach-v4", max_episode_steps=50)
out = csv.writer(sys.stdout, lineterminator="\n")
out.writerow(["seed", "control", "steps", "initial_m", "final_m", "final_success"])
try:
    for seed in range(20):
        for control in ("zero", "feedback"):
            obs, _ = env.reset(seed=seed)
            def error():
                return obs["desired_goal"] - obs["achieved_goal"]
            initial = np.linalg.norm(error())
            for step in range(1, 51):
                action = np.zeros(4, dtype=np.float32)
                if control == "feedback":
                    action[:3] = np.clip(10 * error(), -1, 1)
                obs, _, terminated, truncated, info = env.step(action)
                if terminated or truncated:
                    break
            out.writerow([seed, control, step, round(initial, 6),
                          round(np.linalg.norm(error()), 6), int(info["is_success"])])
finally:
    env.close()
