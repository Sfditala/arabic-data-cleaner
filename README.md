# arabic-data-cleaner

> **Work in progress.** Day 7 of my *7 Days · 7 Projects* challenge.

A customer file full of Arabic data problems (cities spelled ten ways, phones in five formats, Arabic-Indic digits, ambiguous dates, duplicates) is cleaned in two steps: an AI reads a 20-row sample and proposes a plan, the owner approves it by email, and a Python (pandas) engine runs it on every row, logging every change.

- `data/customers.csv`: 500 demo customers with planted problems, counted in `data/planted.json`; the right answer for every row in `data/truth.csv`
- `cleaner/`: the cleaning engine, in Python. Tests: `python -m pytest cleaner/tests -q`
- `dev/`: the n8n workflow sources
