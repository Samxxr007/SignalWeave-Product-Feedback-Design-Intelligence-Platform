import re
import html


def clean_text(text: str, strip_html: bool = True, remove_urls: bool = True) -> dict:
    original = text
    # Strip HTML entities and tags
    operations = []
    if strip_html:
        operations.append("html_stripped")
        text = html.unescape(text)
        text = re.sub(r'<[^>]+>', ' ', text)
    # Remove URLs
    if remove_urls:
        operations.append('url_removed')
        text = re.sub(r'http\S+|www\.\S+', '', text)
    # Normalize apostrophes
    text = text.replace('\u2019', "'").replace('\u2018', "'")
    # Remove special chars except apostrophes, periods, commas, exclamation, question, hyphen
    retained = ("" if strip_html else "<>=") + ("" if remove_urls else ":/@?=&%#_")
    text = re.sub(r"[^a-zA-Z0-9\s'.,!?" + re.escape(retained) + "-]", ' ', text)
    # Normalize whitespace
    text = re.sub(r'\s+', ' ', text).strip()
    operations.extend(["special_chars_removed", "whitespace_normalized"])
    return {"original": original, "cleaned": text, "operations": operations}
