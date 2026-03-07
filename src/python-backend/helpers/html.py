import re
from html import unescape

BODY_TAG_PATTERN = re.compile(r"<body\b[^>]*>(.*?)</body>", re.IGNORECASE | re.DOTALL)
SCRIPT_STYLE_PATTERN = re.compile(r"<(script|style)\b[^>]*>.*?</\1>", re.IGNORECASE | re.DOTALL)
SVG_PATTERN = re.compile(r"<svg\b[^>]*>.*?</svg>", re.IGNORECASE | re.DOTALL)
IMG_PATTERN = re.compile(r"<img\b[^>]*?/?>", re.IGNORECASE | re.DOTALL)
HTML_TAG_PATTERN = re.compile(r"<[^>]+>")
WHITESPACE_PATTERN = re.compile(r"\s+")
CLASS_ATTR_PATTERN = re.compile(r'\sclass\s*=\s*(".*?"|\'.*?\'|[^\s>]+)', re.IGNORECASE | re.DOTALL)
STYLE_ATTR_PATTERN = re.compile(r'\sstyle\s*=\s*(".*?"|\'.*?\'|[^\s>]+)', re.IGNORECASE | re.DOTALL)



def extract_body_html(html):
    if not html:
        return ""

    match = BODY_TAG_PATTERN.search(html)
    body_html = html.strip()
    if match:
        body_html = match.group(1).strip()

    body_html = SCRIPT_STYLE_PATTERN.sub("", body_html)
    body_html = SVG_PATTERN.sub("", body_html)
    body_html = IMG_PATTERN.sub("", body_html)
    body_html = CLASS_ATTR_PATTERN.sub("", body_html)
    body_html = STYLE_ATTR_PATTERN.sub("", body_html)
    return body_html
