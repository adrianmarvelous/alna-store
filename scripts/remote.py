"""Jalankan perintah di server via SSH memakai konfigurasi `.env.deploy`.

Pemakaian:
    python scripts/remote.py "ls -la"

Kredensial dibaca dari `.env.deploy` (gitignored). Jika DEPLOY_PASSWORD kosong,
autentikasi memakai SSH key dari `~/.ssh`.
"""

import io
import os
import re
import sys

import paramiko

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_config() -> dict[str, str]:
    path = os.path.join(ROOT, ".env.deploy")
    if not os.path.exists(path):
        raise SystemExit(".env.deploy tidak ditemukan. Salin dari .env.deploy.example")

    config: dict[str, str] = {}
    for line in io.open(path, encoding="utf-8").read().splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        match = re.match(r"^([A-Za-z_]+)\s*=\s*(.*)$", line)
        if match:
            config[match.group(1)] = match.group(2).strip().strip('"').strip("'")

    return config


def connect(config: dict[str, str]) -> paramiko.SSHClient:
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    host = config["DEPLOY_HOST"]
    port = int(config.get("DEPLOY_PORT", "22") or 22)
    user = config["DEPLOY_USER"]
    password = config.get("DEPLOY_PASSWORD") or None

    kwargs = {
        "hostname": host,
        "port": port,
        "username": user,
        "timeout": 25,
        "banner_timeout": 25,
        "auth_timeout": 25,
    }

    if password:
        kwargs["password"] = password
        kwargs["look_for_keys"] = False
        kwargs["allow_agent"] = False
    else:
        kwargs["key_filename"] = os.path.expanduser("~/.ssh/id_ed25519")

    client.connect(**kwargs)

    return client


def run(client: paramiko.SSHClient, command: str) -> int:
    _, stdout, stderr = client.exec_command(command, timeout=300)
    out = stdout.read().decode("utf-8", "replace")
    err = stderr.read().decode("utf-8", "replace")
    code = stdout.channel.recv_exit_status()

    if out:
        sys.stdout.write(out if out.endswith("\n") else out + "\n")
    if err:
        sys.stderr.write(err if err.endswith("\n") else err + "\n")

    return code


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2

    client = connect(load_config())
    try:
        return run(client, " ".join(sys.argv[1:]))
    finally:
        client.close()


if __name__ == "__main__":
    raise SystemExit(main())
