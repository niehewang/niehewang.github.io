from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[2]
SITE = "https://niehewang.github.io"
PAGES = ("index.html", "404.html", "ccf-2026.html", "research-workbench.html")


def srcset_urls(value):
    while value := value.lstrip(" ,\t\n\r\f"):
        parts = value.split(maxsplit=1)
        url = parts[0]
        descriptors = parts[1] if len(parts) == 2 else ""
        yield url.rstrip(",")
        # A URL can contain a comma, including in a data URL.
        value = descriptors if url.endswith(",") else descriptors.partition(",")[2]


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.references = []
        self.duplicates = []
        self.feed(path.read_text(encoding="utf-8-sig"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        line, _ = self.getpos()
        identifier = attributes.get("id")
        if identifier:
            if identifier in self.ids:
                self.duplicates.append((line, identifier))
            self.ids.add(identifier)

        for name in ("href", "src"):
            if attributes.get(name):
                self.references.append((line, attributes[name]))

        for name in ("srcset", "imagesrcset"):
            self.references.extend((line, url) for url in srcset_urls(attributes.get(name) or ""))


class Homepage(Page):
    def __init__(self, path):
        self.regions = []
        self.nav = {"zh": Counter(), "en": Counter()}
        self.dois = {"zh": Counter(), "en": Counter()}
        self.paper_counts = Counter()
        super().__init__(path)

    def handle_starttag(self, tag, attrs):
        super().handle_starttag(tag, attrs)
        attributes = dict(attrs)
        classes = (attributes.get("class") or "").split()
        if tag in {"nav", "section", "ul", "ol", "span"}:
            self.regions.append((tag, {attributes.get("id"), *classes}))
        if tag not in {"a", "li"}:
            return
        inside = set().union(*(markers for _, markers in self.regions))
        href = attributes.get("href") or ""
        for lang in ("zh", "en"):
            if f"nav-{lang}" in inside and tag == "a" and href.startswith("#"):
                self.nav[lang][unquote(href[1:]).removesuffix("-" + lang)] += 1
            if f"publications-{lang}" in inside and "pub-list" in inside:
                if tag == "li" and "pub-item" in classes:
                    self.paper_counts[lang] += 1
                if tag == "a" and "pub-title" in inside:
                    target = urlsplit(href)
                    if target.hostname in {"doi.org", "dx.doi.org"}:
                        self.dois[lang][unquote(target.path.lstrip("/")).lower()] += 1

    def handle_endtag(self, tag):
        if self.regions and self.regions[-1][0] == tag:
            self.regions.pop()

    def translation_errors(self):
        errors = []
        if self.paper_counts["zh"] != self.paper_counts["en"]:
            errors.append(f"index.html: publication counts differ "
                          f"(zh={self.paper_counts['zh']}, en={self.paper_counts['en']})")
        for what, entries in (("navigation target", self.nav), ("publication DOI", self.dois)):
            for key in sorted(entries["zh"].keys() | entries["en"].keys()):
                zh, en = entries["zh"][key], entries["en"][key]
                if zh != en:
                    errors.append(f"index.html: {what} {key!r} differs (zh={zh}, en={en})")
        return errors


def check_site():
    pages = {}
    errors = []
    for name in PAGES:
        path = ROOT / name
        if not path.is_file():
            errors.append(f"{name}: missing page")
            continue
        if name == "index.html":
            pages[path] = Homepage(path)
            errors.extend(pages[path].translation_errors())
        else:
            pages[path] = Page(path)

    for page_path, page in tuple(pages.items()):
        for line, identifier in page.duplicates:
            errors.append(f"{page_path.name}:{line}: duplicate id {identifier!r}")

        # GitHub Pages serves the 404 document at the URL the visitor requested.
        request_path = "/missing/example/" if page_path.name == "404.html" else f"/{page_path.name}"
        for line, reference in page.references:
            target = urlsplit(urljoin(f"{SITE}{request_path}", reference))
            if target.scheme not in {"http", "https"} or target.hostname != "niehewang.github.io":
                continue

            if target.path == request_path:
                path = page_path
            else:
                path = ROOT / unquote(target.path.lstrip("/"))
                if path.is_dir():
                    path /= "index.html"

            if not path.is_file():
                errors.append(f"{page_path.name}:{line}: missing target {reference!r}")
            elif target.fragment and path.suffix == ".html":
                if path not in pages:
                    pages[path] = Page(path)
                if unquote(target.fragment) not in pages[path].ids:
                    errors.append(f"{page_path.name}:{line}: missing anchor {reference!r}")

    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Checked local links and anchors on {len(PAGES)} pages and matched the bilingual navigation and publication lists.")


if __name__ == "__main__":
    check_site()
