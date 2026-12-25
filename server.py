"""Local test server. Serves site/ and imitates the Google Sheets backend with a CSV file.

Run:  python3 server.py   then open http://localhost:8000
Only reachable from this computer. Not used once deployed.
"""
import csv
import json
import threading
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).parent
RESPONSES = ROOT / "data" / "responses.csv"
FIELDS = ["phone", "firstName", "lastName", "guestType", "attending", "count", "stay",
          "travelPlan", "travel", "arrivalDate", "arrivalTime", "note", "submitted"]
LOCK = threading.Lock()


def clean(value, limit):
    """Trim, and stop spreadsheets from treating guest text as a formula."""
    text = str(value or "").strip()[:limit]
    return "'" + text if text.startswith(("=", "+", "-", "@")) else text


def error(message):
    return {"ok": False, "error": message}


def phone_key(value):
    """The last ten digits identify a guest, however the number was typed."""
    digits = "".join(c for c in str(value or "") if c in "0123456789")
    return digits[-10:] if len(digits) >= 10 else ""


def load_rows():
    if not RESPONSES.exists():
        return []
    with RESPONSES.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def handle(body):
    if body.get("hp_check"):  # hidden field that only bots fill in
        return {"ok": True}

    phone = phone_key(body.get("phone"))
    first = clean(body.get("firstName"), 60)
    rows = load_rows()
    found = next((r for r in rows if r["phone"] == phone), None)
    same_person = found and found["firstName"].casefold() == first.casefold()

    if body.get("action") == "lookup":
        # Earlier answers are only shown when both the number and first name match.
        return {"ok": True, "reply": found if phone and same_person else None}

    row = dict.fromkeys(FIELDS, "")
    row.update(phone=phone, firstName=first, lastName=clean(body.get("lastName"), 60))
    if not row["firstName"] or not row["lastName"]:
        return error("Please tell us your first and last name.")
    if not phone:
        return error("Please enter a phone number with at least 10 digits.")
    if found and not same_person:
        return error("That number already has a reply under a different first name.")
    if body.get("guestType") not in ("bachelor", "family"):
        return error("Please choose Bachelor or Family.")
    if body.get("attending") not in ("yes", "no"):
        return error("Please tell us whether you're coming.")
    row.update(guestType=body["guestType"], attending=body["attending"])

    if row["attending"] == "yes":
        count = "1" if row["guestType"] == "bachelor" else str(body.get("count", ""))
        if count not in ("1", "2", "3", "4"):
            return error("Please choose how many are coming.")
        stay = body.get("stay")
        if stay not in ("yes", "no"):
            return error("Please tell us whether you need a stay.")
        plan = body.get("travelPlan")
        if plan not in ("planned", "later"):
            return error("Have you planned your travel yet?")
        row.update(count=count, stay=stay, travelPlan=plan)
        if plan == "planned":
            if body.get("travel") not in ("road", "flight", "train"):
                return error("Please tell us how you're getting here.")
            date, time = clean(body.get("arrivalDate"), 10), clean(body.get("arrivalTime"), 5)
            if not date or not time:
                return error("Please tell us when you'll arrive.")
            row.update(travel=body["travel"], arrivalDate=date, arrivalTime=time)

    row["note"] = clean(body.get("note"), 1000)
    row["submitted"] = datetime.now().isoformat(timespec="seconds")

    # One reply per phone number: a second submission replaces the first.
    others = [r for r in rows if r["phone"] != phone]
    RESPONSES.parent.mkdir(exist_ok=True)
    with RESPONSES.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(others + [row])
    return {"ok": True}


class Handler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/api":
            return self.send_error(404)
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 < length <= 10_000:
                raise ValueError
            body = json.loads(self.rfile.read(length))
            if not isinstance(body, dict):
                raise ValueError
        except ValueError:
            return self.send_error(400)
        with LOCK:
            payload = json.dumps(handle(body)).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8000), partial(Handler, directory=str(ROOT / "site")))
    print("Open http://localhost:8000  (Ctrl+C to stop)")
    server.serve_forever()
