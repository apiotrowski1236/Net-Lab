# Extracting Information from Data (AP CSP 2.3)

Status: built. Code: `index.ts` (steps), `answers.ts` (answer patterns), `solution.ts` (answer key), `lab.test.ts`. The data: `src/demos/infoData.ts`. Demo models: `src/demos/{survey,bias,scatter,sources,metadata,scale}.ts`. Views: `src/ui/demos/{Survey,Bias,Scatter,Sources,Metadata,Scale}.tsx` and `infoParts.tsx`.

A self-paced lesson with no network, about 45 minutes. One thread runs through it: Ridgeview High's student council asked "What's your favorite class?" Students count the raw answers, clean them, flag the bad ones, then find out the survey's real problem was where it was posted. After that they read a trend from a summer of snack-stand data, catch a correlation that isn't causation, combine sources to predict concert attendance, edit a photo's metadata, and split a huge data set across computers.

CED: DAT-2.A (EK DAT-2.A.1 to A.4: information, trends, correlation, combining sources), DAT-2.B (EK DAT-2.B.1 to B.5: metadata), DAT-2.C (EK DAT-2.C.1 to C.8: cleaning, invalid and incomplete data, bias, data set size, parallel systems, scalability).

## Data

- **Survey** (24 answers, typed into an open box): AP CSP 8 (`AP CSP` ×2, `APCSP` ×2, `comp sci principles` ×2, `ap csp`, `AP Computer Science Principles`), Art 6 (`Art` ×5, `art`), Biology 3 (`Biology` ×2, `bio`), PE 3 (`PE` ×2, `P.E.`), AP CSA 1 (a different class: the trap), invalid 2 (`asdfgh`, `lunch`), incomplete 1 (blank). Counted as typed, `Art` (5) wins. Cleaned, AP CSP (8) wins.
- **Where the survey was posted** (percent of answers): AP CSP class page (AP CSP 40%), sports team group chat (PE 55%), every homeroom (Art 21%, closest to the whole school). 24, 240, and 2,400 answers each; 24 answers is noisy (every homeroom at 24 says English), 2,400 is steady, and the AP CSP page stays near 40% at every size.
- **Summer at the pool snack stand** (60 days): daily high, ice cream cones sold, sunburns at the first aid stand. Cones and sunburns both follow the temperature. The first 3 days include a storm day and a swim-meet day, so their trend line slopes down.
- **Spring concert**: 250 signed up this year; in the last 3 years 60% of sign-ups came; the concert post has 412 likes. Sign-ups and past concerts together give 150.
- **Photo**: the lake photo from the compression lesson (240 × 160 = 38,400 pixels), with a file name, date taken, camera, location, and tags. Edits change the metadata and 0 pixels.
- **Scale**: one computer counts 100,000 answers a minute and holds 10 million. School 1,200 answers; state 8 million (80 minutes on 1 computer); country 50 million (too big for 1 or 4 computers).

## Steps

1. **raw**: Data vs information. Count the answers as typed. Which is information, not data?
2. **clean**: Non-uniform data and cleaning. Match every spelling to its class without changing its meaning (AP CSA stays its own class). Which class wins after cleaning?
3. **flag**: Invalid and incomplete data. Flag `asdfgh`, `lunch`, and the blank. Why flag instead of guessing?
4. **bias**: Where the data came from. Try 2,400 answers on the AP CSP page, then every homeroom. Why more answers didn't help; what makes it fairer.
5. **trend**: Enough data to see a trend. 3, 10, then 60 days, with the trend line. Why 3 days misled; what 60 days support.
6. **correlation**: Ice cream vs sunburns, then each against temperature. Correlation vs causation, and a breakfast-and-grades scenario.
7. **combine**: One source isn't enough. Turn on sources until there's an estimate (150). Why sign-ups alone fall short; 300 sign-ups next year (180).
8. **metadata**: Tag, rename, and remove the location from a photo. Pixels changed (0); which is metadata for a video.
9. **scale**: Count the state's and the country's data on 1 to 64 computers. 8 computers for the state (10 minutes); what scalable means.
10. **review**: AP-style quiz: correlation, messy entries, a huge biased poll, deleted metadata, and a written answer.
11. **submit**
12. **bus** (optional extra challenge, no points): two friends logged the late bus in 12-hour and 24-hour times. Clean and flag the times, then say when it leaves most often (3:45 PM).

## Misconceptions answered

- Raw values are information (step 1).
- The most-typed spelling is the most popular answer (steps 1, 2).
- Cleaning can merge things that look alike (AP CSA into AP CSP) or fix a junk answer by guessing (steps 2, 3).
- More data fixes bias (step 4, review).
- A pattern in a few data points is a trend (step 5).
- Correlation proves causation (step 6, review).
- One source is always enough (step 7).
- Editing metadata changes the file's data (step 8, review).
- Any computer can handle any data set (step 9).
