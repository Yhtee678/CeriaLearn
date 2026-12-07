# Component specification — v2.0
Use exact reference.css cascade and packaged assets; component names are handoff recommendations, not prescribed React APIs. Do not introduce new functionality.

| Component | Visual and behavior contract |
|---|---|
| LogoHome | Original logo in white pill; accessible Go to Home; focus/hover; exit guard during learning, lock teacher session, block saving. |
| Button | Purple primary, white secondary, yellow welcome CTA; rounded pill; disabled neutral; visible keyboard focus; target 48px minimum (verify desktop overrides). |
| Scene / Header | Sky on welcome, roster, completion; lavender elsewhere; logo left and controls right; phone logo above two-column controls. |
| StudentCard | Actual avatar, name, compact coin badge; active profiles only; no rank; wrap long names and totals. |
| CoinBadge | Gold surface, existing total-points.svg, text and numeric total; scoped image sizes 22/30/26px; no generic student image sizing applied. |
| StudentIdentity | Avatar 64x72 desktop, 48x56 phone; name, Ready to learn?, My Coins; flex wrap on phone. |
| ActivityCard | Three original covers, title and Play; preserve full-bleed cover and rounded white card. |
| LearningCard / Speaker | Card index; vocabulary label and replay adjacent; 48px speaker; disabled when muted or voice zero; previous/next/skip or resume. |
| LiveCounter / CountBlock | 0..n and number word; current block dashed purple; completed green with numeric label; one increment per valid tap; reveal apple example only at n; Count again resets count. |
| PracticeOption / Feedback | Three options, prompt replay, progress; explicit Correct/Try again labels and supportive visual hint; solved locks answers; Next/Finish enabled only when solved. |
| RewardComposition | Star above curved ribbon, grounded hero, earned and total coins stacked in shared reveal (350ms after 400ms); Try Again primary, Continue Learning and Change Student secondary. |
| AudioSettings | Master toggle, BGM toggle, labelled gain sliders and values; preserve session; focus restoration; no preview when muted. |
| Dialog | Existing exit confirmation; cancel preserves state; production focus trap, Escape and restoration required. |
| Teacher components | PIN, portal tabs, profile form, archive confirmation, metrics and history; prior approved handoff governs protected states. |

Do not copy demo-only controls or simulated save labels into production. Use semantic buttons, labels and status announcements. No claim that current prototype meets all touch/contrast requirements.
