---
title: "LP ESOP Holding Platforms and Shareholder Deadlock: Separating Control From Economics"
description: "A practitioner comparison of direct shares, limited partnership ESOP vehicles, and phantom/SAR bonus pools; corporate vs. individual GP liability, statutory partner caps and LP non-interference rules, core LP agreement clauses; and tiered deadlock resolution from Shotgun buyouts to Company Law Arts. 89 and 231."
metaDescription: "Comparing direct shares, LP ESOP vehicles, and phantom pools; GP liability and LP non-interference; plus tiered deadlock buyouts and Company Law Art. 231."
pubDate: 2026-12-03
category: equity
series: startup-equity
seriesOrder: 2
tags: ["esop", "limited-partnership", "corporate-governance", "deadlock"]
translationKey: esop-holding-platform-and-shareholder-deadlock
---

## Introduction

Once a startup clears break-even and prepares for scaling or a priced institutional round, founders routinely encounter two interlocking governance tests at the same time.

The first hits the **incentive side**. Management wants to set aside 15% equity for 18 core engineers and commercial leads. Placing all 18 employees directly onto the operating LLC's public shareholder register bloats the cap table, fragments voting control, and turns every routine financing round, license renewal, or registered-address change into a signature hunt—where a single uncooperative former employee can stall closing.

The second hits the **control side**. Two founding partners launched the company on an even 50/50 split, one owning product and engineering and the other owning sales and channels. Three years in, they split irreparably over fundraising, expansion, and dividends. Shareholder meetings fail to produce resolutions, the board locks 2–2, and neither partner wants to exit first at a discount or absorb the cost of a protracted standoff.

Although these problems appear unrelated on the surface, both trace back to one structural imperative: **separate economic upside from voting control early, and embed predictable exit valves before trust erodes.** This article addresses five core questions:

1. How do direct LLC share grants, limited partnership (LP) ESOP holding vehicles, and phantom equity / appreciation-right (SAR) pools compare across control, filing friction, investor readiness, and tax pass-through treatment?
2. Should founders serve as individual General Partners (GPs) or interpose a corporate GP entity, and how does the statutory limit of 2–50 partners shape scaling beyond 49 staff?
3. How do LP non-interference rules and statutory defaults under Articles 71–73 of the Partnership Enterprise Law expose careless platforms to liability and unapproved transfers?
4. Which non-negotiable clauses inside an ESOP partnership agreement handle GP removal thresholds, lockups, departure withdrawal proxies, external debt enforcement, and marital-event ring-fencing?
5. When a 50/50 split or broad veto freezes corporate governance, how do contractual buyouts (Shotgun / Russian roulette / Texas shootout), commercial mediation, Company Law Article 89 appraisal buyouts, and Article 231 judicial dissolution form a rational resolution ladder?

## 1. Choosing an Incentive Vehicle: Direct Shares vs. LP Platforms vs. Phantom/SAR Pools

Granting 2% or 3% directly on the operating company's cap table looks inexpensive on day one because it avoids forming a second legal entity. Once headcount churn accelerates or an institutional investor audits the shareholder register, however, direct grants frequently become an expensive governance liability.

Figure 4 illustrates the standard **Limited Partnership ESOP Holding Structure** used by growth-stage domestic LLCs to decouple control from economics.

![Figure 4: Limited Partnership ESOP Holding Platform Structure](/assets/diagrams/esop-lp-structure-en.svg)

Under this design, the founder—or a wholly owned management company controlled by the founder—serves as **General Partner (GP)** and exercises all operating-company voting rights in one unified block, executing financing consents and corporate resolutions cleanly. Participating employees join as **Limited Partners (LPs)** entitled solely to economic distributions and exit proceeds proportional to vested units, without interfering in day-to-day corporate management [1]. Table 1 compares all three vehicles side by side.

Table 1: Comprehensive Comparison of Three Employee Incentive Vehicles

