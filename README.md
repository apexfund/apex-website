# README
Website for student led investment fund __Apex Fund__.

## Deploying and managing content

Set `VITE_CONVEX_URL` to the Convex deployment URL before building the frontend. `npm run build` builds for Vercel at the domain root. `npm run deploy` builds for the GitHub Pages project path `/apex-website/` and publishes a fallback page for direct links.

Use `npm run build:static` for a local preview with bundled assets. The roster and research show an unavailable message in this mode.

Set `ADMIN_PASSWORD` on the Convex deployment. Admin sessions last eight hours. When rotating the password or handing over the site, also set `ADMIN_SESSION_VERSION` to a new value with `npx convex env set --prod ADMIN_SESSION_VERSION <new-version>`. This signs out all existing sessions. The first deployment of session expiration also signs out existing sessions.

Deploy the Convex backend before the updated site. Run `npx convex run --prod articles:auditSlugs '{}'` to identify duplicate or old-format article URLs. For duplicate URLs, give the other articles distinct slugs and keep the existing URL for its intended article. Existing reports can keep their URLs, and renaming a unique slug keeps the old one as an alias. The Team admin marks legacy records that need a team before they appear publicly.

## Recruiting

Set each track’s status in `src/site/recruiting.ts`. An open track shows an Apply Now button linked to its application form. If only one track is open, the other remains marked closed.

## Member outcomes

The homepage groups placements by the kind of work Apex members pursued. The homepage displays the Convex placements roster in full color, and Join Us links to it. The bundled catalog provides the 48-employer selected roster when running the site without a Convex connection. The admin can add, rename, replace, remove, and reorder placements once the catalog is applied. Replacement uploads use the existing transparent PNG workflow.

Deploy the frontend assets and Convex code before applying the roster to production. Preview the import with `npx convex run --prod placements:refreshCatalog '{"dryRun":true}'`, then apply with `npx convex run --prod placements:refreshCatalog`. The import keeps existing record IDs and additional employers. Against the original 33-record roster, the dry run should report 29 updates, 19 additions, and four retained records. Until the import, the public pages match the legacy storage IDs to the bundled artwork and display the reviewed order and additions. The admin keeps excluded employer records and their artwork. The homepage omits those records by catalog key, legacy storage ID, or name.

The first import sets the curated order. Later refreshes keep existing positions, skip intentionally removed employers, and append new employers.

The bundled artwork in `public/placements` combines Apex's existing marks with source artwork for [RBC Capital Markets](https://www.rbccm.com/assets/rbccm/images/rbccm_logo.svg), [IBM Research](https://research.ibm.com/), [Stripe](https://stripe.com/newsroom/information), [Balyasny](https://www.bamfunds.com/), and [Meta](https://about.fb.com/news/2021/10/facebook-company-is-now-meta/). The RBC display asset trims the gap between the original shield and wordmark. The retained BMO artwork uses the supplied horizontal BMO Capital Markets mark. The Federal Reserve System seal comes from the [January 2026 Federal Reserve publication](https://www.federalreserve.gov/monetarypolicy/files/FOMC_RulesAuthPamphlet_202601.pdf#page=1).

The new placements use Apple's [standalone Apple symbol](https://www.apple.com/), the [red Tesla wordmark](https://commons.wikimedia.org/wiki/File:Tesla_Motors_Logo.svg), and the [horizontal MathWorks logo](https://www.mathworks.com/brand.html) with the registration symbol omitted. The [AWS wordmark](https://commons.wikimedia.org/wiki/File:Amazon_Web_Services_Logo.svg) retains its orange smile.

Sharper placement artwork comes from the [Bloomberg sustainability report](https://assets.bbhub.io/company/sites/51/2026/06/Bloomberg-Sustainability-Report-2025.pdf#page=61), the [Coinbase press kit](https://www.coinbase.com/press), the [Microsoft logo vector](https://commons.wikimedia.org/wiki/File:Microsoft_logo_(2012).svg), and the [M&T Bank website header](https://www.mtb.com/content/dam/mtb-web/images/svg/newnavimg/mtb_logo_green.svg). The [black Goldman Sachs wordmark](https://cdn.gs.com/images/goldman-sachs/v1/gs-vertical-lg.svg) matches the official source.

Additional vector sources sharpen the [BlackRock](https://www.blackrock.com/us/individual), [Netflix](https://commons.wikimedia.org/wiki/File:Netflix_2015_logo.svg), [Evercore](https://commons.wikimedia.org/wiki/File:Evercore_logo.svg), [Nomura](https://commons.wikimedia.org/wiki/File:Nomura_logo.svg), [Vanguard](https://commons.wikimedia.org/wiki/File:Vanguard.svg), [Capital One](https://commons.wikimedia.org/wiki/File:Capital_One_logo.svg), and [Palantir](https://commons.wikimedia.org/wiki/File:Palantir_Technologies_logo.svg) wordmarks. The BlackRock and Vanguard display assets omit their registration symbols.

The expanded selection uses brand artwork from [NVIDIA](https://www.nvidia.com/en-us/about-nvidia/legal-info/logo-brand-usage/), [Databricks’ site header](https://www.databricks.com/), [Scale AI](https://brand.scale.com/), [Uber](https://commons.wikimedia.org/wiki/File:Uber_logo_2018.svg), and [Morgan Stanley](https://www.morganstanley.com/about-us-newsroom). Finance artwork also comes from [PIMCO](https://commons.wikimedia.org/wiki/File:Pimco_Logo_2025.svg), [UBS](https://commons.wikimedia.org/wiki/File:UBS_Logo.png), the [Fidelity Investments logo reference](https://logo-teka.com/en/fidelity-investments/) verified against [Fidelity materials](https://media.fidelity.com/assets/Fidelity.com_VMS/904/827/Short-term-strategies-webinar-2026_SLIDES.pdf#page=32), the [Houlihan Lokey investor presentation](https://s201.q4cdn.com/762092546/files/doc_financials/2026/q4/Q4-FY26-HL-Investor-Presentation_v9.pdf#page=1), [T. Rowe Price’s disclosure](https://www.troweprice.com/content/dam/ide/footer/IFPR-Annual-Disclosure.pdf#page=35), [BNP Paribas’ results](https://invest.bnpparibas/document/4q25-appendices#page=1), [Wells Fargo](https://www.wellsfargo.com/), and [One Investment Management](https://www.oneimgroup.com/). The OneIM display asset uses the company’s vector silhouette in its [published black press treatment](https://kyodonewsprwire.jp/release/202503115530) on a transparent background.

The [Point72 site header](https://point72.com/) and [Raymond James annual report cover](https://www.annualreports.com/HostedData/AnnualReports/PDF/NYSE_RJF_2025.pdf#page=1) provide higher-resolution versions of the original marks.

[Two Sigma’s current header SVG](https://www.twosigma.com/wp-content/themes/tsmb/assets/public/img/logo.svg) uses a white 2σ in the teal diamond. The full-color Susquehanna wave and wordmark come from the company’s [published report](https://sig.com/media/eb2bhog1/gender-pay-gap-report-australia.pdf#page=1). The sponsor section uses the [white version from Susquehanna’s site header](https://sig.com/media/u5da23wc/white_susquehanna.svg). The [Google corporate site](https://about.google/), [Piper Sandler media kit](https://www.pipersandler.com/news/media-kit/logos), and [William Blair capabilities brochure](https://www.williamblair.com/-/media/williamblair-global-capabilities-brochure.pdf#page=24) provide the corresponding color and script artwork.
