"""Refresh public board contact links from NCSBN (never license records).

Run from the repo root. Review the resulting diff before releasing.
"""
import concurrent.futures
import html
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urljoin

BASE = 'https://www.ncsbn.org'
DIRECTORY = BASE + '/membership/us-members/contact-bon.page'

def fetch(url):
    return subprocess.check_output(['curl', '--fail', '--silent', '--show-error',
                                    '--location', '--max-time', '30', url], text=True)

def member(entry):
    path, label = entry
    page_url = urljoin(BASE, html.unescape(path))
    page = fetch(page_url)
    cards = re.findall(r'<h[12][^>]*>(.*?)</h[12]>.*?<a[^>]*href="([^"]+)"[^>]*>\s*Visit Website', page, re.S)
    if not cards:
        raise ValueError(f'Missing board metadata: {page_url}')
    return [dict(label=html.unescape(label).strip(), name=html.unescape(re.sub('<[^>]+>', '', title)).removeprefix('Contact ').strip(),
                 url=html.unescape(website), provenanceUrl=page_url) for title, website in cards]

if __name__ == '__main__':
    entries = re.findall(r'href="(/bon-member-details/[^"]+)"[^>]*>(.*?)</a>', fetch(DIRECTORY), re.S)
    entries = [(path, re.sub('<[^>]*>.*?</[^>]*>', '', label, flags=re.S).replace('*', '').strip()) for path, label in entries]
    entries = [(path, label) for path, label in entries if label.strip() not in
               {'American Samoa', 'Guam', 'Northern Mariana Islands', 'Virgin Islands'}]
    if len(entries) < 51:
        raise ValueError('Directory shape changed; refusing partial refresh')
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
        boards = [board for group in executor.map(member, entries) for board in group]
    target = Path('frontend/src/data/nursing-boards.json')
    target.write_text(json.dumps(boards, indent=2) + '\n')
    print(f'Saved {len(boards)} board contact resources. Review before release.')
