"""Keep navigation complete when a topic is added or moved."""
import re
import unittest
from datetime import date
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
INDEX = DOCS / 'INDEX.md'
AGENTS = ROOT / 'AGENTS.md'


def links(page):
    markdown = re.sub(r'^```.*?^```[ \t]*$', '', page.read_text(encoding='utf8'), flags=re.M | re.S)
    for href in re.findall(r'\]\(([^)]+)\)', markdown):
        url = urlsplit(href)
        if not url.scheme and not url.netloc:
            target = (page.parent / unquote(url.path)).resolve() if url.path else page
            yield target, unquote(url.fragment)


def targets(page):
    return {path for path, _ in links(page)}


class Documentation(unittest.TestCase):
    def test_navigation(self):
        pages = set(DOCS.rglob('*.md')) - {INDEX}
        self.assertFalse(pages - targets(INDEX), pages - targets(INDEX))
        self.assertFalse(({INDEX} | {p for p in pages if 'history' not in p.parts}) - targets(AGENTS))
        for page in pages:
            with self.subTest(page=page):
                self.assertIn(INDEX, targets(page))
        for spec in (ROOT / 'examples').glob('*/spec.json'):
            self.assertIn(DOCS / 'games' / (spec.parent.name + '.md'), pages)

    def test_links(self):
        for page in [AGENTS, ROOT / 'README.md', *DOCS.rglob('*.md')]:
            for target, fragment in links(page):
                with self.subTest(page=page, target=target, fragment=fragment):
                    self.assertTrue(target.is_relative_to(ROOT) and target.exists())
                    if fragment and target.suffix == '.md':
                        headings = re.findall(r'^#+ (.+)$', target.read_text(encoding='utf8'), re.M)
                        self.assertIn(fragment, {re.sub(r'[^\w -]', '', h.lower()).replace(' ', '-') for h in headings})

    def test_history_dates(self):
        history = DOCS / 'history'
        for page in history.rglob('*.md'):
            with self.subTest(page=page):
                self.assertRegex(page.name, r'^\d{4}-\d\d-\d\d-.+\.md$')
                day = date.fromisoformat(page.name[:10])
                self.assertEqual(page.parent, history / day.strftime('%Y/%m'))
