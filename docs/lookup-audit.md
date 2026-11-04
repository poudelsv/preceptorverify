# Official lookup route audit — November 4, 2026

The application defaults to the search route in `frontend/src/data/direct-lookups.json`, rather than the board-contact homepage. That catalogue covers 50 states and DC for RN, LPN/LVN, APRN/NP and MD (204 profession/state combinations), with separate routes where the boards differ. It contains the source page, review date, access instructions and any review limitation for every route. The original NCSBN/FSMB board-contact files remain reference metadata; their URLs are not used as the primary lookup destinations.

## What was checked

- Followed official board/government verification links, including vendor-hosted portals explicitly linked by those authorities. Followed visible public-search navigation where an initial link opened a menu or dashboard. Examples include Iowa’s physician form, Massachusetts nursing `/search`, Washington HELMS and Vermont’s separate medical search site.
- Checked all 81 unique final catalogue/national entry URLs with unauthenticated GET requests. Raw reachability findings are in [lookup-link-checks.json](lookup-link-checks.json). The on-demand checker is `python3 scripts/check-lookup-links.py`.
- Inspected browser forms across the shared state portals and individual nursing/medical portals. Browser review exposed forms that plain HTTP could not see, as well as genuine upstream errors. Some JavaScript portals did not finish loading, and some sites blocked access.
- Did not accept terms, solve CAPTCHA, sign in to a third-party provider, submit clinician searches, purchase verifications or copy clinician records.
- A successful HTTP response or an input count does not prove a working provider search. Conversely, command-line failures did not establish that the ordinary browser form was unavailable. This is a routing audit, not certification of uninterrupted third-party availability.

## Required steps and review limitations

