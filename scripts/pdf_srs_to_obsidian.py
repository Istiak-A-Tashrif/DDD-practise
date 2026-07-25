from pathlib import Path
import re

from pypdf import PdfReader


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Developer_Hiring_Platform_MVP_SRS.pdf"
OUTPUT = ROOT / "Vault" / "Developer_Hiring_Platform_MVP_SRS"

SECTION_TITLES = {
    1: "Introduction",
    2: "Overall Description",
    3: "User Classes and Permissions",
    4: "Functional Requirements",
    5: "Business Rules",
    6: "External Interface Requirements",
    7: "Data Requirements",
    8: "Non-Functional Requirements",
    9: "Error Handling and Edge Cases",
    10: "Reporting and Analytics",
    11: "MVP Exclusions",
    12: "Acceptance Criteria",
    13: "Glossary",
}


def extract_text() -> str:
    pages = []
    for page_number, page in enumerate(PdfReader(SOURCE).pages, start=1):
        text = page.extract_text() or ""
        text = re.sub(
            r"^Software Requirements Specification \| Developer Hiring and Project Marketplace\s*$",
            "",
            text,
            flags=re.MULTILINE,
        )
        text = re.sub(rf"^\s*{page_number}\s*$", "", text, flags=re.MULTILINE)
        pages.append(text.strip())
    return "\n".join(pages)


def normalize(text: str) -> str:
    text = text.replace("\u2022", "- ")
    text = re.sub(r"(?<=\w)-\n(?=\w)", "", text)
    text = re.sub(r"(?<![.!?:\]])\n(?=[a-z])", " ", text)
    text = re.sub(r" {2,}", " ", text)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def to_markdown(section_number: int, body: str) -> str:
    title = SECTION_TITLES[section_number]
    body = normalize(body)
    body = re.sub(
        rf"^{section_number}\.\s+{re.escape(title)}\s*",
        "",
        body,
        count=1,
    )
    body = re.sub(
        rf"(?m)^({section_number}\.\d+(?:\.\d+)*)\s+(.+)$",
        lambda match: f"## {match.group(1)} {match.group(2)}",
        body,
    )
    body = re.sub(
        r"(?m)^((?:FR|NFR|BR|ERR)-[A-Z]+-\d{3}|BR-\d{3}|ERR-\d{3})\s+-\s+(.+?)\s+\[(Must|Should|Could)\]$",
        lambda match: (
            f"### {match.group(1)} — {match.group(2)}\n"
            f"**Priority:** {match.group(3)}"
        ),
        body,
    )
    body = re.sub(r"(?<!\n)\n(?=##+ )", "\n\n", body)
    body = re.sub(r"(?m)^(\*\*Priority:\*\* .+)\n(?!\n)", r"\1\n\n", body)
    frontmatter = (
        "---\n"
        f"title: \"{section_number}. {title}\"\n"
        "document: Developer Hiring and Project Marketplace MVP SRS\n"
        "version: \"1.0\"\n"
        "status: MVP Baseline\n"
        "source: \"[[Developer_Hiring_Platform_MVP_SRS.pdf]]\"\n"
        f"section: {section_number}\n"
        "tags:\n"
        "  - srs\n"
        "  - developer-hiring-platform\n"
        "  - mvp\n"
        "---\n\n"
    )
    navigation = (
        f"# {section_number}. {title}\n\n"
        "> [!info] Source\n"
        "> Obsidian edition derived from `Developer_Hiring_Platform_MVP_SRS.pdf`, "
        "version 1.0 (July 25, 2026).\n\n"
    )
    return frontmatter + navigation + body + "\n"


def main() -> None:
    text = extract_text()
    start = text.index("1. Introduction", text.index("1. Introduction") + 1)
    end = text.index("Appendix A - Requirement Summary")
    main_text = text[start:end]

    OUTPUT.mkdir(parents=True, exist_ok=True)
    filenames = {}
    for number, title in SECTION_TITLES.items():
        slug = title.replace(" ", "_")
        filenames[number] = f"{number:02d}_{slug}.md"

    for number, title in SECTION_TITLES.items():
        marker = f"{number}. {title}"
        section_start = main_text.index(marker)
        if number < 13:
            next_marker = f"{number + 1}. {SECTION_TITLES[number + 1]}"
            section_end = main_text.index(next_marker, section_start)
        else:
            section_end = len(main_text)
        (OUTPUT / filenames[number]).write_text(
            to_markdown(number, main_text[section_start:section_end]),
            encoding="utf-8",
        )

    links = "\n".join(
        f"{number}. [[{Path(filenames[number]).stem}|{title}]]"
        for number, title in SECTION_TITLES.items()
    )
    index = (
        "---\n"
        "title: Developer Hiring and Project Marketplace — MVP SRS\n"
        "aliases:\n"
        "  - Developer Hiring Platform SRS\n"
        "version: \"1.0\"\n"
        "status: MVP Baseline\n"
        "date: 2026-07-25\n"
        "tags:\n"
        "  - srs\n"
        "  - developer-hiring-platform\n"
        "  - mvp\n"
        "---\n\n"
        "# Developer Hiring and Project Marketplace\n\n"
        "## Software Requirements Specification — MVP\n\n"
        "> [!abstract] Document purpose\n"
        "> Requirements baseline for a developer-focused hiring and project "
        "marketplace supporting guest applications and proposals, configurable "
        "pipelines, PDF assessments, interview scheduling, and opt-in developer portfolios.\n\n"
        "## Document control\n\n"
        "| Field | Value |\n"
        "|---|---|\n"
        "| Version | 1.0 |\n"
        "| Status | MVP Baseline |\n"
        "| Prepared for | Product Design and Development |\n"
        "| Prepared by | Istiak Ahmed Tashrif |\n"
        "| Date | July 25, 2026 |\n"
        "| Original | `Developer_Hiring_Platform_MVP_SRS.pdf` |\n\n"
        "## Sections\n\n"
        f"{links}\n\n"
        "## Primary flows\n\n"
        "- Employer creates an opportunity → guest submits → employer manages the "
        "pipeline → assessment/interview occurs when configured → outcome is recorded.\n"
        "- Guest creates an account → verifies the same email → prior applications "
        "and proposals are linked → future status updates become trackable.\n\n"
        "## Related requirement groups\n\n"
        "- Authentication: `FR-AUTH-*`\n"
        "- Companies: `FR-COMP-*`\n"
        "- Jobs and applications: `FR-JOB-*`, `FR-APP-*`\n"
        "- Pipelines and candidates: `FR-PIPE-*`, `FR-CAND-*`\n"
        "- Assessments and interviews: `FR-ASMT-*`, `FR-INT-*`\n"
        "- Projects and proposals: `FR-PROJ-*`, `FR-PROP-*`\n"
        "- Quality attributes: `NFR-*`\n"
    )
    (OUTPUT / "00_SRS_Index.md").write_text(index, encoding="utf-8")


if __name__ == "__main__":
    main()
