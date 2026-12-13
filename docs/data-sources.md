# Where Kagua's data would come from

Kagua is a check that an EPR scheme runs **before it pays** a recycling claim. The scheme is a producer responsibility organisation (PRO) such as KEPRO, or a producer's own scheme. Kagua owns no registry. It reads registries kept by parties the claimant does not control, and it keeps one thing of its own: the history of every claim it has checked.

Checked on 13 December 2026 against NEMA's published files and KEPRO's October 2025 EPR plan. The demo uses fictional sample facilities (`lib/tools/facilities.ts`), not this data.

## Why an EPR scheme needs this

The EPR Regulations (Legal Notice 176 of 2024) require schemes to:
- **Keep records of their contracts** with licensed waste service providers and recyclers (reg. 19(1)).
- **Report volumes** collected, transported, recycled and recovered to NEMA every year by 31 January, and to the counties (reg. 19(3)–(4)).
- **Run a "product traceability system"** and keep a "list of service providers and actors in the scheme" (reg. 16).
- **File an annual EPR audit and a report by an independent auditor approved by NEMA** to renew registration (reg. 11). NEMA also runs its own *control audits*, funded by 5% of membership fees (reg. 18(3)).

PROs pay subsidies down the chain. KEPRO's September–December 2026 framework splits them as follows (reported by IPS):

| Recipient | Share of subsidies |
|---|---|
| Collectors | 30% |
| Recyclers | 30% |
| Aggregators | 25% |
| Transporters | 15% |

Every payment rests on a claim: a weight, a photo, a place and a destination. Kagua checks the claim before the money moves, and keeps the evidence the auditor will ask for.

## What each check needs

| Kagua check | Needs | Source | Independent of the claimant? | Status |
|---|---|---|---|---|
| Destination | Licensed facilities: type, materials, location | NEMA *Inventory of Waste Management Facilities*, cross-checked with the PRO's contracted recyclers (reg. 19(1)) | Yes: NEMA licenses them | Public spreadsheet; checked below |
| Transport (new) | Licensed vehicles and the cargo they may carry | NEMA *List of waste transporters* | Yes | Public spreadsheet; checked below |
| History | The collector's past claims | Kagua's own record, keyed by the collector ID the PRO issues | Yes: built from earlier checks | Works now |
| Collector identity | Who the collector is and how they are paid | The PRO's own register (for KEPRO, TakaTrace), plus KRA PIN, which payment already requires | Partly: the PRO registers them | No public register exists |
| Collection point | Where the material was handed over | NEMA registers collection points and centres (EPR FAQ 2026, Q27). Counties register waste service providers. | Yes | Not published as a list; TakaTrace has a public collection-point locator |
| Material, weight, forensics | The photo and the claimed weight | The claim itself, from the PRO's or collection app's system | Judged from the photo, not trusted | Works now |

## The NEMA spreadsheets, checked