| Dimension | Direct LLC Shares | LP ESOP Holding Platform | Phantom Equity / SAR Bonus Pool |
| :--- | :--- | :--- | :--- |
| **Voting control separation** | **Weak**: every employee holds statutory voting, inspection, and dissent rights | **Strong**: GP consolidates voting power; LPs do not execute external affairs [1] | **Strong**: no equity title issued; purely contractual cash payout |
| **Staff-exit filing friction** | **High**: each departure triggers operating-company resolutions & registry updates | **Low**: adjustments occur inside the LP; operating-company register stays unchanged | **Low**: settled directly under employment / bonus contract upon departure |
| **Investor & IPO readiness** | **Poor**: fragmented register often requires costly pre-round clean-up | **High**: occupies one clean cap-table line; widely accepted in institutional rounds | **Transitional**: non-dilutive now, though often cleaned up or converted pre-listing |
| **Tax pass-through & general rate note** | 20% individual dividend tax and 20% equity-transfer tax rules generally apply | **Tax pass-through entity** (no entity-level CIT) [2]; verify local treatment of transfer gains (operating-income brackets vs. investment regimes) | Typically taxed as **employment income** under progressive individual rates (3%–45%) |
| **Funding burden & perception** | Strong psychological ownership, but unpaid shares carry 5-year paid-in & acceleration risk | Clean statutory property unit aligning long-term retention with exit liquidity | Zero cash outlay for employees; requires company cash reserves to fund payouts |
| **Typical stage** | Small core co-founder group (2–4 holders) | Growth-stage core team (~5–45 employees per platform) | Early cash-tight teams, high-turnover roles, or pre-restructuring business units |

> Practical note: "Tax pass-through" does **not** mean tax-free [2]. While a limited partnership pays no corporate income tax itself, dividends routed through the LP to individual LPs typically face the 20% personal dividend tax rule, whereas capital gains from selling operating-company equity may be taxed differently across local tax bureaus (progressive 5%–35% business-income rates vs. specific 20% investment-filing pilots). Confirm local tax-office practice before finalizing platform location and exit timing.

## 2. Structuring the Platform: Corporate GP vs. Individual GP Liability and Multi-Platform Scaling

### A. Individual GP vs. Corporate GP Entity

Under Article 2(3) of the Partnership Enterprise Law, the **GP bears unlimited joint and several liability** for partnership debts, whereas **LPs enjoy liability capped at subscribed contributions** [3]. Selecting who fills the GP slot is therefore the foundational risk-isolation decision:

- **Individual GP (founder directly)**: Minimal setup and bookkeeping cost—only one entity exists—and no extra corporate tax layer. However, the founder personally shoulders unlimited liability for any obligation incurred by the platform (such as inadvertent suretyships, unpaid capital claims, or tax penalties). Personal incapacity, marital disputes, or sudden death also complicate succession of management control.
- **Corporate GP (founder-controlled LLC)**: An LLC formed with modest capital (typically wholly owned by the founder or trusted core co-founders) serves as GP. Under Article 3 of the Partnership Enterprise Law, ordinary private LLCs may serve as GPs (excluding wholly state-owned enterprises, listed companies, and public-welfare institutions) [3]. This ring-fences unlimited partnership liability inside the LLC's corporate veil, insulating personal family assets, while making leadership transitions far smoother via internal corporate filings.

Keep Article 75 firmly in view: **if a limited partnership is left with only LPs, it must be dissolved; if left with only GPs, it converts automatically into a general partnership** [4]. Platform agreements should always designate a backup GP or second nominal affiliated GP so a single GP's termination or death never forces involuntary liquidation.

### B. Scaling Beyond the 50-Partner Statutory Cap

Article 61 restricts a limited partnership to **2 to 50 partners** (including at least one GP) unless separate law provides otherwise [5]. Once an expanding company exceeds 49 employee participants, it must form parallel or tiered LP vehicles rather than cramming excess staff into one register—and it should **never mix passive external financial investors into an employee ESOP LP**, because external cash investors demand market-rate liquidity and veto protections incompatible with employee vesting and cost-based buyouts. Table 2 summarizes GP selection and multi-platform scaling options.

Table 2: GP Selection and Multi-Platform Scaling Options Beyond 49 Employees

