# README
Website for student led investment fund __Apex Fund__.

## Member placements

The homepage groups placements by the kind of work Apex members pursued. The homepage and Join Us use the same Convex placements roster and full-color artwork. The bundled catalog provides the 36-employer snapshot when running the site without a Convex connection. The admin can add, rename, replace, remove, and reorder placements once the catalog is applied. Replacement uploads use the existing transparent PNG workflow.

Deploy the frontend assets and Convex code before applying the roster to production. Preview the import with `npx convex run --prod placements:refreshCatalog '{"dryRun":true}'`, then apply with `npx convex run --prod placements:refreshCatalog`. The import keeps existing record IDs and additional employers. The reviewed roster should report 33 updates and 3 additions. Until the import, the public pages match the legacy storage IDs to the bundled artwork and display the reviewed order and additions. The admin reads the Convex roster directly, and the public pages use that roster once the import is applied.

The bundled artwork in `public/placements` combines Apex's existing marks with source artwork for [RBC Capital Markets](https://www.rbccm.com/assets/rbccm/images/rbccm_logo.svg), [IBM Research](https://research.ibm.com/), [Stripe](https://stripe.com/newsroom/information), [Balyasny](https://www.bamfunds.com/), and [Meta](https://about.fb.com/news/2021/10/facebook-company-is-now-meta/). The BMO tile uses the supplied horizontal BMO Capital Markets mark. The Federal Reserve System seal comes from the [January 2026 Federal Reserve publication](https://www.federalreserve.gov/monetarypolicy/files/FOMC_RulesAuthPamphlet_202601.pdf#page=1).
