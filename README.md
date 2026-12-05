# The World in One Day — Saturday 5 December 2026

[![news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/qaz19qpl/world-in-one-day-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/qaz19qpl/world-in-one-day-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205)

A newspaper front page summing up the world's news of Saturday 5 December 2026, drawn entirely in code by `main.ts` (Node 22, standard library only, no network, no external images).

## The day's stories

- **Lead — United States:** the Supreme Court clears the way for the Fort Hood firing-squad execution of Nidal Hasan, set for 1pm CST on Saturday — the US military's first execution since 1961.
- **Pakistan:** militants seize hostages, including foreign nationals, at Barrick's Reko Diq copper-gold project in Balochistan; a rescue operation is under way.
- **Markets:** Bitcoin slides below $50,000 to about $48,000, its first trip under that level since August 2024, as AI/quantum encryption fears spread.
- **Tech:** Trump defends Nvidia chief Jensen Huang amid a Senate hearing into AI chips smuggled into China.
- **Chess:** World Championship Game 9 — Gukesh vs Sindarov drawn in 41 moves; Sindarov keeps a two-point lead.
- **Cricket:** Andhra and Baroda reach the Syed Mushtaq Ali Trophy final; Suryakumar Yadav passes 10,000 T20 runs.

Sources: AP, BBC, Reuters, WSJ, Decrypt, The Hindu, Cricbuzz, NDTV.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes a deterministic 1024×1024 PNG to `out/entry.png` (two runs produce identical bytes).