| Design Dimension | Individual GP (Founder) | Corporate GP (Management LLC) | Parallel / Tiered LP Platforms (>49 Staff) |
| :--- | :--- | :--- | :--- |
| **Liability ring-fencing** | Weak (founder carries unlimited joint liability) [3] | **Strong** (exposure capped inside corporate GP entity) | Strong (one management LLC may serve as GP for multiple parallel LPs) |
| **Admin & tax overhead** | Low (single partnership filing cycle) | Moderate (extra LLC bookkeeping; minimal CIT if GP takes nominal fee/unit) | Higher (separate accounts, annual filings, and registries per pool) |
| **Succession stability** | Lower (exposed to personal health, divorce, or exit) | **Higher** (controlled via LLC board/shareholder updates) | **Higher** (segments executives, technical cohorts, and new hires cleanly) |
| **Statutory guardrails** | Watch Art. 75 dissolution risk if sole GP exits [4] | If using a single-member LLC as GP, strictly **separate corporate and personal funds** to avoid veil-piercing | Each LP strictly caps at **2–50 partners** [5]; review look-through shareholder-count rules prior to domestic listing |

## 3. Statutory Partner Caps and LP Non-Interference: Avoiding Apparent-GP Liability

### A. Safe-Harbor Rights vs. Article 76 Liability

Founders occasionally reassure senior hires inside an ESOP LP that they can "sign supplier introductions or negotiate investor terms on behalf of the platform." That informal empowerment creates acute personal exposure.

Articles 67 and 68 assign management and external representation exclusively to the GP; **LPs may neither execute partnership affairs nor represent the partnership externally** [1]. Article 68(2) carves out eight safe-harbor rights that do *not* constitute management—such as voting on GP admission or withdrawal, offering business suggestions, helping select auditors, receiving audited financial statements, inspecting accounting books where interests are implicated, or bringing derivative claims where the GP refuses.

If an LP crosses that boundary and leads a good-faith third party reasonably to believe the LP is a GP, Article 76 imposes **GP-equivalent unlimited liability on that LP for the transaction**—plus compensation liability to the partnership and fellow partners for losses arising from unauthorized external acts [6].

### B. Closing Statutory Default Loopholes Under Articles 71–73

A surprisingly overlooked feature of the Partnership Enterprise Law is its permissive statutory baseline for LPs unless expressly overridden in writing [7]:

- **Competing business permitted by default (Article 71)**: An LP may operate or co-operate competing businesses independently—*unless the partnership agreement stipulates otherwise*.
- **Pledges permitted by default (Article 72)**: An LP may pledge partnership units to third-party lenders—*unless the partnership agreement stipulates otherwise*.
- **External transfers on 30 days' notice (Article 73)**: An LP may transfer units to outsiders pursuant to the partnership agreement upon 30 days' prior written notice to other partners.

Filing a barebones registry template therefore leaves the door open for employees to pledge incentive units for personal loans, sell units to competitors, or run rival ventures while remaining inside the ESOP. Every critical protection must affirmatively invoke the statutory **"unless otherwise stipulated in the partnership agreement"** opt-out.

## 4. Non-Negotiable Clauses for an Enforceable ESOP LP Agreement

A functional holding-platform agreement relies on four structural pillars—expanded into an eight-item drafting checklist in Table 3:

