#!/usr/bin/env python3
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"

EXPECTED_LETTERS = ["А", "Б", "В", "Г", "Д", "Е", "И", "К", "Л", "М"]

BLACKLIST_PATTERNS = [
    r"\bгаучо\b",
    r"\bпеон\b",
    r"\bкаудильо\b",
    r"\bаболиционизм\b",
    r"\bбуры\b",
    r"\bсипаи\b",
    r"плесси",
    r"капской колонии",
    r"робинзон крузо",
    r"гулливер",
    r"боливар",
    r"гаити",
    r"секретер",
    r"готический роман",
]


def extract_export_json(filepath: Path, const_name: str):
    text = filepath.read_text(encoding="utf-8")
    m = re.search(rf"export\s+const\s+{re.escape(const_name)}\s*=\s*(\[[\s\S]*?\]);", text)
    if not m:
        raise ValueError(f"{filepath.name}: missing `export const {const_name} = [...];`")
    return json.loads(m.group(1))


def main():
    errors = []
    f1 = DATA_DIR / "variants_1_4.js"
    f2 = DATA_DIR / "variants_5_8.js"

    for p in (f1, f2):
        if not p.exists():
            errors.append(f"Missing {p}")
    if errors:
        for e in errors:
            print("ERROR:", e)
        sys.exit(1)

    v14 = extract_export_json(f1, "VARIANTS_1_4")
    v58 = extract_export_json(f2, "VARIANTS_5_8")
    all_v = v14 + v58

    if len(all_v) != 8:
        errors.append(f"Expected 8 variants, got {len(all_v)}")

    seen_tids = set()
    for idx, v in enumerate(all_v, start=1):
        vid = v.get("id")
        if v.get("number") != idx:
            errors.append(f"{vid}: expected number {idx}, got {v.get('number')}")
        tasks = v.get("tasks", [])
        if len(tasks) != 5:
            errors.append(f"{vid}: expected 5 tasks, got {len(tasks)}")
            continue

        expected_types = ["table10", "chrono3", "term_fact", "term_fact", "causes3"]
        for t_i, t in enumerate(tasks):
            tid = t.get("id")
            if not tid or tid in seen_tids:
                errors.append(f"Duplicate/missing task ID: {tid}")
            seen_tids.add(tid)

            if t.get("taskNum") != t_i + 1:
                errors.append(f"{tid}: expected taskNum {t_i + 1}")
            ttype = t.get("type")
            if ttype != expected_types[t_i]:
                errors.append(f"{tid}: expected type {expected_types[t_i]}, got {ttype}")

            for req in ("prompt", "explanation", "memoryHook"):
                if not t.get(req) or len(str(t[req]).strip()) < 8:
                    errors.append(f"{tid}: missing/short {req}")

            if ttype == "table10":
                evs = t.get("events", [])
                dts = t.get("dates", [])
                if [e.get("letter") for e in evs] != EXPECTED_LETTERS:
                    errors.append(f"{tid}: events letters must be {EXPECTED_LETTERS}")
                if len(dts) != 10 or len(set(dts)) != 10:
                    errors.append(f"{tid}: dates must have 10 unique strings")
                idxs = sorted([e.get("correctDateIndex") for e in evs])
                if idxs != list(range(10)):
                    errors.append(f"{tid}: correctDateIndex must be permutation of 0..9, got {idxs}")

            elif ttype == "chrono3":
                items = t.get("items", [])
                if [it.get("letter") for it in items] != ["А", "Б", "В"]:
                    errors.append(f"{tid}: chrono3 items must have letters А, Б, В")
                if sorted(t.get("correctOrder", [])) != ["А", "Б", "В"]:
                    errors.append(f"{tid}: chrono3 correctOrder must be permutation of А, Б, В")

            elif ttype == "term_fact":
                if len(t.get("defOptions", [])) != 3 or not (0 <= t.get("correctDefIndex", -1) < 3):
                    errors.append(f"{tid}: invalid defOptions/correctDefIndex")
                if len(t.get("factOptions", [])) != 3 or not (0 <= t.get("correctFactIndex", -1) < 3):
                    errors.append(f"{tid}: invalid factOptions/correctFactIndex")
                nb = t.get("notebookModel") or {}
                if not nb.get("defLine") or not nb.get("factLine"):
                    errors.append(f"{tid}: missing notebookModel lines")

            elif ttype == "causes3":
                opts = t.get("options", [])
                if len(opts) != 6 or sum(1 for o in opts if o.get("isCorrect") is True) != 3:
                    errors.append(f"{tid}: causes3 must have 6 options with 3 isCorrect=true")
                if len(t.get("notebookPoints", [])) != 3:
                    errors.append(f"{tid}: causes3 must have 3 notebookPoints")

            blob = json.dumps(t, ensure_ascii=False).lower()
            for pat in BLACKLIST_PATTERNS:
                if re.search(pat, blob):
                    errors.append(f"{tid}: matched blacklisted pattern `{pat}`")

    if errors:
        print(f"EXAM VALIDATION FAILED ({len(errors)} errors):")
        for e in errors:
            print(" -", e)
        sys.exit(1)

    print("EXAM VALIDATION PASSED: 0 errors!")
    print(f" - Total variants: {len(all_v)} (Real: {sum(1 for v in all_v if v.get('isReal'))}, Forecast: {sum(1 for v in all_v if not v.get('isReal'))})")
    print(f" - Total exam tasks: {len(seen_tids)} (Table pairs: {len(all_v)*10}, Oral/Notebook cards: {len(all_v)*3})")


if __name__ == "__main__":
    main()
