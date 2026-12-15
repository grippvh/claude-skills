#!/usr/bin/env -S uv run --quiet --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["bring-api>=1.1.2,<2"]
# ///
"""Offline checks for bring.py's pure helpers. Run: ./test_bring.py (no network, no account)."""
import importlib.util
import pathlib
from types import SimpleNamespace as L

spec = importlib.util.spec_from_file_location("bring", pathlib.Path(__file__).with_name("bring.py"))
bring = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bring)


def exits(fn, *args) -> str:
    try:
        fn(*args)
    except SystemExit as e:
        return str(e)
    raise AssertionError("expected sys.exit")


home, cyprus = L(name="Zuhause", listUuid="a"), L(name="Kypros", listUuid="b")

assert bring.parse_item("Milch") == ("Milch", "")
assert bring.parse_item(" Rinderfilet : 500 g ") == ("Rinderfilet", "500 g")
assert bring.parse_item("Uhrzeit:10:30") == ("Uhrzeit", "10:30")  # split on the first colon only

assert bring.pick_list([home, cyprus], None, "b") is cyprus      # account default
assert bring.pick_list([home], None, "zzz") is home               # no default, one list → that list
assert "pass --list" in exits(bring.pick_list, [home, cyprus], None, "zzz")  # no default, several → ask
assert bring.pick_list([home, cyprus], "zuHAUSE", "b") is home   # name match ignores case
assert "Available: Zuhause, Kypros" in exits(bring.pick_list, [home, cyprus], "Urlaub", "a")
assert "2 lists are named" in exits(bring.pick_list, [home, L(name="zuhause", listUuid="c")], "Zuhause", "a")

print("bring.py: all checks passed")