1. **GP authority and super-high removal threshold**: Vest sole authority in the GP to vote operating-company shares, execute financing consents, and time dividend distributions. Set an elevated removal bar (for example, final criminal judgment or grave statutory default plus 90% approval of non-defaulting partners) to prevent coordinated LP coups.
2. **Lockups, pledge bans, and creditor-execution preemption**: Bar transfers, gifts, pledges, trusts, or nominee arrangements without prior written GP consent until listing or an agreed exit event. Under Article 74, when a court enforces an LP's personal debt against partnership units, existing partners hold a statutory right of first refusal [7]; reinforce that statutory notice with a contractual purchase option allowing the GP or designee to acquire frozen units at formula price before strangers enter the pool.
3. **Automatic withdrawal linked to employment and filing proxies**: Articles 45, 48, and 49 permit specifying voluntary, automatic, and expulsion withdrawal triggers [8]. Tie **termination of employment with the operating company or affiliates** directly to mandatory withdrawal or buyout, pair it with tiered good/bad leaver pricing, and collect pre-signed transfer deeds and irrevocable registry-filing proxies at grant—eliminating stalls caused by unreachable ex-employees.
4. **Marital-event and succession ring-fencing**: Under Article 74 of the Civil Code Marriage and Family Interpretation (I), when divorcing spouses negotiate division of partnership units held by one spouse, non-partner spouses cannot force admission if other partners exercise preemption or opt for cash redemption of the disputed value [9]. Likewise, while Article 80 of the Partnership Enterprise Law permits heirs to succeed to an LP's status upon death [10], the partnership agreement should stipulate that **spouses do not automatically become partners upon marriage or divorce**, and that divorce or succession events trigger a prioritized cash buyout settlement—keeping the employee pool focused strictly on active contributors.

Table 3: Eight-Point Risk Checklist for an Employee ESOP Limited Partnership Agreement

| Clause Module | Risk of Boilerplate Template | Recommended Protective Provision | Statutory Basis |
| :--- | :--- | :--- | :--- |
| **GP authority & removal bar** | LPs pooling units to replace GP and hijack company vote | Exclusive GP execution/voting mandate; high removal bar (final fault ruling + 90% consent) | Arts. 67–68 [1] |
| **LP non-interference rule** | Unauthorized LP outreach triggering apparent-GP liability | Explicit list of barred external acts; full indemnity for unauthorized commitments | Arts. 68 & 76 [1][6] |
| **Lockup & anti-pledge ban** | Employees pledging units or transferring to outsiders | Expressly override Arts. 72–73; ban pledges, transfers, trusts, or nominees absent GP consent | Arts. 72–73 [7] |
| **LP non-compete covenant** | Ex-employees holding LP upside while launching rivals | Expressly override Art. 71; bind LPs to non-compete & confidentiality during tenure + tail period | Art. 71 [7] |
| **Flexible distributions** | Statutory pro rata default clashes with vesting status | Allocate economic distributions strictly by vested units; define GP fee coverage fairly | Arts. 32 & 69 [7][8] |
| **Departure proxy & buyout** | Uncooperative ex-staff delaying registry updates | Link employment termination to automatic buyout/withdrawal; attach pre-signed transfer proxy | Arts. 45, 48–49 [8] |
| **Personal-debt enforcement** | Court auction introducing unrelated creditors into pool | Trigger GP/partner call option upon judicial freeze or enforcement notice | Art. 74 [7] |
| **Marital & succession shield** | Divorce or death inserting ex-spouses/multiple heirs | Bar automatic spousal admission; convert divorce/estate claims to formula cash settlements | Interpretation (I) Art. 74; Art. 80 [9][10] |

## 5. Diagnosing Shareholder Deadlock: Equal Splits, Vetoes, and Paralysis Patterns

Shifting from the ESOP pool to major shareholders at the operating company itself, most destructive deadlocks stem from misguided symmetry chosen at launch rather than sudden bad faith. Four recurring structural patterns cause paralysis:

1. **Pure 50% / 50% equity splits**: Neither founder reaches Article 66's simple-majority floor for ordinary resolutions nor the two-thirds supermajority threshold for charter amendments, capital changes, mergers, or divisions [11]. Any sustained disagreement freezes the shareholders' meeting completely.
2. **The 33% / 33% / 34% illusion and 34% blocking stake**: Even with three founders, any **34%** shareholder commands an effective statutory veto over two-thirds special resolutions. One stubborn holdout can block emergency fundraising rounds required to keep payroll running.
3. **Even-numbered boards and split-custody operations**: Even where one holder owns 51%, granting each camp equal board seats (2–2) or splitting custody ("Founder A holds the company chop and legal-rep title; Founder B holds bank tokens and accounting books") turns boardroom friction into operational lockouts.
4. **Overbroad veto lists**: Early minority investors or co-founders sometimes insist on unanimous consent for annual budgets, mid-level hires, ordinary supplier contracts, and product pivots. Designed as comfort clauses in calm markets, sweeping vetoes quickly morph into hold-up leverage when urgent restructuring is needed.