Both files are linked from [nema.go.ke/extended-producer-responsibility-epr](https://nema.go.ke/extended-producer-responsibility-epr/) and dated October 2024.

### Inventory of Waste Management Facilities

**Size:**
- 3,033 rows. NEMA licence numbers run from `NEMA/WM/DA/23` to `NEMA/WM/DA/3114`.
- Each row has a facility type, waste type, county, and latitude and longitude.

**Facility types:**

| Type | Facilities |
|---|---|
| Recycling | 996 |
| Transfer station / storage yard | 965 |
| Incinerator | 454 |
| Compost | 363 |
| Land fill | 94 |
| Dumpsite | 31 |
| Industrial furnace | 20 |

**Licensed recyclers for Kagua's materials:**

| Material | Recyclers |
|---|---|
| Plastics | 464 |
| Paper and carton | 128 |
| Metal | 223 |
| Glass | 10 (8 in Kajiado) |

**The cement-kiln case maps onto NEMA's own categories.** The 34 rows that mention cement or co-processing are licensed as *Incinerator*, *Industrial Furnace* or *Land Fill*, not *Recycling*. So the Destination check's rule ("recycling claims must end at a recycler that takes that material") can use NEMA's types directly.

**Quality problems an import has to handle:**

| Problem | Rows | Fix |
|---|---|---|
| Coordinates usable as given | 1,702 | Use as they are |
| Latitude and longitude swapped | 73 | Swap them back on import |
| Coordinates missing or unreadable | 908 | Geocode from the address and county, then confirm with the PRO. Until then, skip the distance check for those facilities |
| Mixed coordinate formats: decimal, degrees-minutes-seconds, degree signs | — | Parse each format on import |
| Waste types are free text ("Scrap Metal/Paper/Polythene") | — | A mapping table to Kagua's materials (PET, HDPE, PP, carton, metal, glass, mixed) |
| Company names repeat across sites (525 names) | — | Key by licence number, not name |
| No licence expiry dates | — | The list can't show whether a licence is still valid. Check the PRO's current contract instead, and refresh the snapshot when NEMA republishes it |

### List of waste transporters

**Size:** 14,957 vehicle licences (`NEMA/WM/TA/…`), covering 6,487 number plates and 5,021 operators. The cargo field holds categories such as scrap metal, garbage, waste paper, waste plastic and sewage.

**Use:** a new check. Is the truck on the delivery note licensed to carry that material? Kagua's sample claims have no vehicle field yet, so this is future work.

**Privacy:** many operators are individuals, listed with their names and personal email addresses. Kagua would store only the licence number, number plate, cargo category and county, and nothing else from this file. The raw files are not committed to this repository.

## How a scheme would run Kagua

1. **Registry sync, monthly or whenever NEMA republishes.**
   - A script imports both NEMA files.
   - It cleans the coordinates, maps waste types to materials, and keys each facility by licence number.
   - It joins the result with the PRO's list of contracted recyclers.
   - It replaces `FACILITIES`, and records each snapshot's date in every verdict, so an auditor can see which version of the registry was used.
2. **Claim intake.**
   - The PRO's system sends each claim to `POST /api/audit` before payment.
   - For KEPRO, that means a delivery or receipt logged in TakaTrace.
   - The claim carries the PRO's collector ID, the photo, the weight, the GPS point and time, and the destination facility's NEMA licence number.
3. **Verdict.**
   - Approve: the PRO pays.
   - Reject: the PRO withholds payment, with the reasons attached.
   - Review: a person at the PRO decides.
   - Kagua never moves money itself.
4. **Audit trail.**
   - Every verdict is stored with the evidence each agent saw: photo fingerprint, registry snapshot date, and the reasons in English and Kiswahili.
   - These records answer the questions in the reg. 19 annual report, the independent audit and NEMA's control audits.

## Not checked

- Whether NEMA's eCitizen portal exposes licence status that could be looked up per facility.
- Whether county registers of waste service providers are published.
- What data TakaTrace shares with outside tools; only its public landing page was seen.
- Whether files newer than October 2024 exist.
- The Kenya National Waste Pickers Welfare Association's membership: its figure of about 46,000 is its own and is not a register.

## Sources

- **NEMA:**
  - [EPR page with both spreadsheets](https://nema.go.ke/extended-producer-responsibility-epr/)
  - [EPR Regulations, L.N. 176 of 2024](https://nema.go.ke/wp-content/uploads/2025/06/LN176_2024.pdf)
  - [EPR FAQ 2026](https://nema.go.ke/wp-content/uploads/2026/11/Frequently-Asked-Questions-on-EPR-2026.pdf)
- **KEPRO:**
  - [EPR Plan, October 2025](https://www.kepro.co.ke/wp-content/uploads/2025/11/KEPRO-EPR-Plan-Plastics-Regulations-Oct-2025-1.pdf), sections 6.1.10 and 10
  - [TakaTrace](https://takatrace.kepro.co.ke/portal-selection)
- **Other:**
  - [Sustainable Waste Management Act, 2022](https://new.kenyalaw.org/akn/ke/act/2022/31/eng@2022-12-31)
  - [IPS, November 2026, on the KEPRO subsidy split and KRA PIN requirement](https://www.ipsnews.net/2026/11/africa-cannot-burn-its-way-out-of-its-waste-crisis-zero-waste-advocates-say-at-cop31/)
