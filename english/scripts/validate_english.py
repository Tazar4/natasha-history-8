#!/usr/bin/env python3
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"

EXPECTED_TOPICS = ["t_pp_vs_ppc", "t_traps", "t_questions_neg", "t_mix4", "t_photo_bench"]


def extract_export_json(filepath: Path, const_name: str):
    text = filepath.read_text(encoding="utf-8")
    pattern = rf"export\s+const\s+{re.escape(const_name)}\s*=\s*(\[[\s\S]*?\]);"
    m = re.search(pattern, text)
    if not m:
        raise ValueError(f"{filepath.name}: missing `export const {const_name} = [...];`")
    return json.loads(m.group(1))


def main():
    errors = []

    lessons_path = DATA_DIR / "lessons.js"
    q1_path = DATA_DIR / "questions_pp_ppc.js"
    q2_path = DATA_DIR / "questions_mix4.js"

    for p in (lessons_path, q1_path, q2_path):
        if not p.exists():
            errors.append(f"Missing file: {p}")

    if errors:
        for e in errors:
            print("ERROR:", e)
        sys.exit(1)

    quiz_topics = extract_export_json(lessons_path, "QUIZ_TOPICS")
    lessons = extract_export_json(lessons_path, "GRAMMAR_LESSONS")
    cards = extract_export_json(lessons_path, "FLASHCARDS")
    q1 = extract_export_json(q1_path, "QUESTIONS_PP_PPC")
    q2 = extract_export_json(q2_path, "QUESTIONS_MIX4")

    if [t["id"] for t in quiz_topics] != EXPECTED_TOPICS:
        errors.append("QUIZ_TOPICS mismatch")
    if len(lessons) < 5:
        errors.append("Expected at least 5 GRAMMAR_LESSONS")
    if len(cards) < 35:
        errors.append("Expected at least 35 FLASHCARDS")

    all_q = q1 + q2
    seen_ids = set()
    by_topic = {tid: 0 for tid in EXPECTED_TOPICS}
    by_type = {}

    for q in all_q:
        qid = q.get("id")
        if not qid or qid in seen_ids:
            errors.append(f"Duplicate or missing ID: {qid}")
        seen_ids.add(qid)

        tid = q.get("topicId")
        if tid not in by_topic:
            errors.append(f"{qid}: invalid topicId {tid}")
        else:
            by_topic[tid] += 1

        qtype = q.get("type")
        by_type[qtype] = by_type.get(qtype, 0) + 1

        for req in ("prompt", "explanation", "memoryHook", "tenseTag", "translation"):
            if not q.get(req) or len(str(q[req]).strip()) < 5:
                errors.append(f"{qid}: missing or short `{req}`")

        if qtype == "single_choice":
            opts = q.get("options", [])
            ans = q.get("answerIndex")
            if len(opts) != 4 or len(set(opts)) != 4:
                errors.append(f"{qid}: single_choice needs 4 distinct options")
            if not isinstance(ans, int) or not (0 <= ans < 4):
                errors.append(f"{qid}: invalid answerIndex {ans}")
        elif qtype == "word_builder":
            tw = q.get("targetWords", [])
            dw = q.get("distractors", [])
            combined = tw + dw
            if len(tw) < 2 or len(dw) < 2:
                errors.append(f"{qid}: word_builder needs >=2 targetWords and >=2 distractors")
            if len(set(combined)) != len(combined):
                errors.append(f"{qid}: word_builder has duplicate words in targetWords+distractors: {combined}")
        elif qtype == "true_false":
            if not isinstance(q.get("answer"), bool):
                errors.append(f"{qid}: true_false answer must be bool")
        elif qtype == "match_pairs":
            pairs = q.get("pairs", [])
            if len(pairs) != 4:
                errors.append(f"{qid}: match_pairs must have 4 pairs")
        else:
            errors.append(f"{qid}: unknown type {qtype}")

    if len(all_q) < 100:
        errors.append(f"Expected >=100 questions, got {len(all_q)}")

    if errors:
        print(f"ENGLISH VALIDATION FAILED ({len(errors)} errors):")
        for e in errors:
            print(" -", e)
        sys.exit(1)

    print("ENGLISH VALIDATION PASSED: 0 errors!")
    print(f" - Lessons: {len(lessons)} | Flashcards: {len(cards)}")
    print(f" - Total questions: {len(all_q)} | By type: {by_type}")
    print(f" - Per topic: {by_topic}")


if __name__ == "__main__":
    main()