> Practical note: The cleanest deadlock prevention is structural clarity at launch—designate a single decisive controller (e.g. 67/33 or voting consolidation via an LP vehicle) and keep board seat counts odd (3 or 5). Where commercial equality truly requires a 50/50 split, never incorporate without embedding a self-executing buy-sell valve.

## 6. Tiered Deadlock Resolution: Buy-Sell Mechanics, Mediation, and Article 89 Repurchases

Once alignment breaks down, escalating deliberately preserves enterprise value and customer confidence. Table 4 maps the four-tier resolution ladder.

### A. Tier 1: Contractual Buy-Sell Mechanisms (Shotgun, Texas Shootout, Appraisal)

While the business remains solvent and operational, contractual buyout triggers deliver faster, cleaner separation than any courtroom:

- **Russian Roulette / Shotgun clause**: Following a mandatory impasse period (e.g. 60 days) and executive escalation, either partner (Initiator) serves an irrevocable written notice setting a single cash price per registered capital unit. Within 30 days, the recipient must elect **either to buy out the Initiator's entire stake at that price or to sell its entire stake to the Initiator at the exact same price**. Because the Initiator does not control whether it ends up buying or selling ("I cut the cake, you choose the slice"), bidding artificially low risks being bought out cheaply, while bidding artificially high risks overpaying—pushing offers toward fair value.
- **Texas Shootout (sealed-bid auction)**: Useful where both camps have deep liquidity and fiercely want control. Each side submits a sealed cash price per unit simultaneously to a neutral escrow agent (law firm or notary); the envelopes open together, and **the higher bidder must buy out the lower bidder at the winning sealed price**.
- **Independent-appraisal buyout**: Pure Shotgun mechanics carry a recognized flaw when one partner is cash-rich and the other is liquidity-constrained—the wealthier party can submit a lowball offer confident the other side cannot finance a counter-purchase. Where balance sheets diverge sharply, replace or bracket Shotgun offers with an **independent appraisal range** (mutual appraiser, or two appraisers selecting a third), paired with staged 6–12 month payout financing.

### B. Tier 2 & Tier 3: Mediation, Split-Ups, and Company Law Article 89 Repurchases

Where no buy-sell clause exists—or tempers prevent direct pricing—neutral facilitation and statutory appraisal rights provide middle rungs:

1. **Commercial mediation and demerger/capital reduction**: A commercial mediator can broker clean **spin-offs or selective capital reductions** (complying with Article 224 creditor-notice rules) when a company houses two separable business lines, allowing each founder to carry one unit forward independently.
2. **Statutory buyout under Article 89**: Where deadlock overlaps with oppression—five consecutive profitable years without dividends, major restructurings, or controlling shareholder abuse causing severe harm—aggrieved shareholders may demand company repurchase at a reasonable price [12]. Observe Paragraph 1's strict clocks (**60 days** to negotiate, **90 days** to sue from resolution date). Under Paragraph 3 (abusive controlling conduct), preserve hard proof first via statutory inspection rights covering books, accounting vouchers, and related-party agreements.

> Practical note: Even after filing an Article 89 suit, judicial valuation audits take months and repurchased shares must be transferred or cancelled within six months. Parties should use court-annexed mediation around the valuation benchmark date to agree on staged payment schedules tied directly to registry updates.

## 7. Strict Last Resort: Judicial Dissolution Under Article 231

If private buyouts fail, mediation collapses, and neither Article 89 buyouts nor third-party sales are viable, shareholders holding **10% or more** of total voting rights may petition a court for **judicial dissolution** under Article 231 of the 2023-revised Company Law [13].

Judicial dissolution is intentionally an extraordinary remedy—not a routine exit ticket for frustrated partners. Under Article 231 and Article 1 of Judicial Interpretation (II) [13][14], petitioners must clear four demanding hurdles simultaneously:

1. **10% voting-right threshold**: Holders below 10% individually and in aggregate lack standing.
2. **"Severe difficulty in operation and management"**: Courts examine *governance paralysis*, not commercial disappointment. Recognized markers include: (i) inability to convene a shareholders' meeting for **over two consecutive years**; (ii) inability to pass valid shareholder resolutions for **over two consecutive years** due to deadlocked voting ratios; (iii) prolonged director conflict unresolvable by shareholders; or (iv) comparable severe paralysis. Conversely, claims grounded purely in **blocked inspection/dividend rights**, **operating losses or insolvency** (belonging in bankruptcy), or **personal friction inside a profitable, functioning company** are routinely dismissed or rejected [14].
3. **Material loss from continued existence**: Petitioners must show tangible ongoing harm—eroding licenses, fleeing staff, halted contracts, or shrinking assets.
4. **No alternative remedy**: All feasible contractual exits, transfers, demergers, and mediation paths must be exhausted. Once dissolution is ordered, liquidation frequently liquidates brand goodwill, licenses, and ongoing contracts at steep discounts.

Table 4: Four-Tier Shareholder Deadlock Resolution Ladder

| Tier | Tool / Statutory Basis | Typical Trigger & Context | Timeline & Disruption Cost | Key Strength & Limitation |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1: Contractual buyout** | Shotgun (Russian roulette) / Texas shootout / independent appraisal | Pre-agreed clause; early rift while business still operates cleanly | **Low–Moderate** (30–90 days); minimal goodwill loss | **Strength**: preserves going-concern value; **Limit**: pure Shotgun favors cash-rich camp absent valuation floor |
| **Tier 2: Mediation & split-up** | Commercial mediation, demerger, or selective capital reduction (Art. 224) | Two separable business lines or willingness to negotiate neutral valuation | **Moderate** (2–6 months); requires creditor notice compliance | **Strength**: constructive separation; **Limit**: demands rational dialogue and debt/suretyship settlement |
| **Tier 3: Statutory repurchase** | Dissenting appraisal or controlling-abuse buyout (Art. 89) [12] | 5-year profitable non-distribution, restructuring, or majority oppression | **Moderate–High** (60-day negotiation; 6–18 mo litigation/audit) | **Strength**: cash exit without killing company; **Limit**: strict 60/90-day clocks & heavy abuse proof burden |
| **Tier 4: Judicial dissolution** | Petition by ≥10% voting holder (Art. 231 & Interpretation II Art. 1) [13][14] | ≥2 yrs without meetings/resolutions; no alternative; severe loss | **High** (1.5–3 yrs incl. liquidation); steep asset/brand discount | **Strength**: final break for absolute stalemate; **Limit**: strictly scrutinized; rarely granted for profitable firms |

Below is a **general reference drafting snippet** for a symmetrical deadlock buyout mechanism (illustrative only—tailor valuation floors, financing timelines, and liquidity disparity guards carefully before execution):

```text
[Reference Clause: Deadlock Trigger and Symmetrical Buy-Sell (Shotgun) Mechanism]
1. Deadlock Trigger: If two consecutive duly convened shareholders' meetings (spaced at least 30 days apart) or three consecutive board meetings fail to pass a resolution on a Reserved Major Matter (annual budget, financing, key executive appointment, or profit distribution), and senior representatives fail to resolve the impasse within a 30-day cooling-off period after written notice, a "Deadlock" shall exist.
2. Buyout Notice: Within 15 business days following a Deadlock, either Shareholder (the "Initiator") may deliver an irrevocable written Buyout Notice to the other Shareholder (the "Recipient") stating a single cash price per RMB 1 of registered capital (at or above the most recent audited net asset value per unit, with standardized payment terms).
3. Binary Election: Within 30 calendar days after receipt of the Buyout Notice, the Recipient shall irrevocably elect in writing either:
   (a) to purchase all equity held by the Initiator at the exact stated unit price and payment terms; or
   (b) to sell all equity held by the Recipient to the Initiator at the exact stated unit price and payment terms.
   Failure to deliver a timely written election shall be deemed an irrevocable election under option (b).
4. Closing & Protection: Within 30 calendar days post-election, the purchasing party shall deposit at least 50% of total price into escrow or the seller's designated account against simultaneous execution of transfer deeds and registry filings. Where material liquidity disparity exists between Shareholders, the parties may attach a pre-agreed independent-appraisal band capping minimum buyout pricing.
```

