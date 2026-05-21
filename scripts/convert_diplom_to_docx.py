"""Convert Диплом.txt → Диплом.docx with diploma formatting.

Formatting target (matches the formatting style of the provided sample
пдд.docx and standard Russian diploma requirements):
  * Times New Roman, 14 pt body
  * Line spacing 1.5
  * Justified body text, first-line indent 1.25 cm
  * Page A4, margins: left 30 mm, right 15 mm, top 20 mm, bottom 20 mm
  * Page numbers (bottom-right)
  * Page break before each Chapter (==== heading)
  * Real Word tables for ASCII tables
  * Embedded images for [Рисунок N — ... Файл: <path>] blocks with caption

Run:
    python3 scripts/convert_diplom_to_docx.py
"""

from __future__ import annotations

import os
import re
from pathlib import Path
from typing import List, Optional, Tuple

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING, WD_BREAK
from docx.oxml.ns import qn, nsmap
from docx.oxml import OxmlElement
from docx.shared import Cm, Mm, Pt, RGBColor, Inches, Emu


PROJECT_ROOT = Path(__file__).resolve().parent.parent
TXT_PATH = PROJECT_ROOT / "Диплом.txt"
OUT_PATH = PROJECT_ROOT / "Диплом.docx"
FIG_DIR = PROJECT_ROOT / "docs" / "diploma-figures"


# ---------------------------------------------------------------------------
# Low-level helpers
# ---------------------------------------------------------------------------


def set_cell_borders(cell, sz: int = 4):
    """Add single black borders to a table cell."""
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = OxmlElement("w:tcBorders")
    for edge in ("top", "left", "bottom", "right"):
        b = OxmlElement(f"w:{edge}")
        b.set(qn("w:val"), "single")
        b.set(qn("w:sz"), str(sz))
        b.set(qn("w:color"), "000000")
        b.set(qn("w:space"), "0")
        tcBorders.append(b)
    tcPr.append(tcBorders)


def set_table_borders(table, sz: int = 4):
    tblPr = table._tbl.tblPr
    tblBorders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        b = OxmlElement(f"w:{edge}")
        b.set(qn("w:val"), "single")
        b.set(qn("w:sz"), str(sz))
        b.set(qn("w:color"), "000000")
        b.set(qn("w:space"), "0")
        tblBorders.append(b)
    tblPr.append(tblBorders)


def add_page_number_field(paragraph):
    """Insert PAGE field at the current run position."""
    run = paragraph.add_run()

    fldChar1 = OxmlElement("w:fldChar")
    fldChar1.set(qn("w:fldCharType"), "begin")
    instrText = OxmlElement("w:instrText")
    instrText.set(qn("xml:space"), "preserve")
    instrText.text = "PAGE"
    fldChar2 = OxmlElement("w:fldChar")
    fldChar2.set(qn("w:fldCharType"), "end")

    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)


