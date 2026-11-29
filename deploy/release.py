#!/usr/bin/python3
"""Forced SSH command for the unprivileged panel publisher."""
import fcntl
import hashlib
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

ROOT = Path("/srv/subdoon-panel")
LIMIT = 128 * 1024 * 1024
URL = "https://panel.subdoon.ir"


def point(name, directory):
    temp = ROOT / (name + ".next")
    temp.unlink(missing_ok=True)
    temp.symlink_to(directory)
    temp.replace(ROOT / name)


def publish(sha, checksum):
    with tempfile.TemporaryFile() as archive:
        digest = hashlib.sha256()
        while chunk := sys.stdin.buffer.read(1024 * 1024):
            archive.write(chunk)
            digest.update(chunk)
            if archive.tell() > LIMIT:
                raise ValueError("Bundle too large")
        if digest.hexdigest() != checksum:
            raise ValueError("Bundle checksum mismatch")
        latest = subprocess.check_output(
            ["git", "ls-remote", "--exit-code", "https://github.com/iam-overcode/panel.git", "refs/heads/main"],
            timeout=30, text=True,
        ).split()[0]
        if latest != sha:
            print("Superseded by a newer main commit")
            return
        target = Path(tempfile.mkdtemp(prefix=sha + "-", dir=ROOT / "releases"))
        try:
            archive.seek(0)
            with tarfile.open(fileobj=archive, mode="r|gz") as bundle:
                total = 0
                for entry in bundle:
                    total += entry.size
                    if total > LIMIT or not (entry.isdir() or entry.isfile()):
                        raise ValueError("Invalid static bundle")
                    bundle.extract(entry, path=target, filter="data")
            index = (target / "index.html").read_bytes()
            if not re.search(rb'<script[^>]+src="/assets/[^"]+\.js"', index):
                raise ValueError("Missing Vite entry point")
            target.chmod(0o755)
            old = (ROOT / "current").resolve() if (ROOT / "current").is_symlink() else None
            older = (ROOT / "previous").resolve() if (ROOT / "previous").is_symlink() else None
            if old is not None:
                point("previous", old)
            point("current", target)
            try:
                subprocess.run(["/usr/local/lib/subdoon-panel/check.sh", URL, hashlib.sha256(index).hexdigest()], check=True, timeout=60)
            except BaseException:
                if old is not None:
                    point("current", old)
                else:
                    (ROOT / "current").unlink()
                if older is not None:
                    point("previous", older)
                else:
                    (ROOT / "previous").unlink(missing_ok=True)
                raise
        except BaseException:
            if target != (ROOT / "current").resolve():
                shutil.rmtree(target)
            raise
        for directory in (ROOT / "releases").iterdir():
            if directory.is_dir() and directory not in (target, old) and re.fullmatch(r"[0-9a-f]{40}-[\w-]+", directory.name):
                shutil.rmtree(directory)
        print("Active panel commit:", sha)


if __name__ == "__main__":
    match = re.fullmatch(r"deploy ([0-9a-f]{40}) ([0-9a-f]{64})", os.environ.get("SSH_ORIGINAL_COMMAND", ""))
    if not match:
        sys.exit("Expected a commit and artifact checksum")
    with (ROOT / "deploy.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        publish(*match.groups())
