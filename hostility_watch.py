"""Live view of hostility_score.py: python3.12 hostility_watch.py   (Ctrl-C closes the view, not the scoring)"""
import json
import re
import shutil
import subprocess
import sys
import textwrap
import time
from collections import deque
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data/scores/hostility_v0.1_an"
BLUE, RED, GREY, BOLD, OFF = "\x1b[38;5;111m", "\x1b[38;5;210m", "\x1b[38;5;245m", "\x1b[1m", "\x1b[0m"
seen, battery = deque(maxlen=60), ("", 0.0)


def power() -> str:
    global battery
    if time.time() - battery[1] > 20:
        text = subprocess.run(["pmset", "-g", "batt"], capture_output=True, text=True).stdout
        charge = re.search(r"\d+%", text)
        battery = (f"{charge[0] if charge else '?'} {'plugged in' if 'AC Power' in text else 'on battery'}", time.time())
    return battery[0]


def clock(seconds: float) -> str:
    return f"{int(seconds // 3600)}h {int(seconds % 3600 // 60):02d}m" if seconds >= 3600 else f"{int(seconds // 60)}m {int(seconds % 60):02d}s"


def screen(now: dict) -> list[str]:
    width = max(30, min(shutil.get_terminal_size().columns - 4, 90))
    done, total = now["done"], now["total"]
    if not seen or seen[-1][1] != done:
        if seen and done < seen[-1][1]:
            seen.clear()
        seen.append((now["at"], done))
    speed = (seen[-1][1] - seen[0][1]) / (seen[-1][0] - seen[0][0]) if len(seen) > 1 else done / max(1, now["at"] - now["began"])
    steps = [(b[1] - a[1]) / max(0.01, b[0] - a[0]) for a, b in zip(seen, list(seen)[1:])]
    top = max(steps, default=1) or 1
    graph = "".join("▁▂▃▄▅▆▇█"[min(7, int(step / top * 7.99))] for step in steps[-(width - 14):])
    filled, quiet = int(width * done / total), time.time() - now["at"]
    state = now["state"] if now["state"] != "scoring" or quiet < 45 else f"no news for {clock(quiet)}, it may have stopped"
    lines = [f"{BOLD}HOSTILITY SCORING{OFF}  {GREY}{state}{OFF}", "", f"{BLUE}{'█' * filled}{GREY}{'░' * (width - filled)}{OFF}",
             f"{BOLD}{done / total:.1%}{OFF}   {done:,} of {total:,} sentences", ""]
    lines += [f"Time left     {BOLD}{clock((total - done) / speed) if speed and done < total else '-'}{OFF}", f"Running for   {clock(now['at'] - now['began'])}", f"Speed         {speed:.0f} sentences/s", f"              {BLUE}{graph}{OFF}",
              f"Attacks found {RED}{now['attacks']:,}{OFF}  {GREY}(all runs, before checks){OFF}", f"Free disk     {shutil.disk_usage(OUT).free / 1e9:.1f} GB  {GREY}(stops below 0.7){OFF}", f"Battery       {power()}", ""]
    if now["latest"]:
        lines += [f"{GREY}Latest sentence flagged as an attack{OFF}"] + [f"{RED}│{OFF} {line}" for line in textwrap.wrap(now["latest"], width - 2)[:5]]
    return lines + ["", f"{GREY}Ctrl-C closes this view, not the scoring{OFF}"]


def main() -> None:
    print("\x1b[?1049h\x1b[?25l", end="")
    try:
        while True:
            path = OUT / "progress.json"
            lines = screen(json.loads(path.read_text(encoding="utf-8"))) if path.exists() else ["Waiting for the scoring to start…"]
            height = shutil.get_terminal_size().lines - 1
            print("\x1b[H" + "\n".join(f"  {line}\x1b[K" for line in lines[:height]) + "\x1b[J", end="", flush=True)
            if "--once" in sys.argv:
                break
            time.sleep(1)
    except KeyboardInterrupt:
        pass
    finally:
        print("\x1b[?25h\x1b[?1049l", end="", flush=True)


if __name__ == "__main__":
    main()