def configure_styles(doc: Document):
    """Configure default styles to TNR 14, 1.5 spacing, justified, indent 1.25cm."""
    style = doc.styles["Normal"]
    style.font.name = "Times New Roman"
    style.font.size = Pt(14)
    rpr = style.element.get_or_add_rPr()
    for tag in ("w:rFonts",):
        existing = rpr.find(qn(tag))
        if existing is not None:
            rpr.remove(existing)
    rfonts = OxmlElement("w:rFonts")
    rfonts.set(qn("w:ascii"), "Times New Roman")
    rfonts.set(qn("w:hAnsi"), "Times New Roman")
    rfonts.set(qn("w:cs"), "Times New Roman")
    rfonts.set(qn("w:eastAsia"), "Times New Roman")
    rpr.insert(0, rfonts)

    pf = style.paragraph_format
    pf.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
    pf.first_line_indent = Cm(1.25)
    pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf.space_before = Pt(0)
    pf.space_after = Pt(0)

    # Heading 1 — chapter
    h1 = doc.styles["Heading 1"]
    h1.font.name = "Times New Roman"
    h1.font.size = Pt(16)
    h1.font.bold = True
    h1.font.color.rgb = RGBColor(0, 0, 0)
    h1pf = h1.paragraph_format
    h1pf.alignment = WD_ALIGN_PARAGRAPH.CENTER
    h1pf.first_line_indent = Cm(0)
    h1pf.space_before = Pt(0)
    h1pf.space_after = Pt(18)
    h1pf.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
    h1pf.keep_with_next = True
    rpr1 = h1.element.get_or_add_rPr()
    existing = rpr1.find(qn("w:rFonts"))
    if existing is not None:
        rpr1.remove(existing)
    f = OxmlElement("w:rFonts")
    f.set(qn("w:ascii"), "Times New Roman")
    f.set(qn("w:hAnsi"), "Times New Roman")
    f.set(qn("w:cs"), "Times New Roman")
    f.set(qn("w:eastAsia"), "Times New Roman")
    rpr1.insert(0, f)

    # Heading 2 — section
    h2 = doc.styles["Heading 2"]
    h2.font.name = "Times New Roman"
    h2.font.size = Pt(14)
    h2.font.bold = True
    h2.font.color.rgb = RGBColor(0, 0, 0)
    h2pf = h2.paragraph_format
    h2pf.alignment = WD_ALIGN_PARAGRAPH.LEFT
    h2pf.first_line_indent = Cm(1.25)
    h2pf.space_before = Pt(12)
    h2pf.space_after = Pt(6)
    h2pf.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
    h2pf.keep_with_next = True
    rpr2 = h2.element.get_or_add_rPr()
    existing = rpr2.find(qn("w:rFonts"))
    if existing is not None:
        rpr2.remove(existing)
    f2 = OxmlElement("w:rFonts")
    f2.set(qn("w:ascii"), "Times New Roman")
    f2.set(qn("w:hAnsi"), "Times New Roman")
    f2.set(qn("w:cs"), "Times New Roman")
    f2.set(qn("w:eastAsia"), "Times New Roman")
    rpr2.insert(0, f2)

    # Heading 3 — sub-sub-section
    h3 = doc.styles["Heading 3"]
    h3.font.name = "Times New Roman"
    h3.font.size = Pt(14)
    h3.font.bold = True
    h3.font.italic = False
    h3.font.color.rgb = RGBColor(0, 0, 0)
    h3pf = h3.paragraph_format
    h3pf.alignment = WD_ALIGN_PARAGRAPH.LEFT
    h3pf.first_line_indent = Cm(1.25)
    h3pf.space_before = Pt(8)
    h3pf.space_after = Pt(4)
    h3pf.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
    h3pf.keep_with_next = True
    rpr3 = h3.element.get_or_add_rPr()
    existing = rpr3.find(qn("w:rFonts"))
    if existing is not None:
        rpr3.remove(existing)
    f3 = OxmlElement("w:rFonts")
    f3.set(qn("w:ascii"), "Times New Roman")
    f3.set(qn("w:hAnsi"), "Times New Roman")
    f3.set(qn("w:cs"), "Times New Roman")
    f3.set(qn("w:eastAsia"), "Times New Roman")
    rpr3.insert(0, f3)


def configure_page(doc: Document):
    section = doc.sections[0]
    section.page_height = Mm(297)
    section.page_width = Mm(210)
    section.left_margin = Mm(30)
    section.right_margin = Mm(15)
    section.top_margin = Mm(20)
    section.bottom_margin = Mm(20)
    # Page number in footer (right-aligned). Title page numbering is suppressed
    # via different first page footer.
    section.different_first_page_header_footer = True
    footer = section.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    add_page_number_field(p)
    p.style = doc.styles["Normal"]
    for run in p.runs:
        run.font.name = "Times New Roman"
        run.font.size = Pt(12)


# ---------------------------------------------------------------------------
# Content writers
# ---------------------------------------------------------------------------


def add_body_paragraph(doc, text: str):
    """Add a body paragraph with default formatting (justified, indent)."""
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.font.name = "Times New Roman"
    run.font.size = Pt(14)
    return p


def add_centered_paragraph(doc, text: str, *, bold: bool = False, size: int = 14,
                           space_before: int = 0, space_after: int = 0,
                           italic: bool = False):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
    run = p.add_run(text)
    run.font.name = "Times New Roman"
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    return p


