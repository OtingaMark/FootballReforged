# Fan experience audit · 29 December 2026

| Journey | Change or retained boundary |
| --- | --- |
| Home and Discover | Next deadline and direct Match Centre links. Optional favourite on Profile feeds the personalised fixture list before other follows. Removed the ambiguous seven-day account count. Scorer discovery remains conditional. |
| Predictor and Match Centre | Numeric entry plus labelled 44px step controls, keyboard scoring help, editable countdown and inline save feedback. Full-time panel replaces closed inputs. Stale results carry a warning. Retrieval timestamp is not provider publication time. Copy only a connected final and public match URL. |
| Profile and standings | Recorded points override estimates. History explains the tier. Latest settled week, recent points and exact percentage require actual account competition entries. No fabricated rank before opening. |
| Games and Network | Keep game modes and local labels. Leave rewards private and inactive. Follow and Network shortcuts on Home. |
| Pools and Circle | Restricted routes still return Offside. No social launch or unauthorised content. |

## Local checks

Edge production preview at 320, 360, 390, 768, 1024 and 1440 px. tests/home.mjs checks headings, overflow, navigation, Enter activation, favourite persistence, labelled numeric controls, step buttons and guest save. Reduced motion suppresses the result animation. tests/predictor-browser.mjs covers denied and retried writes, account history, one-point feedback and private account state with intercepted requests. The timezone test was interrupted by a Vite reload and passed in isolation. PWA install simulation, offline drafts, reconnect and worker upgrade passed.

Warm white #F4F1EA and muted #A5AEC0 on stadium navy #111C32 are above 4.5 to 1. Explicit text accompanies colour. Controls retain visible keyboard outlines. No exhaustive WCAG, screen-reader or physical device certification. Test large text, TalkBack and constrained networks before broad release.

## Performance

One local Edge sample per width from node tests/fan-performance.mjs, fresh contexts, unthrottled production preview, workers blocked. Route time is click to first animation frame observing the Match Centre heading. Image bytes count HTML image resources only.

| Width | Load event | LCP | Observed layout shift sum | Match Centre | Home image bytes |
| --- | --- | --- | --- | --- | --- |
| 360 | 140 ms | 568 ms | 0 | 16.7 ms | 78,658 |
| 1440 | 87 ms | 228 ms | 0 | 19.6 ms | 78,658 |

Reusing the 192px launch mascot in the header reduced Home image requests from 575,645 bytes. The installed app still caches 29 resources totalling 2,655 KiB. Main JS is 709,982 bytes, 197,945 gzip. The Vite chunk warning remains. These are local observations only. Field Core Web Vitals and INP were not measured.