## Conclusion

Durable corporate architecture accomplishes two complementary goals simultaneously: on the growth side, a well-drafted **LP ESOP holding platform** delivers tangible economic incentives to core contributors while insulating voting control, honoring the 2–50 partner statutory cap, overriding permissive LP defaults under Articles 71–73, and neutralizing departure, creditor, and marital-event disruption; on the stability side, **avoiding unbuffered 50/50 traps and layering pre-agreed buyout valves** stops strategic friction from spiraling into value-destroying litigation.

No statutory remedy protects founders as cheaply or reliably as clear exit and buyout language drafted while mutual trust remains strong. Locking down both control boundaries and deadlock doors early keeps capital and attention focused on building the enterprise rather than litigating over it.

## References

- [1] Partnership Enterprise Law (2006 Revision), Articles 67–68 (exclusive GP management authority; prohibition on LP external management/representation, alongside eight statutory safe-harbor rights).
- [2] Enterprise Income Tax Law (2018 Amendment), Article 1(2) (excluding sole proprietorships and partnerships from corporate income tax, establishing pass-through taxation) and applicable individual income tax administration rules for partnership distributions and transfers.
- [3] Partnership Enterprise Law (2006 Revision), Articles 2(3) and 3 (GP unlimited joint and several liability vs. LP liability capped at subscribed contributions; entities barred from serving as GPs including wholly state-owned companies, listed companies, and public-welfare institutions).
- [4] Partnership Enterprise Law (2006 Revision), Article 75 (mandatory dissolution if only LPs remain; automatic conversion to general partnership if only GPs remain).
- [5] Partnership Enterprise Law (2006 Revision), Article 61 (2–50 partner range for limited partnerships unless separate law provides otherwise, with at least one GP required).
- [6] Partnership Enterprise Law (2006 Revision), Article 76 (apparent-GP unlimited liability toward good-faith third parties; compensation liability for unauthorized LP transactions causing loss).
- [7] Partnership Enterprise Law (2006 Revision), Articles 69–74 (contractual opt-out flexibility for LP distributions, related-party deals, competing businesses, and unit pledges; 30-day notice on permitted transfers; creditor judicial enforcement and statutory partner preemption).
- [8] Partnership Enterprise Law (2006 Revision), Articles 32, 45, 48, and 49 (profit/loss allocation rules, voluntary withdrawal, automatic withdrawal events, and expulsion resolutions taking effect upon written notice with a 30-day objection period).
- [9] Judicial Interpretation (I) on the Civil Code Marriage and Family Book, Article 74 (divorce division of partnership interests, distinguishing spousal admission, partner preemption, and cash refund settlement).
- [10] Partnership Enterprise Law (2006 Revision), Article 80 (statutory succession rules upon death or termination of an LP).
- [11] Company Law (2023 Revision, effective 1 July 2024), Article 66 (default simple-majority vs. two-thirds supermajority voting thresholds at LLC shareholders' meetings).
- [12] Company Law (2023 Revision), Article 89 (dissenting shareholder appraisal/repurchase rights, controlling shareholder abuse repurchase under Paragraph 3, 60-day negotiation / 90-day suit deadlines, and six-month post-buyback disposal rule).
- [13] Company Law (2023 Revision), Article 231 (judicial dissolution petitions by holders of 10%+ voting rights upon severe management difficulty, material continuing loss, and exhaustion of alternative remedies).
- [14] Judicial Interpretation (II) on the Company Law, Article 1 (two-year inability to convene meetings or adopt valid resolutions, prolonged director conflict, and express exclusion of pure inspection/dividend claims or insolvency from judicial dissolution).

> This article provides general practical analysis and information only and does not constitute legal advice for any specific matter. Specific matters require review of complete materials under applicable rules.