- **Alabama nursing:** ABN’s current outage notice says its usual verification is unavailable and its Nursys data is current through August 31, 2026. RN/LPN routes open Nursys with a visible warning and the interim-list reference. APRN opens ABN’s current advanced-practice interim lists and is explicitly labeled an interim notice, not an instant search. Sources: [ABN employer notice](https://www.abn.alabama.gov/recently-licensed/), [APRN notice](https://www.abn.alabama.gov/aprn/).
- **Nursys-directed nursing boards:** Arizona, Idaho, Iowa, Louisiana LPN, Missouri and Wyoming use the board-directed Nursys QuickConfirm route. Terms and any required employer certification remain intact. Wyoming’s ORBS link is for CNAs, so it is not presented as its RN/LPN search. State and APRN reporting coverage must be checked on the official service.
- **Alaska:** device security check prevented form confirmation. **Arizona/Wyoming MD:** board-linked portal firewall/security checks prevented form confirmation.
- **New Hampshire:** the OPLC-linked endpoint displayed an Internal Server Error. **New Jersey:** the verification endpoint displayed “The service is unavailable.” **Tennessee:** the state-linked endpoint could not be reached. Their links remain the authority-linked direct routes with visible review notices and official fallback references.
- **Minnesota:** the board-linked nursing and medical search apps did not finish loading during review. Their exact public-search routes are retained with a visible limitation notice.
- **New York:** browser title says Online Registration Renewal, but after JavaScript loads the page displays Verification Search with Search By/Profession controls. The title alone is misleading. NYSED also displays a database-maintenance notice.
- **Louisiana MD, Nevada MD and New Mexico MD:** selected routes are explicitly linked by their respective boards; JavaScript/public-register rendering could not be fully confirmed during the browser checks. They are labeled interactive portals, not independently proven search results.
- **Texas MD:** the profile search opens its required Search Notice. That acknowledgement is not bypassed. Other portals may require CAPTCHA, selecting a profession, accepting use restrictions or loading JavaScript.

## National certification routes

- **AMCB:** direct first/last-name and certification-number directory confirmed. The directory itself says its instant results are not primary-source verification; official verification letters use a separate purchase process. The app states this distinction.
- **ANCC:** direct certification verification portal confirmed to redirect to ANCC/ANA sign-in. Labeled sign-in required.
- **NPCB/AANPCB:** direct employer order form confirmed. Labeled paid request; the board requires identifying details and a signed release. No request is submitted by PreceptorVerify.
- **NCCPA:** direct Verify Board Certification form confirmed.
- **ABMS:** Certification Matters doctor search form confirmed. Consumer/professional-use distinctions remain in the description.

## State routes

All links below are entry pages, not prefilled clinician queries. Shared portals may require the user to choose the profession. The catalogue source URLs provide the official provenance for each entry.

| State | RN / usual APRN route | LPN/LVN override | APRN override | MD |
| --- | --- | --- | --- | --- |
| AL | [Open](https://www.nursys.com/LQC/LQCTerms.aspx) | Same as nursing | [Open](https://www.abn.alabama.gov/aprn/) | [Open](https://dashboard.albme.gov/Verification/search.aspx) |
| AK | [Open](https://www.commerce.alaska.gov/cbp/main/Search/Professional) | Same as nursing | Same as nursing | [Open](https://www.commerce.alaska.gov/cbp/main/Search/Professional) |
| AZ | [Open](https://www.nursys.com/LQC/LQCTerms.aspx) | Same as nursing | Same as nursing | [Open](https://azbomv7prod.glsuite.us/ui/public?LicenseeSearch=) |
| AR | [Open](https://arsbn.boardsofnursing.org/licenselookup) | Same as nursing | Same as nursing | [Open](https://armedicalboard.adh.arkansas.gov/public/verify/Default.aspx) |
| CA | [Open](https://search.dca.ca.gov/) | [Open](https://search.dca.ca.gov/) | Same as nursing | [Open](https://search.dca.ca.gov/?BD=800&TP=8002) |
| CO | [Open](https://apps2.colorado.gov/dora/licensing/Lookup/LicenseLookup.aspx) | Same as nursing | Same as nursing | [Open](https://apps2.colorado.gov/dora/licensing/Lookup/LicenseLookup.aspx) |
| CT | [Open](https://www.elicense.ct.gov/Lookup/LicenseLookup.aspx) | Same as nursing | Same as nursing | [Open](https://www.elicense.ct.gov/Lookup/LicenseLookup.aspx) |
| DE | [Open](https://delpros.delaware.gov/OH_VerifyLicense) | Same as nursing | Same as nursing | [Open](https://delpros.delaware.gov/OH_VerifyLicense) |
| DC | [Open](https://dohenterprise.my.site.com/ver/s/) | Same as nursing | Same as nursing | [Open](https://dohenterprise.my.site.com/ver/s/) |
| FL | [Open](https://mqa-internet.doh.state.fl.us/MQASearchServices/HealthCareProviders) | Same as nursing | Same as nursing | [Open](https://mqa-internet.doh.state.fl.us/MQASearchServices/HealthCareProviders) |
| GA | [Open](https://goals.sos.ga.gov/GASOSOneStop/s/licensee-search) | Same as nursing | Same as nursing | [Open](https://gateway.medicalboard.georgia.gov/verification/search.aspx) |
| HI | [Open](https://mypvl.dcca.hawaii.gov/public-license-search/) | Same as nursing | Same as nursing | [Open](https://mypvl.dcca.hawaii.gov/public-license-search/) |
| ID | [Open](https://www.nursys.com/LQC/LQCTerms.aspx) | Same as nursing | Same as nursing | [Open](https://edopl.idaho.gov/OnlineServices/?link=PubSearch) |
| IL | [Open](https://online-dfpr.micropact.com/lookup/licenselookup.aspx) | Same as nursing | Same as nursing | [Open](https://online-dfpr.micropact.com/lookup/licenselookup.aspx) |
| IN | [Open](https://mylicense.in.gov/EVerification/Search.aspx) | Same as nursing | Same as nursing | [Open](https://mylicense.in.gov/EVerification/Search.aspx) |
| IA | [Open](https://www.nursys.com/LQC/LQCTerms.aspx) | Same as nursing | Same as nursing | [Open](https://amanda-portal.idph.state.ia.us/ibm/portal/#/license/license_query) |
| KS | [Open](https://portal.egov.ksbn.ks.gov/verification/) | Same as nursing | Same as nursing | [Open](https://www.kansas.gov/ssrv-ksbhada/search.html) |
| KY | [Open](https://kybn.boardsofnursing.org/licenselookup) | Same as nursing | Same as nursing | [Open](https://web1.ky.gov/GenSearch/LicenseSearch.aspx?AGY=5) |
| LA | [Open](https://lsbn.boardsofnursing.org/licenselookup) | [Open](https://www.nursys.com/LQC/LQCTerms.aspx) | Same as nursing | [Open](https://online.lasbme.org/#/verifylicense) |
| ME | [Open](https://www.pfr.maine.gov/ALMSOnline/ALMSQuery/SearchIndividual.aspx?Board=1310) | Same as nursing | Same as nursing | [Open](https://www.pfr.maine.gov/ALMSOnline/ALMSQuery/SearchIndividual.aspx?Board=376) |
| MD | [Open](https://mdchart.health.maryland.gov/CHART/s/license-lookup) | Same as nursing | Same as nursing | [Open](https://www.mbp.state.md.us/bpqapp/) |
| MA | [Open](https://checkahealthlicense.mass.gov/search) | Same as nursing | Same as nursing | [Open](https://findmydoctor.mass.gov/) |
| MI | [Open](https://aca-prod.accela.com/MILARA/GeneralProperty/PropertyLookUp.aspx?isLicensee=Y&TabName=APO) | Same as nursing | Same as nursing | [Open](https://aca-prod.accela.com/MILARA/GeneralProperty/PropertyLookUp.aspx?isLicensee=Y&TabName=APO) |
| MN | [Open](https://mbn.hlb.state.mn.us/#/onlineEntitySearch) | Same as nursing | Same as nursing | [Open](https://bmp.hlb.state.mn.us/#/onlineEntitySearch) |
| MS | [Open](https://gateway.licensure.msbn.ms.gov/Verification/search.aspx) | Same as nursing | Same as nursing | [Open](https://gateway.msbml.ms.gov/verification/search.aspx) |
| MO | [Open](https://www.nursys.com/LQC/LQCTerms.aspx) | Same as nursing | Same as nursing | [Open](https://mopro.mo.gov/license/s/license-search) |
| MT | [Open](https://ebizws.mt.gov/PUBLICPORTAL/searchform?mylist=licenses) | Same as nursing | Same as nursing | [Open](https://ebizws.mt.gov/PUBLICPORTAL/searchform?mylist=licenses) |
| NE | [Open](https://www.nebraska.gov/LISSearch/search.cgi?new=1&stype=I) | Same as nursing | Same as nursing | [Open](https://www.nebraska.gov/LISSearch/search.cgi?new=1&stype=I) |
| NV | [Open](https://nvbn.boardsofnursing.org/licenselookup) | Same as nursing | Same as nursing | [Open](https://nsbme.us.thentiacloud.net/webs/nsbme/register/) |
| NH | [Open](https://forms.nh.gov/licenseverification/) | Same as nursing | Same as nursing | [Open](https://forms.nh.gov/licenseverification/) |
| NJ | [Open](https://newjersey.mylicense.com/verification/Search.aspx) | Same as nursing | Same as nursing | [Open](https://newjersey.mylicense.com/verification/Search.aspx) |
| NM | [Open](https://nmbn.boardsofnursing.org/licenselookup) | Same as nursing | Same as nursing | [Open](https://nmrldlpi.my.site.com/nmmb/s/searchlicense) |
| NY | [Open](https://eservices.nysed.gov/professions/verification-search) | Same as nursing | Same as nursing | [Open](https://eservices.nysed.gov/professions/verification-search) |
| NC | [Open](https://portal.ncbon.com/licenseverification/search.aspx) | Same as nursing | Same as nursing | [Open](https://portal.ncmedboard.org/verification/search.aspx) |
| ND | [Open](https://ndbon.boardsofnursing.org/licenselookup) | Same as nursing | Same as nursing | [Open](https://www.ndbom.org/public/find_verify/verify.asp) |
| OH | [Open](https://elicense.ohio.gov/oh_verifylicense) | Same as nursing | Same as nursing | [Open](https://elicense.ohio.gov/oh_verifylicense) |
| OK | [Open](https://okbn.boardsofnursing.org/licenselookup) | Same as nursing | Same as nursing | [Open](https://www.medicalboard.ok.gov/s/license-lookup) |
| OR | [Open](https://osbn.boardsofnursing.org/licenselookup) | Same as nursing | Same as nursing | [Open](https://omb.oregon.gov/search) |
| PA | [Open](https://www.pals.pa.gov/pages/search.html) | Same as nursing | Same as nursing | [Open](https://www.pals.pa.gov/pages/search.html) |
| RI | [Open](https://healthri.mylicense.com/verification/Search.aspx?facility=N) | Same as nursing | Same as nursing | [Open](https://healthri.mylicense.com/verification/Search.aspx?facility=N) |
| SC | [Open](https://verify.llronline.com/LicLookup/Nurse/Nurse.aspx?div=17) | Same as nursing | Same as nursing | [Open](https://verify.llronline.com/LicLookup/Med/Med.aspx?div=16) |
| SD | [Open](https://sdbon.boardsofnursing.org/licenselookup) | Same as nursing | Same as nursing | [Open](https://my.sdbmoe.gov/licensee_lookup_and_verification_empty_layout) |
| TN | [Open](https://internet.health.tn.gov/Licensure/) | Same as nursing | Same as nursing | [Open](https://internet.health.tn.gov/Licensure/) |
| TX | [Open](https://txbn.boardsofnursing.org/licenselookup) | Same as nursing | Same as nursing | [Open](https://profile.tmb.state.tx.us/Search.aspx) |
| UT | [Open](https://secure.utah.gov/llv/search/index.html) | Same as nursing | Same as nursing | [Open](https://secure.utah.gov/llv/search/index.html) |
| VT | [Open](https://secure.professionals.vermont.gov/prweb/PRServletCustom/V9csDxL3sXkkjMC_FR2HrA%5B%5B*/!STANDARD?UserIdentifier=LicenseLookupGuestUser) | Same as nursing | Same as nursing | [Open](https://search.medicallicensing.vermont.gov/) |
| VA | [Open](https://dhp.virginiainteractive.org/Lookup/Index) | Same as nursing | Same as nursing | [Open](https://dhp.virginiainteractive.org/Lookup/Index) |
| WA | [Open](https://wahelms.my.site.com/s/license-search) | Same as nursing | Same as nursing | [Open](https://wahelms.my.site.com/s/license-search) |
| WV | [Open](https://wvrn.boardsofnursing.org/licenselookup) | [Open](https://wvpn.boardsofnursing.org/licenselookup) | Same as nursing | [Open](https://wvbom.wv.gov/public/search/index.asp) |
| WI | [Open](https://license.wi.gov/s/license-lookup) | Same as nursing | Same as nursing | [Open](https://license.wi.gov/s/license-lookup) |
| WY | [Open](https://www.nursys.com/LQC/LQCTerms.aspx) | Same as nursing | Same as nursing | [Open](https://wybomv7prod.glsuite.us/GLSuiteWeb/Clients/WYBOM/Public/Licenseesearch.aspx?SearchType=Physician) |

## Maintenance

Review official changes before editing the catalogue. Preserve the source citation and use restrictions. Re-run the checker when URLs change (`--only-new` checks additions while retaining the same-day existing report), update review notes after human inspection, then run `npm test` and `npm run build`. Do not infer license status from link availability.
