"""Convert SNS tracker Access databases (snsptdb.mdb) into the app's SQLite file.

The desktop app only keeps recent draws, so several exports are merged: list them oldest first,
and a draw found in more than one file takes the newest file's copy.

Usage:
  python3 -I scripts/convert.py data-src/*.mdb                   # rebuild assets/prizebond.db
  python3 -I scripts/convert.py newer.mdb --update               # write remote/draws-update.json
                                                                 # with draws missing from assets/prizebond.db

The Packets table is NOT exported: it holds private dealer names and phone numbers.
"""
import csv
import io
import json
import os
import re
import sqlite3
import subprocess
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_OUT = os.path.join(ROOT, "assets", "prizebond.db")
UPDATE_OUT = os.path.join(ROOT, "remote", "draws-update.json")

CITY_FIX = {
    "Peshawer": "Peshawar", "Peshawaw": "Peshawar", "Queeta": "Quetta",
    "Haydrabad": "Hyderabad", "Hyedrabad": "Hyderabad", "Hayderabad": "Hyderabad",
    "Muzaffrabad": "Muzaffarabad", "Muzafrabad": "Muzaffarabad",
}


def export(mdb, table):
    out = subprocess.run(["mdb-export", mdb, table], check=True, capture_output=True, text=True).stdout
    return list(csv.DictReader(io.StringIO(out)))


def clean_city(raw):
    city = re.split(r"\s+Ayaz", raw)[0].strip(" \\")
    return CITY_FIX.get(city, city)


def clean_date(raw):
    return datetime.strptime(raw.split()[0], "%m/%d/%y").strftime("%Y-%m-%d")


def load(mdb):
    types = [
        {"id": int(r["BondTypeID"]), "value": int(r["Value"]),
         "first_prize": int(r["FirstPrize"]), "second_prize": int(r["SecondPrize"]),
         "third_prize": int(r["ThirdPrize"]), "first_count": int(r["FirstPrizes"]),
         "second_count": int(r["SecondPrizes"]), "third_count": int(r["ThirdPrizes"])}
        for r in export(mdb, "PrizeBonds")
    ]
    draws = [
        {"id": int(r["DrawID"]), "draw_number": int(r["DrawNumber"]),
         "bond_type_id": int(r["BondTypeID"]), "city": clean_city(r["City"]),
         "date": clean_date(r["Date"])}
        for r in export(mdb, "Draws")
    ]
    prizes = [(r["BondNumber"].strip().zfill(6), int(r["DrawID"]), int(r["Prize"]))
              for r in export(mdb, "Prizes")]
    return types, draws, prizes


def merge(mdbs):
    types, draws, prizes = {}, {}, {}
    for mdb in mdbs:
        t, d, p = load(mdb)
        types.update((x["id"], x) for x in t)
        draws.update((x["id"], x) for x in d)
        new_ids = {x["id"] for x in d}
        prizes = {k: v for k, v in prizes.items() if k[1] not in new_ids}
        prizes.update(((n, did), (n, did, prize)) for n, did, prize in p)
    return list(types.values()), list(draws.values()), list(prizes.values())


def build(mdbs):
    types, draws, prizes = merge(mdbs)
    os.makedirs(os.path.dirname(DB_OUT), exist_ok=True)
    if os.path.exists(DB_OUT):
        os.remove(DB_OUT)
    con = sqlite3.connect(DB_OUT)
    con.executescript("""
        CREATE TABLE bond_types (id INTEGER PRIMARY KEY, value INTEGER NOT NULL,
          first_prize INTEGER, second_prize INTEGER, third_prize INTEGER,
          first_count INTEGER, second_count INTEGER, third_count INTEGER);
        CREATE TABLE draws (id INTEGER PRIMARY KEY, draw_number INTEGER NOT NULL,
          bond_type_id INTEGER NOT NULL, city TEXT, date TEXT NOT NULL);
        CREATE TABLE prizes (bond_number TEXT NOT NULL, draw_id INTEGER NOT NULL,
          prize INTEGER NOT NULL, PRIMARY KEY (bond_number, draw_id)) WITHOUT ROWID;
        CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);
    """)
    con.execute("INSERT INTO meta VALUES ('updated', ?)", (datetime.now().strftime("%Y-%m-%d"),))
    con.executemany("INSERT INTO bond_types VALUES (:id,:value,:first_prize,:second_prize,"
                    ":third_prize,:first_count,:second_count,:third_count)", types)
    con.executemany("INSERT INTO draws VALUES (:id,:draw_number,:bond_type_id,:city,:date)", draws)
    con.executemany("INSERT OR IGNORE INTO prizes VALUES (?,?,?)", prizes)
    con.executescript("""
        CREATE INDEX prizes_draw ON prizes (draw_id, prize);
        CREATE INDEX draws_type_date ON draws (bond_type_id, date);
    """)
    con.commit()
    con.execute("VACUUM")
    for t in ("bond_types", "draws", "prizes"):
        print(t, con.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0])
    con.close()
    print("wrote", DB_OUT, os.path.getsize(DB_OUT) // 1024, "KB")


def update(mdbs):
    types, draws, prizes = merge(mdbs)
    con = sqlite3.connect(DB_OUT)
    known = {r[0] for r in con.execute("SELECT id FROM draws")}
    known_types = {r[0] for r in con.execute("SELECT id FROM bond_types")}
    con.close()
    new_draws = [d for d in draws if d["id"] not in known]
    new_ids = {d["id"] for d in new_draws}
    payload = {
        "generated": datetime.now().strftime("%Y-%m-%d"),
        "bond_types": [t for t in types if t["id"] not in known_types],
        "draws": new_draws,
        "prizes": [p for p in prizes if p[1] in new_ids],
    }
    os.makedirs(os.path.dirname(UPDATE_OUT), exist_ok=True)
    with open(UPDATE_OUT, "w") as f:
        json.dump(payload, f, separators=(",", ":"))
    print(f"{len(new_draws)} new draws, {len(payload['prizes'])} prizes -> {UPDATE_OUT}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    files = [a for a in sys.argv[1:] if not a.startswith("--")]
    (update if "--update" in sys.argv else build)(files)