def add_list_item(doc, text: str):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.left_indent = Cm(1.25)
    run = p.add_run("— " + text)
    run.font.name = "Times New Roman"
    run.font.size = Pt(14)
    return p


def add_preformatted_paragraph(doc, lines: List[str], *, monospace: bool = True):
    """Add a code/formula block — left-aligned, no first-line indent.

    Each input line becomes its own line within a single paragraph
    (separated by a real Word line break, not a paragraph break).
    """
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.left_indent = Cm(1.25)
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    font_name = "Consolas" if monospace else "Times New Roman"
    font_size = Pt(11) if monospace else Pt(14)
    for idx, line in enumerate(lines):
        run = p.add_run(line)
        run.font.name = font_name
        run.font.size = font_size
        if idx != len(lines) - 1:
            br = p.add_run()
            br.add_break()
    return p


def add_figure(doc, caption: str, image_path: Path):
    """Add a centered image with caption below it."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
    if image_path.exists():
        run = p.add_run()
        try:
            run.add_picture(str(image_path), width=Cm(15))
        except Exception as exc:
            run.add_text(f"[не удалось вставить изображение: {image_path.name} — {exc}]")
    else:
        run = p.add_run(f"[Изображение не найдено: {image_path}]")
        run.font.name = "Times New Roman"
        run.font.size = Pt(12)
        run.italic = True

    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.first_line_indent = Cm(0)
    cap.paragraph_format.space_before = Pt(0)
    cap.paragraph_format.space_after = Pt(8)
    cap.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
    crun = cap.add_run(caption)
    crun.font.name = "Times New Roman"
    crun.font.size = Pt(13)


def add_table(doc, title: str, headers: List[str], rows: List[List[str]]):
    """Add a real Word table with header row and given data rows."""
    if title:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.first_line_indent = Cm(0)
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
        run = p.add_run(title)
        run.font.name = "Times New Roman"
        run.font.size = Pt(14)

    cols = max(len(headers), max((len(r) for r in rows), default=0))
    if cols == 0:
        return
    table = doc.add_table(rows=0, cols=cols)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table)

    if headers:
        hr = table.add_row().cells
        for i in range(cols):
            cell_text = headers[i] if i < len(headers) else ""
            cell = hr[i]
            set_cell_borders(cell)
            cp = cell.paragraphs[0]
            cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
            cp.paragraph_format.first_line_indent = Cm(0)
            cp.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
            r = cp.add_run(cell_text)
            r.bold = True
            r.font.name = "Times New Roman"
            r.font.size = Pt(12)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

    for row in rows:
        rc = table.add_row().cells
        for i in range(cols):
            cell_text = row[i] if i < len(row) else ""
            cell = rc[i]
            set_cell_borders(cell)
            cp = cell.paragraphs[0]
            cp.alignment = WD_ALIGN_PARAGRAPH.LEFT
            cp.paragraph_format.first_line_indent = Cm(0)
            cp.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
            r = cp.add_run(cell_text)
            r.font.name = "Times New Roman"
            r.font.size = Pt(12)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

    spacer = doc.add_paragraph()
    spacer.paragraph_format.first_line_indent = Cm(0)
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(6)
    spacer.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE


def add_page_break(doc):
    p = doc.add_paragraph()
    p.paragraph_format.first_line_indent = Cm(0)
    p.add_run().add_break(WD_BREAK.PAGE)


# ---------------------------------------------------------------------------
# Title page
# ---------------------------------------------------------------------------


def write_title_page(doc):
    add_centered_paragraph(
        doc,
        "Министерство образования Оренбургской области",
        size=14,
        space_after=4,
    )
    add_centered_paragraph(
        doc,
        "Государственное автономное профессиональное образовательное учреждение",
        size=12,
        space_after=2,
    )
    add_centered_paragraph(
        doc,
        "«Оренбургский государственный колледж»",
        size=12,
        space_after=24,
    )

    for _ in range(4):
        add_centered_paragraph(doc, "", size=14)

    add_centered_paragraph(
        doc,
        "ВЫПУСКНАЯ КВАЛИФИКАЦИОННАЯ РАБОТА",
        bold=True,
        size=18,
        space_after=12,
    )
    add_centered_paragraph(
        doc,
        "на тему:",
        size=14,
        space_after=6,
    )
    add_centered_paragraph(
        doc,
        "«Разработка интернет-магазина бытовой техники \u00abТМ-сервис\u00bb»",
        bold=True,
        size=16,
        space_after=24,
    )

    for _ in range(4):
        add_centered_paragraph(doc, "", size=14)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
    for line, bold in (
        ("Выполнил студент группы 4вб3", False),
        ("Исмагилов Марат Рашитович", True),
        ("", False),
        ("Руководитель:", False),
        ("________________________", False),
        ("", False),
        ("Работа защищена с оценкой:", False),
        ("________________________", False),
    ):
        rp = doc.add_paragraph()
        rp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        rp.paragraph_format.first_line_indent = Cm(0)
        rp.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
        run = rp.add_run(line)
        run.font.name = "Times New Roman"
        run.font.size = Pt(14)
        run.bold = bold

    for _ in range(3):
        add_centered_paragraph(doc, "", size=14)

    add_centered_paragraph(doc, "Оренбург, 2026", size=14)

    add_page_break(doc)


# ---------------------------------------------------------------------------
# TOC parser
# ---------------------------------------------------------------------------


def write_toc(doc, toc_lines: List[str]):
    add_centered_paragraph(doc, "СОДЕРЖАНИЕ", bold=True, size=16, space_after=18)

    for raw in toc_lines:
        line = raw.rstrip()
        if not line.strip():
            continue
        # Try to extract trailing page number
        m = re.match(r"^(.*?)\s*\.{2,}\s*(\d+)\s*$", line)
        if m:
            text = m.group(1).rstrip()
            page = m.group(2)
        else:
            m2 = re.match(r"^(.*?)\s+(\d+)\s*$", line)
            if m2 and m2.group(1).strip():
                text = m2.group(1).rstrip()
                page = m2.group(2)
            else:
                text = line.rstrip()
                page = ""

        # Determine indent depth from leading spaces
        leading = len(raw) - len(raw.lstrip(" "))
        depth = 0
        if leading >= 11:
            depth = 3
        elif leading >= 7:
            depth = 2
        elif leading >= 3:
            depth = 1

        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.first_line_indent = Cm(0)
        p.paragraph_format.left_indent = Cm(0.5 * depth)
        p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
        p.paragraph_format.space_after = Pt(0)
        # Tab leader for dotted line
        from docx.enum.text import WD_TAB_ALIGNMENT, WD_TAB_LEADER
        p.paragraph_format.tab_stops.add_tab_stop(
            Cm(16.5), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS
        )
        run = p.add_run(text.lstrip())
        run.font.name = "Times New Roman"
        run.font.size = Pt(14)
        if page:
            tab_run = p.add_run("\t" + page)
            tab_run.font.name = "Times New Roman"
            tab_run.font.size = Pt(14)

    add_page_break(doc)


# ---------------------------------------------------------------------------
# Top-level parser
# ---------------------------------------------------------------------------


CHAPTER_DIVIDER = re.compile(r"^={20,}\s*$")
SECTION_DIVIDER = re.compile(r"^-{20,}\s*$")
TABLE_BORDER = re.compile(r"^\s*\+[-+]+\+\s*$")
TABLE_ROW = re.compile(r"^\s*\|.*\|\s*$")
SUBSEC_HEAD = re.compile(r"^(?P<num>\d+(?:\.\d+){2,})\s+(?P<title>.+)$")
TABLE_TITLE = re.compile(r"^Таблица\s+\d+\s+—\s+", re.UNICODE)
TABLE_TITLE_CONT = re.compile(r"^Продолжение таблицы\s+\d+", re.UNICODE)
FORMULA_LINE = re.compile(r"^\s{2,}.*\((\d+)\)\s*$")
REFERENCE_ITEM = re.compile(r"^\s*(\d{1,3})\s{2,}(.+)$")


class Parser:
    def __init__(self, lines: List[str]):
        self.lines = lines
        self.i = 0
        self.n = len(lines)

    def peek(self, offset: int = 0) -> Optional[str]:
        idx = self.i + offset
        if 0 <= idx < self.n:
            return self.lines[idx]
        return None

    def eof(self) -> bool:
        return self.i >= self.n

    def consume_blank_lines(self):
        while self.i < self.n and self.lines[self.i].strip() == "":
            self.i += 1


def collect_paragraph(parser: Parser) -> str:
    """Read consecutive non-blank lines (no special markers) as one paragraph."""
    chunks = []
    while parser.i < parser.n:
        line = parser.lines[parser.i]
        s = line.strip()
        if s == "":
            break
        # Stop on any structural marker
        if CHAPTER_DIVIDER.match(line) or SECTION_DIVIDER.match(line):
            break
        if TABLE_BORDER.match(line) or TABLE_ROW.match(line):
            break
        if line.lstrip().startswith("[Рисунок"):
            break
        # Sub-sub-section
        if SUBSEC_HEAD.match(s):
            break
        if line.startswith("   ") and not s.startswith("-"):
            # could be a code/formula block — break
            break
        if s.startswith("- "):
            # list item
            break
        chunks.append(s)
        parser.i += 1
    return " ".join(chunks)


def collect_list(parser: Parser) -> List[str]:
    """Collect a bulleted list (lines starting with `- ` after some indent)."""
    items: List[str] = []
    current: List[str] = []
    while parser.i < parser.n:
        line = parser.lines[parser.i]
        s = line.strip()
        if s == "":
            break
        if s.startswith("- "):
            if current:
                items.append(" ".join(current))
                current = []
            current.append(s[2:].strip())
            parser.i += 1
        elif line.startswith("   ") and current:
            current.append(s)
            parser.i += 1
        else:
            break
    if current:
        items.append(" ".join(current))
    return items


def collect_preformatted(parser: Parser) -> List[str]:
    """Collect code/formula block — indented lines until blank line."""
    block = []
    while parser.i < parser.n:
        line = parser.lines[parser.i]
        s = line.strip()
        if s == "":
            break
        if line.startswith("   ") or line.startswith("\t"):
            block.append(line[3:] if line.startswith("   ") else line.lstrip("\t"))
            parser.i += 1
        else:
            break
    return block


def collect_figure(parser: Parser) -> Tuple[str, Optional[Path]]:
    """Parse a [Рисунок ... Файл: path] block."""
    raw = []
    started = False
    while parser.i < parser.n:
        line = parser.lines[parser.i]
        s = line.strip()
        if not started:
            if s.startswith("[Рисунок"):
                started = True
                raw.append(s)
                parser.i += 1
                continue
            else:
                break
        else:
            if s == "":
                break
            raw.append(s)
            parser.i += 1
            if s.endswith("]"):
                break
    text = " ".join(raw).strip()
    if text.startswith("["):
        text = text[1:]
    if text.endswith("]"):
        text = text[:-1]
    text = text.strip()
    file_part = None
    m = re.search(r"Файл:\s*(\S+)", text)
    if m:
        file_part = m.group(1).strip()
        text = text[: m.start()].strip().rstrip(".")
    img_path = None
    if file_part:
        img_path = PROJECT_ROOT / file_part
    return text, img_path


def _scan_table_extent(parser: Parser) -> Tuple[int, bool]:
    """Look ahead and count internal '+---+' borders inside the body.

    Returns (end_index_exclusive, has_internal_separators).
    has_internal_separators=True means the table separates each conceptual
    row by a '+---+' line — in that mode every '|..|' line between two
    borders is a continuation of the same row.
    """
    i = parser.i
    border_count = 0
    body_pipe_lines_between_borders: List[int] = []
    current_pipes = 0
    while i < parser.n:
        line = parser.lines[i]
        s = line.strip()
        if s == "":
            # peek next non-blank
            j = i + 1
            while j < parser.n and parser.lines[j].strip() == "":
                j += 1
            if j < parser.n:
                nxt = parser.lines[j]
                ns = nxt.strip()
                if TABLE_BORDER.match(nxt) or TABLE_TITLE_CONT.match(ns) or ns.startswith("|"):
                    i += 1
                    continue
            break
        if TABLE_TITLE_CONT.match(s):
            i += 1
            continue
        if TABLE_BORDER.match(line):
            border_count += 1
            body_pipe_lines_between_borders.append(current_pipes)
            current_pipes = 0
            i += 1
            continue
        if TABLE_ROW.match(line):
            current_pipes += 1
            i += 1
            continue
        break
    # Heuristic: a true "with separators" (MODE B) table has many borders
    # AND every body segment contains only 1–3 lines (multi-line cell).
    # Tables that just have a separate "Итого" section (Таблица 12, 17,
    # etc.) usually have a body segment with 5+ lines and therefore stay
    # in MODE A.
    body_segments = body_pipe_lines_between_borders[1:]  # skip header segment
    body_segments = [s for s in body_segments if s > 0]
    has_seps = (
        border_count > 3
        and len(body_segments) >= 2
        and max(body_segments) <= 3
    )
    return i, has_seps


def collect_ascii_table(parser: Parser) -> Tuple[List[str], List[List[str]]]:
    """Parse a sequence of '+----+' borders and '| ... |' rows.

    Two table conventions are supported:

      MODE A (no internal separators — Tables 1–6, 9–17):
        Body has only top/header/bottom borders.  Each '|...|' line is a
        separate row.  Lines whose first cell is empty (or whose other
        cells are all empty) are merged into the previous row as
        multi-line cell content.

      MODE B (with internal separators — Tables 7–8):
        Every conceptual row is bounded by '+---+' borders.  All '|..|'
        lines between two borders belong to the same row, regardless of
        which cells are empty.

      "Продолжение таблицы N" markers are silently skipped along with
      their re-emitted header.
    """
    _, mode_b = _scan_table_extent(parser)
    headers: List[str] = []
    rows: List[List[str]] = []
    pending: List[List[str]] = []  # current row being accumulated as list of cell parts
    in_header = True
    seen_first_border = False

    def flush_pending_into(target):
        nonlocal pending
        if pending:
            merged = [" ".join(p.strip() for p in cell if p.strip()) for cell in pending]
            target.append(merged)
            pending = []

    while parser.i < parser.n:
        line = parser.lines[parser.i]
        s = line.strip()

        if s == "":
            # End table only if not followed immediately by more table content
            nxt_idx = parser.i + 1
            while nxt_idx < parser.n and parser.lines[nxt_idx].strip() == "":
                nxt_idx += 1
            if nxt_idx < parser.n:
                nxt = parser.lines[nxt_idx]
                ns = nxt.strip()
                if TABLE_BORDER.match(nxt) or TABLE_TITLE_CONT.match(ns) or ns.startswith("|"):
                    # blank line within table; skip it
                    parser.i += 1
                    continue
            break

        if TABLE_TITLE_CONT.match(s):
            # Continuation header marker — flush current row and re-enter header mode briefly
            flush_pending_into(rows)
            in_header = True
            seen_first_border = False
            parser.i += 1
            continue

        if TABLE_BORDER.match(line):
            if in_header:
                if not seen_first_border:
                    # Top border
                    seen_first_border = True
                else:
                    # Border closing the header
                    if not headers and pending:
                        headers = [" ".join(p.strip() for p in cell if p.strip()) for cell in pending]
                        pending = []
                    else:
                        # second time: discard pending continuation headers
                        pending = []
                    in_header = False
            else:
                # Border inside body — flush current row
                flush_pending_into(rows)
            parser.i += 1
            continue

        if TABLE_ROW.match(line):
            # Preserve raw cells (with leading whitespace) to detect indent-based
            # continuation: a continuation line typically starts with 3+ spaces
            # after the leading '|'.
            raw_cells = s.strip("|").split("|")
            cells = [c.strip() for c in raw_cells]
            first_empty = (cells[0] == "") if cells else True
            others_empty = all(c == "" for c in cells[1:]) if len(cells) > 1 else False
            # First cell starts with significant indentation → continuation.
            first_indented = bool(raw_cells) and bool(re.match(r"^\s{3,}\S", raw_cells[0]))
            # A line is a continuation of previous row if ANY of:
            #  * first cell is empty;
            #  * all OTHER cells are empty (wrap of first column);
            #  * first cell starts with 3+ leading spaces (typical wrap indent).
            is_continuation = first_empty or others_empty or first_indented
            if in_header:
                # Always accumulate as multi-line header
                if not pending:
                    pending = [[c] for c in cells]
                else:
                    for j, c in enumerate(cells):
                        if j < len(pending):
                            pending[j].append(c)
                        else:
                            pending.append([c])
                parser.i += 1
                continue
            else:
                # In MODE B (table has internal separators between rows),
                # every line between two borders is a continuation —
                # only an explicit border closes the row.
                if mode_b and pending:
                    for j, c in enumerate(cells):
                        if j < len(pending):
                            pending[j].append(c)
                        else:
                            pending.append([c])
                elif is_continuation and pending:
                    for j, c in enumerate(cells):
                        if j < len(pending):
                            pending[j].append(c)
                        else:
                            pending.append([c])
                else:
                    flush_pending_into(rows)
                    pending = [[c] for c in cells]
                parser.i += 1
                continue

        # Any other line ends the table
        break

    flush_pending_into(rows)
    return headers, rows


# ---------------------------------------------------------------------------
# Main rendering
# ---------------------------------------------------------------------------


def render_section_body(doc, parser: Parser):
    """Render content inside a chapter/section until a divider/EOF."""
    while parser.i < parser.n:
        line = parser.lines[parser.i]
        s = line.strip()

        # Stop at next chapter/section divider — those are handled by outer loop.
        if (
            (CHAPTER_DIVIDER.match(line) and parser.peek(-1) == "")
            or SECTION_DIVIDER.match(line)
        ):
            break
        # Detect chapter divider when next line will be heading + closing divider
        if CHAPTER_DIVIDER.match(line):
            # If next line is heading and the one after is a divider → real chapter
            nxt = parser.peek(1)
            nxt2 = parser.peek(2)
            if nxt and nxt2 and CHAPTER_DIVIDER.match(nxt2):
                break
            if SECTION_DIVIDER.match(line):
                break

        if s == "":
            parser.i += 1
            continue

        # Sub-sub-section heading e.g. "2.2.1 Среда разработки"
        m = SUBSEC_HEAD.match(s)
        if m and len(line) - len(line.lstrip()) == 0:
            heading = doc.add_paragraph(style="Heading 3")
            heading.paragraph_format.first_line_indent = Cm(1.25)
            run = heading.runs[0] if heading.runs else heading.add_run()
            run.text = f"{m.group('num')} {m.group('title')}"
            run.font.name = "Times New Roman"
            run.font.size = Pt(14)
            run.bold = True
            parser.i += 1
            continue

        # Figure block
        if s.startswith("[Рисунок"):
            caption, img_path = collect_figure(parser)
            add_figure(doc, caption, img_path or Path("/dev/null"))
            continue

        # ASCII table — preceded optionally by a "Таблица N — ..." title line(s)
        if TABLE_BORDER.match(line) or (
            TABLE_TITLE.match(s) and parser.peek(1) and (
                TABLE_BORDER.match(parser.peek(1)) or TABLE_TITLE.match(parser.peek(1).strip())
            )
        ):
            # Possibly read a multi-line title before border
            title_lines: List[str] = []
            while parser.i < parser.n:
                ln = parser.lines[parser.i]
                ss = ln.strip()
                if TABLE_BORDER.match(ln):
                    break
                if ss == "":
                    break
                if TABLE_TITLE.match(ss) or title_lines:
                    title_lines.append(ss)
                    parser.i += 1
                    continue
                break
            title = " ".join(title_lines).strip()
            headers, rows = collect_ascii_table(parser)
            if headers or rows:
                add_table(doc, title, headers, rows)
            continue

        # List
        if s.startswith("- "):
            items = collect_list(parser)
            for it in items:
                add_list_item(doc, it)
            continue

        # Preformatted block (indented by >= 3 spaces)
        if line.startswith("   "):
            block = collect_preformatted(parser)
            if block:
                # Decide: is this a formula (single short line with `=` and trailing `(N)`)?
                is_formulaish = all(
                    ("=" in ln or "≈" in ln or ln.strip() == "") for ln in block
                ) and any(re.search(r"\(\d+\)\s*$", ln) for ln in block)
                add_preformatted_paragraph(
                    doc, block, monospace=not is_formulaish
                )
            continue

        # References list at end
        rm = REFERENCE_ITEM.match(line)
        if rm and not s.startswith("|"):
            num = rm.group(1)
            text_lines = [rm.group(2).strip()]
            parser.i += 1
            # Collect continuation lines
            while parser.i < parser.n:
                nl = parser.lines[parser.i]
                ns = nl.strip()
                if ns == "":
                    break
                if REFERENCE_ITEM.match(nl):
                    break
                if nl.startswith("    ") or nl.startswith("   "):
                    text_lines.append(ns)
                    parser.i += 1
                    continue
                break
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            p.paragraph_format.first_line_indent = Cm(1.25)
            p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
            r = p.add_run(f"{num}. {' '.join(text_lines)}")
            r.font.name = "Times New Roman"
            r.font.size = Pt(14)
            continue

        # Regular paragraph
        text = collect_paragraph(parser)
        if text:
            add_body_paragraph(doc, text)


def render_document(doc, lines: List[str]):
    parser = Parser(lines)

    # Skip header bookkeeping
    while parser.i < parser.n:
        line = parser.lines[parser.i]
        s = line.strip()
        if CHAPTER_DIVIDER.match(line):
            # Look at next non-blank line — what chapter is it?
            j = parser.i + 1
            while j < parser.n and parser.lines[j].strip() == "":
                j += 1
            if j >= parser.n:
                break
            heading_line = parser.lines[j].strip()
            # Check if it's a real chapter heading
            # (next divider should be on j+1)
            if j + 1 < parser.n and CHAPTER_DIVIDER.match(parser.lines[j + 1]):
                if heading_line == "ПАСПОРТ ПРОЕКТА (служебная информация, в диплом не входит)":
                    parser.i = j + 2
                    # Skip until next chapter divider
                    while parser.i < parser.n:
                        if CHAPTER_DIVIDER.match(parser.lines[parser.i]):
                            break
                        parser.i += 1
                    continue
                if heading_line == "СОДЕРЖАНИЕ":
                    parser.i = j + 2
                    toc_lines: List[str] = []
                    while parser.i < parser.n:
                        if CHAPTER_DIVIDER.match(parser.lines[parser.i]):
                            break
                        toc_lines.append(parser.lines[parser.i])
                        parser.i += 1
                    # Don't render literal TOC — produce styled TOC
                    write_toc(doc, toc_lines)
                    continue
                # Real chapter heading
                add_centered_paragraph(
                    doc,
                    heading_line,
                    bold=True,
                    size=16,
                    space_before=0,
                    space_after=18,
                )
                parser.i = j + 2
                render_section_body(doc, parser)
                # Insert page break before next chapter
                if not parser.eof():
                    add_page_break(doc)
                continue
        if SECTION_DIVIDER.match(line):
            j = parser.i + 1
            while j < parser.n and parser.lines[j].strip() == "":
                j += 1
            if j < parser.n and SECTION_DIVIDER.match(parser.lines[j + 1] if j + 1 < parser.n else ""):
                heading_line = parser.lines[j].strip()
                # Section heading
                p = doc.add_paragraph(style="Heading 2")
                p.paragraph_format.first_line_indent = Cm(1.25)
                run = p.runs[0] if p.runs else p.add_run()
                run.text = heading_line
                run.font.name = "Times New Roman"
                run.font.size = Pt(14)
                run.bold = True
                parser.i = j + 2
                render_section_body(doc, parser)
                continue
        # Skip noise (e.g. ДИПЛОМНЫЙ ПРОЕКТ + Тема in opening)
        parser.i += 1


def main():
    if not TXT_PATH.exists():
        raise SystemExit(f"Source file not found: {TXT_PATH}")
    lines = TXT_PATH.read_text(encoding="utf-8").splitlines()

    doc = Document()
    configure_styles(doc)
    configure_page(doc)

    write_title_page(doc)
    render_document(doc, lines)

    doc.save(OUT_PATH)
    print(f"OK: wrote {OUT_PATH} ({OUT_PATH.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
