# No Way Back

An AI-generated song and music video project made with Suno, ImageGen and ChatGPT Codex.

This is the public video and storyboard site. The full project backup remains private.

## R68 first cut review

Open [the proposed changes](outputs/storyboard-ai-edit/review.html) to navigate 21 sequences, compare staging studies with the approved art and audition the vocal. The 138 original images and master timeline are retained. The studies are unapproved. The new direction is in [CURRENT-DIRECTION.txt](outputs/storyboard-ai-edit/CURRENT-DIRECTION.txt).

To regenerate the board, use a checkout with the original R67 commit in its history. Run `node scripts/build-review.mjs` followed by `node scripts/check-review.mjs`. The builder reads the original shot data and studio data from that commit, the caption file and `scripts/continuity.mjs`. It regenerates the prompt downloads, board data, R68 plan and site manifest. The checks cover cut times, cue coverage, linked references and checksums. Neither command makes generation requests.
