# ViPER

**Visibility-Aware Perception-Robust Reinforcement Learning for Aerial Visuomotor Navigation**

[Project website](https://yuhangzhang.com/Viper_Web/) · [Flight replays](https://yuhangzhang.com/Viper_Web/#flights) · [Experimental results](https://yuhangzhang.com/Viper_Web/#results)

ViPER uses a monocular RGB camera to navigate around obstacles. Its flight policy has 276,659 parameters and requires no depth input during flight.

This repository hosts the interactive project website. Explore the training framework, compare flight platforms, and follow recorded flights through a forest and a parking garage.

## Local preview

Run `python -m http.server 8000 --bind 127.0.0.1` from the repository root and open [localhost:8000](http://localhost:8000/).

The hardware model attribution is in [model-license.txt](model-license.txt).
