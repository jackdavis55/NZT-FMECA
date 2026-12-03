# Mandatory visual implementation contract

The user explicitly requires the application to match `design/reference.png`, including its imagery. This file overrides generic visual/layout guidance in 03-application.md, but not engineering, security, accessibility or data requirements. The reference is a presentation board containing two separate screens: implement the left screen as `/` and the right screen as `/dashboard`, not the entire board as a single page. Use the board's outer header and footer styling as inspiration for the landing page banner and footer. Do not embed the reference as the UI.

## Supplied imagery

- `public/images/plant-hero.webp`: exact photographic crop from the right side of the reference landing hero; use right aligned, object-fit cover, with a pale blue-to-transparent gradient blending its left edge into the text area. Do not stretch or tile. Keep the text outside the image. At wide sizes use a split hero with the photograph on the right, avoiding excessive upscaling.
- `public/images/plant-banner.webp`: exact photographic crop of the upper right plant skyline; use in a short navy landing banner, right aligned with a dark gradient towards the left.
- These are small raster crops from the generated concept, not independent high-resolution photographs or real NZT site photographs. Some original imagery is obscured by the mockup text and cannot be recovered. Do not replace them with stock photos or external URLs. Use local Next Image assets. Label imagery illustrative where appropriate.
- Recreate the teal leaf mark as a clean SVG: filled curved leaf silhouette with a dark curved vein; pair with bold white CaptureReliability wordmark. Use Lucide outline icons elsewhere. No emoji.

## Design tokens

Use a light theme only. Approximate sampled reference palette: navy #0B2033, deep navy #0A1C2D, teal #008D88, leaf #10B6A5, background #F2F6F9, white #FFFFFF, ink #0B172A, muted #526477, border #D8E3EB, pale blue #E4F2FA, pale mint #E5F4EF. Risk colours follow the approved scoring policy, not the inconsistent illustration. Font: Inter via next/font (fallback Arial); bold compact headings, regular body, tabular KPI digits. Cards radius 10px, 1px borders, very subtle shadows, 16px gaps, 16–20px internal padding. Avoid oversized whitespace, glass effects, generic gradient cards or dark dashboard content.

## Landing page

Navy horizontal header, leaf wordmark left, Home / Process / Systems / Outcomes links right. Hero on pale blue background with large bold three-line headline “FMECA for a Net Zero Carbon Capture Plant”, explanatory paragraph and solid teal “Explore the FMECA System →” button to dashboard; plant image on right. Below, in reference order: pale blue What is this app? card with clipboard icon; The Process with five evenly spaced circular mint icon backgrounds connected by arrows (Define, Analyse, Rank, Mitigate, Maintain & Review — combines last two methodological stages); pale mint Why it matters panel with leaf icon and tick bullets; pale blue Outcomes panel with bar chart icon and tick bullets. Add navy footer with five icon/text groups Plant Scope, FMECA methodology, Maintenance, Risk & Reliability, Net Zero Outcomes. Keep fictional-data disclosure visible. Use a centered max-width 1280px layout, readable type and responsive wrapping.

## Dashboard

At 1440×900 desktop: fixed/sticky 240px navy sidebar, content background pale grey-blue, 24px content padding. Leaf logo at top; active Dashboard row teal with white icon/text. Follow reference menu order: Dashboard, FMECA Register, Assets & Systems, Failure Modes, SPVs (Critical Components), Maintenance (PM / CM), Risk Matrix, Reports. Include Actions, Methodology and Settings below or in secondary navigation; Failure Modes and Risk Matrix may link to filtered views. Sidebar collapses to accessible drawer on small screens.

Header: FMECA Dashboard (28–32px bold), subtitle “Net Zero Carbon Capture Plant – Demonstration Data (Fictional)”, plant selector right. Four equal cards in first row: Assets (blue factory icon), Failure Modes (amber warning icon), Maintenance Tasks (teal wrench), SPV Assessments (purple shield). Each has pastel icon tile, large count, bold label and small explanatory text. Use actual dataset counts.

Second row: two equal cards, left FMECA Coverage & Completion with teal/grey doughnut and centre percentage, legend with counts and percentages; right Risk Matrix (FMECA), 5×5 grid with severity vertical and likelihood horizontal, adjacent risk-band legend. Click cells to filter register. Matrix cell text is count, not score; use S×L band colours and correct RPN range 1–125, never the mockup's impossible 480 value. Distinguish assessed and approved coverage per 03-application.md.

Third row: left FMECA Coverage by System table with asset counts and teal progress bars; right stacked Emerging Risks (Top 3) and Maintenance Alerts cards with coloured warning icons and View All / View Schedule links. Include all nine systems, not the seven illustrated. Additional required metrics and filters from 03-application.md belong below the reference composition or in expandable detail, not as replacement headline cards. On mobile stack cards and provide horizontal scrolling for dense tables. All buttons, rows and charts must work with actual merged data.

## Visual acceptance

Capture Playwright screenshots at 1440×900 and 390×844 for both routes. Compare manually against the relevant panel of design/reference.png (the original board has different proportions). Check order, hierarchy, navy/teal branding, photographic assets, compact spacing, icon treatments, card shapes and chart composition. Iterate before signoff. Test keyboard focus, contrast, overflow, responsive navigation and image loading. Do not claim pixel-perfect equivalence: the reference is a composite raster concept, not a measured design file. Preserve functional data correctness and accessibility when they conflict with visual details. Record deviations in implementation notes.
