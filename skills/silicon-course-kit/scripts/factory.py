"""Legacy CLI for previously delivered lesson READMEs. New jobs use course.py."""
import runpy
from pathlib import Path

if __name__ == "__main__":
    runpy.run_path(str(Path(__file__).with_name("course.py")), run_name="__main__")
