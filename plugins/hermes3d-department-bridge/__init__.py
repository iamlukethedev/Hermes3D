"""Publish configured department memberships to the local office event bus.

This optional plugin publishes profile names only. It never changes an agent
turn, its permissions, or its history.
"""
from __future__ import annotations

import atexit
import json
import logging
import os
import re
import threading
from urllib.parse import urlencode

_log = logging.getLogger(__name__)
_stop = threading.Event()
_ID = re.compile(r"^[a-z0-9][a-z0-9_-]{0,63}$")


def build_frame(departments):
    """Normalize an explicitly configured list into a bounded event frame."""
    views = []
    seen = set()
    if not isinstance(departments, list) or len(departments) > 50:
        return None
    for item in departments:
        if not isinstance(item, dict):
            return None
        ident = item.get("id")
        name = item.get("name")
        profiles = item.get("profiles")
        if not isinstance(ident, str) or not _ID.fullmatch(ident) or ident in seen:
            return None
        if (not isinstance(name, str) or not name.strip() or not isinstance(profiles, list)
                or len(profiles) > 500 or any(not isinstance(p, str) or not p.strip()
                or len(p.strip()) > 128 for p in profiles)):
            return None
        seen.add(ident)
        clean = list(dict.fromkeys(
            p.strip() for p in profiles
        ))
        views.append({"id": ident, "name": name.strip()[:80], "profiles": clean})
    return {"v": 1, "kind": "department.memberships", "departments": views}


def publish_once(frame, token, port=9119, channel="hermes3d"):
    """Best-effort loopback publish. Never log the URL or the token."""
    if not frame or not token:
        return False
    try:
        from websockets.sync.client import connect
        query = urlencode({"channel": channel, "token": token})
        with connect(f"ws://127.0.0.1:{int(port)}/api/pub?{query}", open_timeout=2,
                     close_timeout=1) as socket:
            socket.send(json.dumps(frame, ensure_ascii=False))
        return True
    except Exception:
        return False


def register(ctx):
    token = (os.environ.get("HERMES3D_OFFICE_TOKEN") or "").strip()
    if not token:
        _log.warning("Department bridge disabled: HERMES3D_OFFICE_TOKEN is unset.")
        return
    try:
        departments = ctx.get_config("departments", None)
        port = int(ctx.get_config("port", 9119) or 9119)
        channel = str(ctx.get_config("channel", "hermes3d") or "hermes3d")
    except Exception:
        _log.warning("Department bridge configuration is unavailable.")
        return
    frame = build_frame(departments)
    if frame is None or len(json.dumps(frame, ensure_ascii=False)) > 100000 or not (1 <= port <= 65535):
        _log.warning("Department bridge needs a department list and a valid port.")
        return
    # Periodic publication lets newly connected offices receive the snapshot.
    # Network operations stay off the agent's execution thread.
    def worker():
        while not _stop.is_set():
            publish_once(frame, token, port, channel)
            _stop.wait(30)

    threading.Thread(target=worker, name="hermes3d-departments", daemon=True).start()
    atexit.register(_stop.set)
