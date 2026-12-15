#!/usr/bin/env -S uv run --quiet --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["bring-api>=1.1.2,<2"]
# ///
"""Bring! shopping list CLI (unofficial API via the bring-api package).

  bring.py lists
  bring.py show   [--list NAME]
  bring.py add    [--list NAME] "Milch" "Rinderfilet:500 g" ...
  bring.py done   [--list NAME] "Milch" ...      # move to "recently purchased"
  bring.py remove [--list NAME] "Milch" ...      # delete completely

Item syntax is "name" or "name:specification" (split on the first colon).
Credentials: BRING_EMAIL / BRING_PASSWORD env vars, else macOS Keychain item
with service "bring" (account = email, password = password).
"""
import argparse
import asyncio
import os
import re
import subprocess
import sys

import aiohttp
from bring_api import Bring, BringItemOperation
from bring_api.exceptions import BringAuthException, BringException

OPS = {"add": BringItemOperation.ADD, "done": BringItemOperation.COMPLETE, "remove": BringItemOperation.REMOVE}


def credentials() -> tuple[str, str]:
    email, password = os.environ.get("BRING_EMAIL"), os.environ.get("BRING_PASSWORD")
    if email and password:
        return email, password
    try:
        attrs = subprocess.run(["security", "find-generic-password", "-s", "bring"],
                               capture_output=True, text=True, check=True).stdout
        password = subprocess.run(["security", "find-generic-password", "-s", "bring", "-w"],
                                  capture_output=True, text=True, check=True).stdout.strip()
        email = re.search(r'"acct"<blob>="([^"]+)"', attrs).group(1)
        return email, password
    except (subprocess.CalledProcessError, AttributeError, FileNotFoundError):
        sys.exit("No credentials. Set BRING_EMAIL/BRING_PASSWORD or run:\n"
                 "  security add-generic-password -s bring -a YOUR_EMAIL -w")


def pick_list(lists, name: str | None, default_uuid: str):
    if name:
        hits = [l for l in lists if l.name.casefold() == name.casefold()]
        if not hits:
            sys.exit(f"No list named {name!r}. Available: {', '.join(l.name for l in lists)}")
        if len(hits) > 1:
            sys.exit(f"{len(hits)} lists are named {name!r}; rename one in the app first.")
        return hits[0]
    default = next((l for l in lists if l.listUuid == default_uuid), None)
    if default:
        return default
    if len(lists) == 1:
        return lists[0]
    sys.exit(f"No default list in this account; pass --list. Available: {', '.join(l.name for l in lists)}")


def parse_item(raw: str) -> tuple[str, str]:
    name, _, spec = raw.partition(":")
    return name.strip(), spec.strip()


async def main(args) -> None:
    async with aiohttp.ClientSession() as session:
        bring = Bring(session, *credentials())
        try:
            auth = await bring.login()
        except BringAuthException:
            sys.exit("Bring! login failed: wrong email/password (Google/Apple sign-in accounts need a password set in the app).")
        lists = (await bring.load_lists()).lists
        if not lists:
            sys.exit("This Bring! account has no lists. Create one in the app first.")

        if args.cmd == "lists":
            for l in lists:
                print(f"{l.name}{'  (default)' if l.listUuid == auth.bringListUUID else ''}")
            return

        target = pick_list(lists, args.list, auth.bringListUUID)

        if args.cmd in OPS:
            items = [parse_item(i) for i in args.items]
            if args.cmd != "add":
                # done/remove need the stored itemId + uuid, so match against what's on the list
                current = (await bring.get_list(target.listUuid)).items
                # an item can sit on both lists; the open (purchase) entry wins
                by_name = {p.itemId.casefold(): p for p in current.recently + current.purchase}
                missing = [n for n, _ in items if n.casefold() not in by_name]
                if missing:
                    sys.exit(f"Not on '{target.name}': {', '.join(missing)}")
                changes = [{"itemId": by_name[n.casefold()].itemId, "spec": by_name[n.casefold()].specification,
                            "uuid": by_name[n.casefold()].uuid} for n, _ in items]
            else:
                changes = [{"itemId": n, "spec": s} for n, s in items]
            await bring.batch_update_list(target.listUuid, changes, OPS[args.cmd])
            print(f"{args.cmd}: {len(changes)} item(s) on '{target.name}'")

        # show the list after every command so the result is visible
        data = (await bring.get_list(target.listUuid)).items
        print(f"# {target.name}")
        for p in data.purchase:
            print(f"- {p.itemId}{f' ({p.specification})' if p.specification else ''}")
        if not data.purchase:
            print("(empty)")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("lists")
    sub.add_parser("show").add_argument("--list")
    for cmd in OPS:
        p = sub.add_parser(cmd)
        p.add_argument("--list")
        p.add_argument("items", nargs="+")
    try:
        asyncio.run(main(ap.parse_args()))
    except BringException as e:
        sys.exit(f"Bring! API error: {e}")
