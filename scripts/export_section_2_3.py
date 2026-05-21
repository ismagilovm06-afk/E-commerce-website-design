"""Export only section 2.3 «Тестирование и документация» to a stand-alone
.docx file ("2.3.docx") with the same formatting as the main diploma.

Reuses helpers from convert_diplom_to_docx.py.

Run:
    python3 scripts/export_section_2_3.py
"""

from __future__ import annotations

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT / "scripts"))

from docx import Document  # noqa: E402
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING  # noqa: E402
from docx.shared import Cm, Pt  # noqa: E402

import convert_diplom_to_docx as conv  # noqa: E402

SECTION_HEADING = "2.3 Тестирование и документация"
TXT_PATH = PROJECT_ROOT / "Диплом.txt"
OUT_PATH = PROJECT_ROOT / "2.3.docx"


def extract_section_lines() -> list[str]:
    """Return the lines that constitute section 2.3 only.

    The diploma source uses '----...----' rules as section dividers and
    '====...====' rules as chapter dividers.  Section 2.3 starts at its
    section header (between two '----' rules) and ends just before the
    next '----' or '====' divider.
    """
    raw = TXT_PATH.read_text(encoding="utf-8").splitlines()
    n = len(raw)

    # Locate the heading line "2.3 Тестирование и документация".
    heading_idx = None
    for i, line in enumerate(raw):
        if line.strip() == SECTION_HEADING:
            heading_idx = i
            break
    if heading_idx is None:
        raise SystemExit("Не найден заголовок раздела 2.3 в Диплом.txt")

    # The opening '----...----' divider is at heading_idx - 1.
    start = heading_idx - 1 if heading_idx > 0 else 0
    # Body starts after the closing divider that immediately follows the heading.
    # We need to find the END: next divider line ('---' or '===') after start.
    end = n
    for j in range(heading_idx + 2, n):
        s = raw[j].rstrip()
        if conv.SECTION_DIVIDER.match(s) or conv.CHAPTER_DIVIDER.match(s):
            # back off any trailing blank lines
            k = j - 1
            while k > heading_idx + 1 and raw[k].strip() == "":
                k -= 1
            end = k + 1
            break

    return raw[start:end]


def main() -> None:
    section_lines = extract_section_lines()

    doc = Document()
    conv.configure_styles(doc)
    conv.configure_page(doc)

    # Render directly without title page / TOC.
    parser = conv.Parser(section_lines)

    # Skip the leading '----' divider, render the heading, skip the closing '----'.
    while parser.i < parser.n and conv.SECTION_DIVIDER.match(parser.lines[parser.i]):
        parser.i += 1
    # Now we should be on the heading line.
    if parser.i < parser.n and parser.lines[parser.i].strip() == SECTION_HEADING:
        p = doc.add_paragraph(style="Heading 2")
        p.paragraph_format.first_line_indent = Cm(1.25)
        run = p.runs[0] if p.runs else p.add_run()
        run.text = parser.lines[parser.i].strip()
        run.font.name = "Times New Roman"
        run.font.size = Pt(14)
        run.bold = True
        parser.i += 1
    while parser.i < parser.n and conv.SECTION_DIVIDER.match(parser.lines[parser.i]):
        parser.i += 1

    # Render the body of the section.
    conv.render_section_body(doc, parser)

    doc.save(OUT_PATH)
    print(f"OK: wrote {OUT_PATH} ({OUT_PATH.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
