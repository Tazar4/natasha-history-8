#!/usr/bin/env python3
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"

EXPECTED_TOPICS = [
    "p2", "p5_6", "p7", "p8_9", "p11",
    "p14", "p15", "p16", "p17_18", "p20", "p21_22",
    "p25", "p27"
]

BLACKLIST_PATTERNS = [
    r"\bгаучо\b",
    r"\bпеон\b",
    r"\bкаудильо\b",
    r"\bаболиционизм\b",
    r"\bбуры\b",
    r"\bсипаи\b",
    r"\bсипаев\b",
    r"плесси",
    r"треугольная торговля",
    r"капской колонии",
    r"капская колония",
    r"робинзон крузо",
    r"гулливер",
    r"боливар",
    r"гаити",
    r"секретер",
    r"готический роман",
]


def extract_export_json(filepath: Path, const_name: str):
    text = filepath.read_text(encoding="utf-8")
    pattern = rf"export\s+const\s+{re.escape(const_name)}\s*=\s*(\[[\s\S]*?\]);"
    m = re.search(pattern, text)
    if not m:
        raise ValueError(f"{filepath.name}: could not find `export const {const_name} = [...];`")
    raw_json = m.group(1)
    try:
        return json.loads(raw_json)
    except json.JSONDecodeError as e:
        raise ValueError(f"{filepath.name} ({const_name}) invalid JSON at line {e.lineno}, col {e.colno}: {e.msg}")


def main():
    errors = []

    topics_path = DATA_DIR / "topics.js"
    q1_path = DATA_DIR / "questions_ch1.js"
    q2_path = DATA_DIR / "questions_ch2.js"
    q3_path = DATA_DIR / "questions_ch3.js"

    for p in (topics_path, q1_path, q2_path, q3_path):
        if not p.exists():
            errors.append(f"Missing required data file: {p}")

    if errors:
        for e in errors:
            print("ERROR:", e)
        sys.exit(1)

    chapters = extract_export_json(topics_path, "CHAPTERS")
    topics = extract_export_json(topics_path, "TOPICS")
    q1 = extract_export_json(q1_path, "QUESTIONS_CH1")
    q2 = extract_export_json(q2_path, "QUESTIONS_CH2")
    q3 = extract_export_json(q3_path, "QUESTIONS_CH3")

    if [c["id"] for c in chapters] != [1, 2, 3]:
        errors.append("CHAPTERS must have IDs [1, 2, 3]")

    topic_ids = [t.get("id") for t in topics]
    if topic_ids != EXPECTED_TOPICS:
        errors.append(f"TOPICS IDs mismatch: got {topic_ids}, expected {EXPECTED_TOPICS}")

    total_dates = 0
    total_terms = 0
    for t in topics:
        tid = t["id"]
        if not t.get("dates"):
            errors.append(f"Topic {tid} has empty dates")
        if not t.get("terms"):
            errors.append(f"Topic {tid} has empty terms")
        if not t.get("summaryBlocks"):
            errors.append(f"Topic {tid} has empty summaryBlocks")
        total_dates += len(t.get("dates", []))
        total_terms += len(t.get("terms", []))

    all_q = q1 + q2 + q3
    seen_ids = set()
    by_topic = {tid: 0 for tid in EXPECTED_TOPICS}
    by_type = {}

    for q in all_q:
        qid = q.get("id")
        if not qid or qid in seen_ids:
            errors.append(f"Duplicate or missing question ID: {qid}")
        seen_ids.add(qid)

        tid = q.get("topicId")
        if tid not in by_topic:
            errors.append(f"{qid}: invalid topicId {tid}")
        else:
            by_topic[tid] += 1

        if q.get("category") not in ("dates", "terms", "events", "people"):
            errors.append(f"{qid}: invalid category {q.get('category')}")

        qtype = q.get("type")
        by_type[qtype] = by_type.get(qtype, 0) + 1

        if not q.get("prompt") or len(q["prompt"].strip()) < 10:
            errors.append(f"{qid}: prompt too short")
        if not q.get("explanation") or len(q["explanation"].strip()) < 40:
            errors.append(f"{qid}: explanation missing or too short")
        if not q.get("memoryHook") or len(q["memoryHook"].strip()) < 10:
            errors.append(f"{qid}: memoryHook missing or too short")

        if qtype == "single_choice":
            opts = q.get("options", [])
            ans = q.get("answerIndex")
            if len(opts) != 4 or len(set(opts)) != 4:
                errors.append(f"{qid}: single_choice must have 4 distinct options")
            if not isinstance(ans, int) or not (0 <= ans < 4):
                errors.append(f"{qid}: invalid answerIndex {ans}")
        elif qtype == "true_false":
            if not isinstance(q.get("answer"), bool):
                errors.append(f"{qid}: true_false answer must be boolean")
        elif qtype == "match_pairs":
            pairs = q.get("pairs", [])
            if len(pairs) != 4:
                errors.append(f"{qid}: match_pairs must have exactly 4 pairs")
            lefts = [p.get("left", "").strip() for p in pairs]
            rights = [p.get("right", "").strip() for p in pairs]
            if not all(lefts) or not all(rights) or len(set(lefts)) != 4 or len(set(rights)) != 4:
                errors.append(f"{qid}: match_pairs must have 4 distinct non-empty left/right strings")
        elif qtype == "timeline_order":
            items = q.get("items", [])
            if len(items) not in (3, 4):
                errors.append(f"{qid}: timeline_order must have 3 or 4 items")
            for it in items:
                if not it.get("label") or not it.get("year"):
                    errors.append(f"{qid}: timeline_order item missing label or year")
        else:
            errors.append(f"{qid}: unknown type {qtype}")

        # Blacklist scan
        blob = json.dumps(q, ensure_ascii=False).lower()
        for pat in BLACKLIST_PATTERNS:
            if re.search(pat, blob):
                errors.append(f"{qid}: contains blacklisted term matching `{pat}`")

    for tid, cnt in by_topic.items():
        if cnt < 10:
            errors.append(f"Topic {tid} has only {cnt} questions (minimum 10 required)")

    if len(all_q) < 145:
        errors.append(f"Total questions = {len(all_q)} (minimum 145 required)")

    if errors:
        print(f"VALIDATION FAILED with {len(errors)} error(s):")
        for e in errors:
            print(" -", e)
        sys.exit(1)

    print("VALIDATION PASSED: 0 errors!")
    print(f" - Topics: {len(topics)} (Dates cards: {total_dates}, Terms cards: {total_terms})")
    print(f" - Total questions: {len(all_q)} | By type: {by_type}")
    print(f" - Per topic counts: {by_topic}")


if __name__ == "__main__":
    main()
