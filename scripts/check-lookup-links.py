#!/usr/bin/env python3
"""Check public lookup entry pages only; never query a clinician or accept terms.

HTTP reachability is not proof of a working search form. Human source review
and browser checks are documented separately. Run on demand, not at app startup.
"""
import argparse
import concurrent.futures
import datetime
import html
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / 'frontend/src/data/direct-lookups.json'
NATIONAL = [
    'https://www.nursys.com/LQC/LQCTerms.aspx',
    'https://ams.amcbmidwife.org/amcbssa/f?p=AMCBSSA:17800',
    'https://certification.nursingworld.org/verify',
    'https://candidateportal.aanpcert.org/verification/select',
    'https://portal.nccpa.net/verifypac',
    'https://www.certificationmatters.org/find-my-doctor/',
]

def check(url):
    try:
        result = subprocess.run([
            'curl', '--location', '--silent', '--show-error', '--max-time', '25',
            '--max-redirs', '6', '--max-filesize', '5000000', '--user-agent',
            'Mozilla/5.0', '--write-out', '\n__CHECK__%{http_code} %{url_effective}', url,
        ], capture_output=True, text=True, timeout=30)
        page, _, trailer = result.stdout.rpartition('\n__CHECK__')
        code, _, final = trailer.partition(' ')
        title = re.search(r'<title[^>]*>(.*?)</title>', page, re.I | re.S)
        title = re.sub(r'\s+', ' ', html.unescape(title[1])).strip()[:180] if title else ''
        # Do not record per-request challenge tokens or IP-bearing query strings.
        parsed = urlsplit(final)
        final = final if final == url else urlunsplit((parsed.scheme, parsed.netloc, parsed.path, '', ''))
        blocked = bool(re.search(r'access denied|request blocked|just a moment|incapsula|validate.perfdrive|captcha|bot challenge|not authorized', title + ' ' + page[:6000], re.I))
        return dict(url=url, httpStatus=int(code or 0), finalUrl=final, title=title,
                    formElements=len(re.findall(r'<(?:input|select|textarea)\b', page, re.I)),
                    automatedAccessBlocked=blocked,
                    error=('Request failed or timed out' if result.returncode else None))
    except Exception:
        return dict(url=url, httpStatus=0, finalUrl='', title='', formElements=0,
                    automatedAccessBlocked=False, error='Request failed or timed out')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--only-new', action='store_true', help='Keep existing checks and check only newly added URLs')
    args = parser.parse_args()
    catalog = json.loads(CATALOG.read_text())
    urls = sorted({item['url'] for routes in catalog.values() for item in routes.values()} | set(NATIONAL))
    report_path = ROOT / 'docs/lookup-link-checks.json'
    previous = {x['url']:x for x in json.loads(report_path.read_text())['checks']} if args.only_new and report_path.exists() else {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        new_checks = list(pool.map(check, [url for url in urls if url not in previous]))
    previous.update({x['url']:x for x in new_checks})
    checks = [previous[url] for url in urls]
    report = dict(checkedOn=datetime.datetime.now(datetime.timezone.utc).date().isoformat(),
                  method='Unauthenticated GET of blank entry pages; no searches submitted, terms accepted, CAPTCHA solved or records accessed. HTTP 200 and form-element counts do not establish a functioning search. Official-source links and browser findings are recorded in the catalogue and audit notes.',
                  checks=checks)
    (ROOT / 'docs/lookup-link-checks.json').write_text(json.dumps(report, indent=2) + '\n')
    for item in new_checks:
        print(item['httpStatus'], item['formElements'], 'blocked' if item['automatedAccessBlocked'] else '', item['url'], item['title'])

if __name__ == '__main__':
    main()
