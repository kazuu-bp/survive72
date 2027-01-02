# Video Submission Description & Compliance Checklist

Copy the text block below directly into the **Description** field when uploading the final `survive72_demo.mp4` to **YouTube**, **Vimeo**, **Facebook Video**, or **Youku** (set visibility to **Public**).

## Ready-to-Paste Video Description

```text
#AWSAmplifyCompetition
Built for the AWS Amplify Your Ideas Competition (Social Good category).

Survive72 is a playable 72-hour winter earthquake self-check web app powered by AWS Amplify (Next.js 16, managed PostgreSQL 17 with Row Level Security, Better Auth with built-in email verification), Amazon Bedrock Nova Lite, and AgentCore Web Search.

Live app: https://survive72.amplify.app/
GitHub repository: https://github.com/kazuu-bp/survive72
Live RLS-protected buddy share example: https://survive72.amplify.app/share/b274d0d8-9daf-4a4c-b1ae-6fea9aa50225

Highlights:
- Covers major Japan & US seismic scenarios (Nankai Trough M8–9, Cascadia M8.7–9.2, San Andreas M7.8, New Madrid M7.7)
- Zero-friction Guest Mode with client- and server-side Zero-PII area lookup
- Deterministic 6-turn (72h) winter blackout rehearsal with official disaster dispatches
- Printable 1-page refrigerator emergency card generated strictly in the browser (0 bytes sent to AWS)
- Total estimated running cost during judging: $0.00–$0.50 (Amplify Basic free plan + AgentCore Web Search free tier + capped Nova Lite calls)

Credits & Data Sources:
- Hazard statistics: Cabinet Office of Japan (Mar & Aug 2025), FEMA Region X / USGS
- Map data: Natural Earth & US Census Bureau (public domain)
- Background music: original synthesized ambient pad (royalty-free)
- Narration: en-US-AndrewNeural synthesized via build scripts; subtitles attached separately (.srt) and burned in
```

## Competition Rules Compliance Checklist

- [x] **Under 3 minutes (`< 3:00`)** — Final rendered MP4 is `2:54.8` (`174.82s`, strictly under `180.0s`).
- [x] **Verbal mention of the Competition** — Scene 1 (`0:27.5–0:30.7`) explicitly states: *"Built for the AWS Amplify Your Ideas Competition, Survive72 lets families self-check their winter-quake readiness."*
- [x] **`#AWSAmplifyCompetition` at the beginning of the description** — Line 1 of the template above starts with `#AWSAmplifyCompetition`.
- [ ] **Upload publicly** to YouTube, Vimeo, Facebook Video, or Youku (NOT Unlisted/Private) and paste the public URL into the hackathon submission form.
- [x] **No third-party trademarks, copyrighted music, or unauthorized material** — Original Python-synthesized ambient BGM, public-domain Natural Earth / US Census vector maps, open-source fonts (Noto Sans / Liberation / DejaVu), and zero third-party logo graphics.
