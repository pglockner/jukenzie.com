"""What radio-globe/blocked.json may hold, for tool/check and tool/block.

The app (lib/src/data/block_list.dart in radio-globe) reads an entry it
doesn't understand as nothing at all, so a typo here would block nothing.
These rules refuse whatever the app would skip, and anything besides an
entry and its date: the file is public, and never says who asked or why.
"""

import json
import re

PATH = "radio-globe/blocked.json"
POLICY = "radio-globe/privacy/index.html"

MAX_BYTES = 100 * 1024
MAX_ENTRIES = 1000
KINDS = ("id", "stream", "site")

# The app's own rules (lib/src/data/block_list.dart), narrow on purpose. A host
# is lower-case ASCII, other letters as punycode, with a real ending and no
# dot after it; [0-9] and [a-z] rather than \d and \w, which take any script's.
UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
NAME = r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{0,57}[a-z0-9])"
OCTET = r"(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])"
# What a path or query holds, as written in an address.
CHAR = r"(?:[A-Za-z0-9._~!$&'()*+,;=:@-]|%[0-9A-Fa-f]{2})"
SITE = re.compile(NAME)
# Host, port if wanted, a path ("/", or one with more in it than slashes), and
# a query if any.
STREAM = re.compile(
    rf"(?:{NAME}|(?:{OCTET}\.){{3}}{OCTET})(?::([1-9][0-9]{{0,4}}))?(/(?:/*{CHAR}(?:{CHAR}|/)*)?)"
    rf"(?:\?((?:{CHAR}|[/?])*))?"
)
# A scheme such as "http://", which an entry is written without.
SCHEME = re.compile(r"[A-Za-z][A-Za-z0-9+.-]*://")
# "." and "..", which an address drops along the way.
DOT_SEGMENT = re.compile(r"/(?:\.|%2[eE]){1,2}(?:/|$)")
DATE = re.compile(r"\d{4}-\d{2}-\d{2}")
EFFECTIVE = re.compile(
    r"Effective (January|February|March|April|May|June|July|August|September|October|November|December)"
    r" \d{1,2}, \d{4}\."
)

# The sites the app takes for no one broadcaster's: _sharedHosts and
# _secondLevels in radio-globe's lib/src/data/related.dart.
SECOND_LEVELS = {"co", "com", "org", "net", "gov", "ac", "or", "ne", "gob", "edu"}
SHARED_HOSTS = set(
    """
    laut.fm zeno.fm radio.net radio.de radio.fr radio.it radio.es radio.at tunein.com streema.com mixlr.com
    radioking.com airtime.pro facebook.com fb.com instagram.com twitter.com x.com youtube.com google.com
    blogspot.com wixsite.com weebly.com wordpress.com linktr.ee shoutcast.com live365.com radionomy.com
    caster.fm onlineradiobox.com mytuner-radio.com radio.garden listen2myradio.com streamtheworld.com
    radio-browser.info github.io jimdo.com jimdofree.com webnode.com site123.me ucoz.ru narod.ru radiojar.com
    radio.co spreaker.com icecast.org myradiostream.com fmstream.org radiostationusa.fm
    """.split()
)


# For blocking only, beyond the sites above: hosts that serve streams for
# many owners, their subdomains with them, and endings under which anyone
# registers.
STREAM_HOSTS = ("streamguys1.com", "cloudfront.net", "akamaized.net", "securenetsystems.net", "blogspot.co.uk")
ENDINGS = {"eu.org", "me.uk", "fm.br"}


def shared_site(domain):
    if domain in ENDINGS or any(domain == host or domain.endswith("." + host) for host in STREAM_HOSTS):
        return True
    parts = domain.split(".")
    if len(parts) < 2:
        return True
    second_level = parts[-2] in SECOND_LEVELS and len(parts[-1]) == 2
    if second_level and len(parts) == 2:
        return True
    return ".".join(parts[-3 if second_level else -2 :]) in SHARED_HOSTS


def value_problem(kind, value):
    """Why the app would not act on this entry, or None."""
    if not isinstance(value, str) or not value or value != value.strip():
        return "is not text, or has spaces around it"
    if kind == "id":
        return None if UUID.fullmatch(value) else "is not a Radio Browser station ID (lower case, 36 characters)"
    if kind == "stream":
        if SCHEME.match(value):
            return 'is written with "http://" or "https://"; leave that off'
        match = STREAM.fullmatch(value)
        if not match or int(match[1] or 0) > 65535 or DOT_SEGMENT.search(match[2]):
            return "is not a host in lower case, a port if wanted and a path, such as stream.example.com:8000/live"
        # The front page of a host, with no port or query to tell a stream by.
        # 80 and 443 are the web's own: the app takes them for no port.
        if match[2] == "/" and match[1] in (None, "80", "443") and not match[3]:
            return 'ends in "/" alone, so it needs a port other than 80 and 443, or a query, to name a stream'
        return None
    if len(value) > 253 or not SITE.fullmatch(value):
        return "is not a domain in lower case, with other letters written as punycode (xn--)"
    if shared_site(value):
        return "is shared by many stations' owners, so the app ignores it"
    return None


def problems(text):
    """Every reason the app could not use this file as it is meant."""
    if len(text.encode()) > MAX_BYTES:
        return [f"the file is over {MAX_BYTES} bytes, which the app refuses whole"]
    try:
        file = json.loads(text)
    except ValueError as error:
        return [f"not JSON: {error}"]
    if not isinstance(file, dict) or set(file) != {"version", "blocked"}:
        return ['the file holds "version" and "blocked", and nothing else']
    if file["version"] != 1 or isinstance(file["version"], bool):
        return ['"version" must be 1']
    entries = file["blocked"]
    if not isinstance(entries, list):
        return ['"blocked" must be a list']
    if len(entries) > MAX_ENTRIES:
        return [f"over {MAX_ENTRIES} entries, which the app refuses whole"]
    found = []
    for number, entry in enumerate(entries, start=1):
        kinds = [k for k in KINDS if isinstance(entry, dict) and k in entry]
        if len(kinds) != 1 or set(entry) - {kinds[0], "since"}:
            found.append(f'entry {number}: one of "id", "stream" or "site", with "since" if wanted, and nothing else')
            continue
        if problem := value_problem(kinds[0], entry[kinds[0]]):
            found.append(f"entry {number}: {entry[kinds[0]]!r} {problem}")
        since = entry.get("since")
        if since is not None and not (isinstance(since, str) and DATE.fullmatch(since)):
            found.append(f'entry {number}: "since" is a date like 2027-01-09')
    return found


def written(entries):
    """The file's text, an entry to a line, so that a change shows as one."""
    lines = ",\n".join(f"    {json.dumps(entry, ensure_ascii=False)}" for entry in entries)
    body = f"[\n{lines}\n  ]" if entries else "[]"
    return f'{{\n  "version": 1,\n  "blocked": {body}\n}}\n'
