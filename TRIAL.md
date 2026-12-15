# Skill Trial — Study Material QA

Date: 2026-12-15
Skill installed at: ~/workspace/custom-skills/study-material-qa/SKILL.md
Result: PASS

Trial followed the skill workflow end to end using the companion CLI on the
sample material in examples/:

1. Ingest: `node dist/src/cli.js ingest examples --index .study-index.json`
   Output: Ingested 2 file(s), 9 chunk(s). biology.md, history.txt.
2. Ask: "When was the Bastille stormed and in which city?"
   Output claims, each cited:
   - The Storming of the Bastille took place on 14 July 1789. [history.txt, chunk 1]
   - The Bastille was a fortress prison in Paris, and its fall became a symbol of the revolution. [history.txt, chunk 1]
3. Not-found check: "zebra xylophone quantum banana"
   Output: No answer found in the study material for that question. Try different wording, or ingest more material.

Both honesty checks passed: every claim carried a citation, and an uncovered
question returned the plain not-found message with no invented answer.
