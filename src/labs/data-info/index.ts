import type { SurveySpec } from '../../demos/types';
import { demoFact } from '../helpers';
import { md } from '../md';
import type { LabDef } from '../types';
import { num, QUARTER_TO_FOUR, SPELLED } from './answers';

/**
 * Extracting Information from Data (AP CSP, topic 2.3). A lesson with no
 * network: every step's stage shows demos. The data is in
 * src/demos/infoData.ts. Plan: PLAN.md.
 */

const cleaner = (mode: 'clean' | 'flag', from?: SurveySpec['from']): SurveySpec => ({
  kind: 'survey',
  id: 'survey',
  title: 'Clean the answers',
  survey: 'classes',
  mode,
  from,
  intro: mode === 'clean' ? 'Pick what each answer means. The count below updates as you go.' : 'Your cleaning from the last step is still here.',
});

/** A goal met once the student has tried something in the step's demo: a fact key it reports as true. */
const did = (demo: string, key: string) => demoFact(demo, (f) => f[key] === true);

export const dataInfoLab: LabDef = {
  id: 'data-info',
  version: 1,
  title: 'Extracting Information from Data',
  tagline: 'Clean a messy survey, spot a misleading trend, and find out what more data can and can\'t fix.',
  // AP CSP Big Idea 2 (Data), topic 2.3 Extracting Information from Data.
  unit: 2,
  codehs: [],
  ced: ['DAT-2.A', 'DAT-2.B', 'DAT-2.C'],
  minutes: 45,
  objectives: [
    'Explain the difference between data and the information extracted from it, and why a few data points can mislead',
    'Clean non-uniform data without changing its meaning, and flag invalid and incomplete data',
    'Explain why a correlation does not prove causation, why more data does not remove bias, and when to combine sources',
    'Describe what metadata is used for, and why large data sets may need parallel systems',
  ],
  steps: [
    // -----------------------------------------------------------------------
    {
      id: 'raw',
      title: 'Data or information?',
      body: md`
        > **How this lesson works.** Each step has a short reading, an activity, and questions. Goals check themselves off when you finish them. Answer the questions, then press **Continue**. Your work saves on this computer as you go.

        Ridgeview High's student council asked one question: **"What's your favorite class?"** Students typed their answers into an open box. You're on the council's data team. Your job is to find out what the answers really say.

        The 24 answers are **data**: raw values, like numbers, words, or records, that a program can store and process. Data alone doesn't tell you much. **Information** is the facts and patterns you pull out of data, like "most students picked Art."

        Use the **Survey answers** card. Look through the answers, then press **Count the answers**. The computer counts answers that match letter for letter.
      `,
      demos: [{ kind: 'survey', id: 'survey', title: 'Survey answers', survey: 'classes', mode: 'raw', intro: 'Scroll through all 24 answers.' }],
      goals: [
        {
          id: 'count',
          label: 'Count the answers.',
          hint: 'Press **Count the answers** under the table.',
          check: did('survey', 'counted'),
        },
      ],
      questions: [
        {
          id: 'info',
          kind: 'choice',
          afterGoals: true,
          prompt: 'Which of these is **information**, not data?',
          options: [
            { id: 'row', text: 'The answer "APCSP" in row 1', feedback: "That's one raw value: a piece of data. Information is a fact or pattern you find by looking at many values." },
            { id: 'top', text: '"Art" was typed more than any other answer', correct: true },
            { id: 'grade', text: 'The grade 11 in row 2', feedback: "That's one raw value. It becomes part of information once you process it, like counting how many 11th graders answered." },
            { id: 'all', text: 'All 24 answers in the table', feedback: "That's the whole data set, still raw. Information is what you learn after you count, sort, or compare it." },
          ],
          explain: 'Counting turned 24 raw answers into a fact: "Art" was typed most often. That fact is information. Whether it means Art is the favorite is the next step\'s question.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'clean',
      title: 'Clean the data',
      body: md`
        Look at the count again. "Art" won with 5. But AP CSP showed up as "AP CSP", "APCSP", "comp sci principles", and more, and each spelling got counted on its own.

        Data that people type into an open box is often not **uniform**: the same answer gets written different ways, with different spellings, short forms, and capital letters. A computer can't tell that "APCSP" and "comp sci principles" mean the same class. You have to tell it.

        **Cleaning data** makes it uniform without changing what it means. You replace every way of writing the same thing with one standard spelling.

        Use the **Clean the answers** card. For each answer, pick the class it means. If an answer already uses the standard spelling, leave it as typed. Leave answers that aren't a class for the next step.

        Read each answer carefully. Cleaning changes how an answer is written, never what it means.
      `,
      demos: [cleaner('clean')],
      goals: [
        {
          id: 'uniform',
          label: 'Clean every answer that names a class to its standard spelling.',
          hint: 'The line under the table says how many answers still need cleaning. A note appears under any pick that changes what an answer means.',
          check: did('survey', 'uniform'),
        },
      ],
      questions: [
        {
          id: 'favorite',
          kind: 'choice',
          afterGoals: true,
          prompt: 'After cleaning, which class is the favorite?',
          options: [
            { id: 'art', text: 'Art', feedback: 'Art had the most answers typed one way. Look at the count after cleaning.' },
            { id: 'csp', text: 'AP CSP', correct: true },
            { id: 'csa', text: 'AP CSA', feedback: "AP CSA got 1 answer. It's a different class from AP CSP, so it stays separate." },
            { id: 'tie', text: "It's a tie", feedback: 'Look at the count after cleaning: AP CSP has 8 and Art has 6.' },
          ],
          explain: "Cleaned, AP CSP has 8 answers and Art has 6. The first count split AP CSP's answers 5 ways, so the wrong class looked like the winner.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'flag',
      title: 'Invalid and incomplete data',
      body: md`
        Three answers are left that cleaning can't fix: "asdfgh", "lunch", and a blank.

        - **Invalid data** doesn't fit what was asked for, so it can't be used. "lunch" is an answer, but it isn't a class.
        - **Incomplete data** is missing a value. The blank row has no answer at all.

        You can't clean these into a class, because nobody knows which class those students meant. A guess would change the data. Instead, **flag** them, so the count leaves them out.

        Use the menus in **Clean the answers** again. Each one now has two more choices: **Flag: invalid** and **Flag: incomplete**.
      `,
      demos: [cleaner('flag', { step: 'clean', demo: 'survey' })],
      goals: [
        {
          id: 'flagged',
          label: 'Flag every answer that is invalid or incomplete.',
          hint: 'Three answers need a flag. The blank one is missing, and the other two are there but aren\'t classes.',
          check: did('survey', 'clean'),
        },
      ],
      questions: [
        {
          id: 'why-flag',
          kind: 'choice',
          afterGoals: true,
          prompt: 'Why flag "lunch" instead of cleaning it to a class?',
          options: [
            { id: 'joke', text: 'Joke answers always get deleted', feedback: "Being a joke isn't the reason. \"bio\" looks odd too, but it names a class, so it gets cleaned. \"lunch\" doesn't name any class." },
            { id: 'guess', text: 'Any class you pick is a guess', correct: true },
            { id: 'counts', text: 'Flagged answers still count for a class', feedback: 'Flagged answers are left out of the count. Look at the line under the chart.' },
            { id: 'read', text: "The computer can't read the word", feedback: "The computer reads it fine. The problem is that it doesn't name a class, so there's nothing right to clean it to." },
          ],
          explain: '"lunch" doesn\'t mean any class. Cleaning keeps the meaning the same, so the honest move is to flag it and leave it out.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'bias',
      title: 'Who answered?',
      body: md`
        Your cleaned survey says AP CSP is the favorite. But there's a catch: the council posted the survey on the **AP CSP class page**, so most of the people who saw it take AP CSP.

        **Bias** is a slant in data that pushes the results one way. It often comes from the type or source of the data: who was asked, and how. A survey can be biased in several ways:

        - People choose whether to answer, so people with strong opinions answer more.
        - Where it's posted changes who sees it. A sports team's group chat gets different answers than an AP CSP class page.
        - One class, one school, or one group of people may not speak for everyone. Data can also be biased along lines such as race and gender.

        Use the **Where the survey was posted** card. Collect 2,400 answers from the AP CSP class page. Then try **Every homeroom**, where students from every class see the survey.
      `,
      demos: [{ kind: 'bias', id: 'bias', title: 'Where the survey was posted', intro: 'Pick a place and a number of answers.' }],
      goals: [
        {
          id: 'more',
          label: 'Collect 2,400 answers from the AP CSP class page.',
          hint: 'With **AP CSP class page** picked, press **2,400**.',
          check: did('bias', 'tried:csp:2400'),
        },
        {
          id: 'homerooms',
          label: 'Try the survey in every homeroom.',
          hint: 'Press **Every homeroom**.',
          check: demoFact('bias', (f) => f.where === 'homerooms'),
        },
      ],
      questions: [
        {
          id: 'more-data',
          kind: 'choice',
          afterGoals: ['more'],
          prompt: "With 2,400 answers from the AP CSP class page, AP CSP still gets about 40%. Why didn't more answers fix the result?",
          options: [
            { id: 'enough', text: "2,400 still isn't enough answers", feedback: "24, 240, and 2,400 answers all give AP CSP about 40%. More answers don't change who is answering." },
            { id: 'true', text: 'AP CSP really is the favorite', feedback: 'Try **Every homeroom**. When students from every class answer, AP CSP gets far fewer votes.' },
            { id: 'same', text: 'They all came from the same slanted source', correct: true },
            { id: 'cleaning', text: "The answers weren't cleaned yet", feedback: 'These answers are already cleaned. Clean data can still be biased.' },
          ],
          explain: 'Every extra answer came from AP CSP students, so it carried the same slant. Collecting more data does not remove bias.',
        },
        {
          id: 'fairer',
          kind: 'choice',
          afterGoals: true,
          prompt: "Which change would make the council's survey fairer?",
          options: [
            { id: 'more', text: 'Collect 10,000 answers on the AP CSP page', feedback: "More answers from the same place keep the same slant. Collecting more data doesn't remove bias." },
            { id: 'homerooms', text: 'Ask students in every homeroom', correct: true },
            { id: 'sports', text: 'Add the sports chat to balance it out', feedback: 'That adds a second slant instead of removing the first. You want answers from every kind of student, not two groups that lean opposite ways.' },
            { id: 'seniors', text: "Count only the seniors' answers", feedback: 'That leaves out three grades, which adds a new bias.' },
          ],
          explain: "Every homeroom reaches students from every class. To reduce bias, change who you ask: more answers from the same place won't do it.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'trend',
      title: 'Enough data to see a trend',
      body: md`
        Data can show **trends**: general directions, like sales climbing as the weather warms up.

        The town pool's snack stand kept a record all summer: each day's high temperature and how many ice cream cones it sold. The manager wants to know: do hotter days sell more ice cream?

        A **scatter plot** draws one dot for each day. How far right a dot sits shows the temperature. How high it sits shows the cones sold.

        Use the **Scatter plot** card. Start with the first 3 days and press **Show trend line**. Then look at the first 10 days, and then all 60.

        One or a few data points usually aren't enough for a solid conclusion. An unusual value, called an **outlier**, can pull a small data set the wrong way. Bigger data sets show more reliable patterns.
      `,
      demos: [{ kind: 'scatter', id: 'scatter', title: 'Scatter plot', days: [3, 10, 60], measures: ['temp', 'cones'], x: 'temp', y: 'cones', line: true, intro: 'Each dot is one day. Point at a dot to see that day.' }],
      goals: [
        {
          id: 'line',
          label: 'Show the trend line.',
          hint: 'Press **Show trend line** under the plot.',
          check: did('scatter', 'line'),
        },
        {
          id: 'sixty',
          label: 'Look at all 60 days.',
          hint: 'Press **All 60 days**.',
          check: did('scatter', 'days:60'),
        },
      ],
      questions: [
        {
          id: 'three',
          kind: 'choice',
          afterGoals: true,
          prompt: "With the first 3 days, the trend line slopes **down**. Why can't the manager trust that?",
          options: [
            { id: 'heat', text: 'Ice cream sells less on hot days', feedback: 'All 60 days show the opposite. The first 3 days happened to include a storm and a swim meet.' },
            { id: 'lines', text: 'Trend lines are always wrong', feedback: 'With 60 days, the trend line fits the dots well. The problem was how little data the first line had.' },
            { id: 'temps', text: 'The temperatures were measured wrong', feedback: 'The temperatures are fine. A storm closed the pool on day 1, and a swim meet filled it on day 2. Those two unusual days pulled the line the wrong way.' },
            { id: 'few', text: 'Only 3 days, and 2 were unusual', correct: true },
          ],
          explain: 'With 3 dots, two unusual days were enough to flip the line. With 60 days, those outliers barely move it.',
        },
        {
          id: 'sixty-show',
          kind: 'choice',
          afterGoals: true,
          prompt: 'What do all 60 days show?',
          options: [
            { id: 'up', text: 'Hotter days tend to sell more ice cream', correct: true },
            { id: 'every', text: 'Every hot day beats every cool day', feedback: 'Look at how the dots spread around the line. A trend is a general direction, not a rule for every day.' },
            { id: 'none', text: "There's no clear pattern", feedback: 'Look at the trend line for all 60 days. It climbs from left to right.' },
            { id: 'only', text: 'Heat is the only thing that affects sales', feedback: 'The swim meet sold lots of cones on a cool day. Other things matter too. A trend says what usually happens.' },
          ],
          explain: 'The dots climb from left to right: hotter days usually sell more cones. That trend is information the manager can use, like ordering more ice cream before a heat wave.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'correlation',
      title: 'Correlation is not causation',
      body: md`
        The pool's first aid stand kept a record too: how many sunburns it treated each day.

        Use the **Scatter plot** card. It starts with ice cream sales across and sunburns up. On days with more ice cream sales, there are more sunburns. When two measures move together like this, they have a **correlation**.

        So does eating ice cream cause sunburns? Use the menus to put **High temperature** across. Then try sunburns and ice cream sales going up.

        **Causation** means one thing directly makes another happen. A correlation alone doesn't prove causation. Something else may cause both, or the link may be chance. A correlation only points to where more research is needed. On the AP exam, watch for answers that jump from "these are related" to "this causes that."
      `,
      demos: [{ kind: 'scatter', id: 'scatter', title: 'Scatter plot', days: [60], measures: ['temp', 'cones', 'burns'], x: 'cones', y: 'burns', intro: 'All 60 days. Pick what goes across and what goes up.' }],
      goals: [
        {
          id: 'burns',
          label: 'Plot the temperature against sunburns.',
          hint: 'Set **Across (x)** to **High temperature (°F)** and **Up (y)** to **Sunburns treated**.',
          check: did('scatter', 'pair:burns+temp'),
        },
        {
          id: 'cones',
          label: 'Plot the temperature against ice cream sales.',
          hint: 'Keep **High temperature (°F)** across, and set **Up (y)** to **Ice cream cones sold**.',
          check: did('scatter', 'pair:cones+temp'),
        },
      ],
      questions: [
        {
          id: 'explain-link',
          kind: 'choice',
          afterGoals: true,
          prompt: 'What best explains why ice cream sales and sunburns go up together?',
          options: [
            { id: 'cause', text: 'Eating ice cream makes skin burn faster', feedback: 'Nothing in the data shows that. Both go up on hot days, so the heat explains the link.' },
            { id: 'heat', text: 'Hot, sunny days bring more of both', correct: true },
            { id: 'reverse', text: 'Sunburned people buy ice cream to cool off', feedback: "A few might, but the data can't show which came first. The temperature plots show something that drives both." },
            { id: 'chance', text: "It's chance: the two aren't related", feedback: "With 60 days, the pattern is too strong to be chance. They're related, through the temperature." },
          ],
          explain: 'The temperature drives both. Ice cream sales and sunburns are correlated, but neither one causes the other.',
        },
        {
          id: 'breakfast',
          kind: 'choice',
          prompt: 'A school finds that students who eat breakfast get higher grades. What is the best conclusion?',
          options: [
            { id: 'cause', text: 'Eating breakfast causes higher grades', feedback: "That jumps from \"related\" to \"causes.\" Maybe families who make breakfast also help with homework. More research is needed." },
            { id: 'reverse', text: 'Higher grades make students eat breakfast', feedback: "That's a cause too, pointing the other way. The data only shows the two move together." },
            { id: 'linked', text: "They're linked, but more research is needed", correct: true },
            { id: 'none', text: "Breakfast and grades aren't related", feedback: 'They are related: they move together. The data can\'t say why.' },
          ],
          explain: 'The data shows a correlation. To learn whether breakfast causes better grades, the school would need more research.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'combine',
      title: 'Combine sources',
      body: md`
        Back at Ridgeview, the council is planning the Spring Concert. They need to know how many chairs to set up.

        Often one source doesn't have all the data you need to reach a conclusion. Then you **combine data from several sources** and look at them together.

        Use the **Data sources** card. Turn each source on to see what it can tell the council by itself. Then find the sources that, used together, give a head count.
      `,
      demos: [{ kind: 'sources', id: 'sources', title: 'Data sources', intro: 'Turn sources on and off. The box at the bottom says what they can tell.' }],
      goals: [
        {
          id: 'estimate',
          label: 'Get an estimate of how many people will come.',
          hint: 'One source says how many signed up. Another says how many of the people who signed up came in past years. Use both.',
          check: demoFact('sources', (f) => (f.estimate as number) > 0),
        },
      ],
      questions: [
        {
          id: 'one-source',
          kind: 'choice',
          afterGoals: true,
          prompt: "Why couldn't the sign-up form alone answer the question?",
          options: [
            { id: 'small', text: '250 is too few sign-ups to use', feedback: "250 is plenty. The trouble is that sign-ups and real guests aren't the same, and only the past concerts show how they differ." },
            { id: 'biased', text: 'Sign-up forms are always biased', feedback: 'A sign-up form can be a fine source. It answers a different question: who planned to come, not who will come.' },
            { id: 'show', text: 'Not everyone who signs up comes', correct: true },
            { id: 'likes', text: 'It needed the likes on the concert post', feedback: "Likes can't be turned into a head count. The past concerts fill in the missing piece." },
          ],
          explain: 'In past years, only 60% of the people who signed up came. The council needs both sources: this year\'s sign-ups and how many sign-ups usually come.',
        },
        {
          id: 'next-year',
          kind: 'text',
          afterGoals: true,
          prompt: 'Next year, 300 people sign up. If the same share of them comes, how many people should the council plan for?',
          placeholder: 'Type a number',
          expect: num(180),
          wrong: [
            SPELLED,
            { match: num(300), text: "That's everyone who signed up. In past years, only 60% came." },
            { match: num(120), text: "That's 40% of 300, the people who didn't come. 60% of sign-ups came." },
            { match: num(150), text: "150 is this year's estimate. Next year, 300 sign up." },
          ],
          expectHint: 'Not quite. Find 60% of 300: multiply 300 by 0.6.',
          explain: '300 × 60% = 180 people.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'metadata',
      title: 'Data about data',
      body: md`
        The council's photo club shares photos from class trips. Every photo file holds two kinds of data:

        - The **primary data**: the picture itself, its pixels.
        - **Metadata**: data about the data. For a photo, that's the file name, the date it was taken, the camera, where it was taken, and tags. For a video, metadata could include the title, creator, description, tags, upload date, and file size.

        Metadata is like the tag on a piece of clothing: it tells you about the item without being the item.

        Use the **Photo and metadata** card. Add the tag, rename the file, and delete the location. Watch the picture's data each time.

        Metadata helps people find, organize, and manage information. Tags and dates let you search and sort thousands of photos. It also makes data more useful: knowing when a photo was taken tells you whether it's out of date. (Deleting a photo's location before you share it also protects your privacy.)
      `,
      demos: [{ kind: 'metadata', id: 'photo', title: 'Photo and metadata', intro: 'Each button changes one piece of metadata. Press it again to undo.' }],
      goals: [
        { id: 'tag', label: 'Add the tag "class trip".', check: did('photo', 'did:tag') },
        { id: 'name', label: 'Rename the file.', check: did('photo', 'did:name') },
        { id: 'location', label: 'Delete the location.', check: did('photo', 'did:location') },
      ],
      questions: [
        {
          id: 'pixels',
          kind: 'text',
          afterGoals: true,
          prompt: "After all your edits, how many of the photo's pixels changed?",
          placeholder: 'Type a number',
          expect: num(0),
          wrong: [
            SPELLED,
            { match: num(38400), text: '38,400 is how many pixels the photo has. Read how many your edits changed.' },
            { match: num(3), text: "3 is how many pieces of metadata you changed. The question asks about the photo's pixels." },
          ],
          expectHint: "Not quite. Read the line about the picture's data under the edit buttons.",
          explain: "0. Changing or deleting metadata doesn't change the primary data it describes.",
        },
        {
          id: 'video',
          kind: 'choice',
          prompt: 'Which of these is **metadata** for a video?',
          options: [
            { id: 'frames', text: 'The frames that play on screen', feedback: "The frames are the video itself: its primary data." },
            { id: 'sound', text: 'The sound you hear', feedback: "The sound track is part of the video's primary data." },
            { id: 'pixels', text: 'The color of each pixel', feedback: 'Pixels are what the video is made of: primary data.' },
            { id: 'date', text: 'The date it was uploaded', correct: true },
          ],
          explain: 'The upload date describes the video without being part of it, so it is metadata.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'scale',
      title: 'Data at scale',
      body: md`
        Other student councils like the survey. Now they want to count answers from every school in the state, and maybe the whole country.

        As data sets grow, computers become a must: they process data faster and with fewer errors than people. What you can do with data also depends on the people and their tools. A laptop with a spreadsheet handles Ridgeview's 1,200 answers. Bigger data needs bigger tools.

        At large scales, one computer may not be enough. **Parallel systems** split the work across many computers that run at the same time.

        Use the **Computers in parallel** card. Count the state's answers on 1 computer, then on more. Then try the country's answers on 1 computer, and find enough computers to count them.

        A system that can grow to handle more data, like adding computers without changing how the counting works, is **scalable**. The more scalable a system is, the more data it can process and store.
      `,
      demos: [{ kind: 'scale', id: 'scale', title: 'Computers in parallel', intro: 'Pick a data set and how many computers share the work.' }],
      goals: [
        {
          id: 'state',
          label: "Count the state's answers on more than 1 computer.",
          hint: 'Pick **Every school in the state**, then **4**, **16**, or **64** computers.',
          check: demoFact('scale', (f) => [4, 16, 64].some((c) => f[`tried:state:${c}`] === true)),
        },
        {
          id: 'country-one',
          label: "Try the country's answers on 1 computer.",
          hint: 'Pick **Every school in the country** and **1** computer.',
          check: did('scale', 'tried:country:1'),
        },
        {
          id: 'country',
          label: "Count the country's answers.",
          hint: 'Keep adding computers until the answers fit.',
          check: did('scale', 'counted:country'),
        },
      ],
      questions: [
        {
          id: 'eight',
          kind: 'text',
          prompt: "One computer takes 80 minutes to count the state's answers. If 8 computers split the work evenly, how many minutes would it take?",
          placeholder: 'Type a number',
          expect: num(10),
          wrong: [
            SPELLED,
            { match: num(640), text: "That's 80 × 8. More computers sharing the work means less time, so divide." },
            { match: num(72), text: "Adding computers divides the time. It doesn't subtract." },
            { match: num(20), text: '20 minutes is the time with 4 computers. With 8, each one does half as much.' },
          ],
          expectHint: 'Not quite. Each computer does 1/8 of the work: 80 ÷ 8.',
          explain: '80 ÷ 8 = 10 minutes.',
        },
        {
          id: 'scalable',
          kind: 'choice',
          afterGoals: true,
          prompt: 'The councils expect twice as many answers next year. Which system is the most **scalable**?',
          options: [
            { id: 'fast', text: "One very fast computer that can't be upgraded", feedback: "Fast helps today, but it can't grow. When the data doubles, it runs out of room." },
            { id: 'add', text: 'One that adds computers as the data grows', correct: true },
            { id: 'rewrite', text: 'One that needs a new program for each size', feedback: "A scalable system handles more data without changing how it works." },
            { id: 'small', text: 'One that only counts one school', feedback: "That limits the data instead of growing with it." },
          ],
          explain: 'Adding computers lets the same system handle more data. That is what makes it scalable.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'review',
      title: 'Review quiz',
      body: md`
        Answer these questions on your own, the way you would on the AP exam.

        > **Think carefully before you answer.** You'll be able to change your wrong answers, but wrong guesses will show up on your results report.
      `,
      questions: [
        {
          id: 'q1',
          kind: 'choice',
          prompt: 'A study of a town finds that people who own more books also tend to live longer. Which statement is best supported by the data?',
          options: [
            { id: 'cause', text: 'Owning more books makes people live longer', feedback: 'That claims causation. The data only shows the two move together.' },
            { id: 'reverse', text: 'Living longer gives people time to buy books', feedback: "That's a cause too, pointing the other way. The data can't say which way, or whether something else drives both." },
            { id: 'linked', text: 'The two are linked, and more research is needed', correct: true },
            { id: 'wrong', text: 'The data must have been collected wrong', feedback: "Nothing says the data is wrong. A correlation is a real pattern. It doesn't explain itself." },
          ],
          explain: 'A correlation shows two things move together. Finding out why takes more research.',
        },
        {
          id: 'q2',
          kind: 'choice',
          prompt: 'A form asks for each student\'s home state. The answers include "NY", "New York", "new york", and "N.Y.". What should happen before the answers are counted?',
          options: [
            { id: 'delete', text: 'Delete every answer not spelled "New York"', feedback: 'That throws away real answers. Cleaning keeps them and makes them match.' },
            { id: 'clean', text: 'Clean them all to one spelling', correct: true },
            { id: 'separate', text: 'Count each spelling as its own state', feedback: 'They all mean the same state. Counted apart, New York looks smaller than it is.' },
            { id: 'more', text: 'Collect answers until one spelling wins', feedback: 'More answers bring more spellings. The fix is cleaning.' },
          ],
          explain: 'Cleaning replaces every spelling of the same thing with one standard spelling, without changing what the answers mean.',
        },
        {
          id: 'q3',
          kind: 'choice',
          prompt: 'A website asks its own visitors whether they like the website, and gets 1 million answers. Which statement is true?',
          options: [
            { id: 'safe', text: "With 1 million answers, it can't be biased", feedback: "Size doesn't remove bias. Only people who already visit the site were asked." },
            { id: 'invalid', text: 'Every answer is invalid data', feedback: 'The answers fit the question, so they are valid. The problem is who answered.' },
            { id: 'clean', text: 'Cleaning the data would remove the bias', feedback: 'Cleaning fixes how answers are written, not who gave them.' },
            { id: 'biased', text: 'The results may be biased by who was asked', correct: true },
          ],
          explain: 'The source decides the slant. A million answers from the same kind of person carry the same bias.',
        },
        {
          id: 'q4',
          kind: 'choice',
          prompt: "Someone deletes the date and the location from a photo's metadata. What happens to the picture?",
          options: [
            { id: 'same', text: 'Nothing: its pixels stay the same', correct: true },
            { id: 'blur', text: 'It loses some of its detail', feedback: 'Detail lives in the pixels, and metadata edits never touch them.' },
            { id: 'smaller', text: 'It shrinks to fewer pixels', feedback: 'The picture keeps all its pixels. Only the data about the picture changed.' },
            { id: 'gone', text: "It can't be opened anymore", feedback: 'The picture is still there. Its metadata holds less information now.' },
          ],
          explain: "Changing or deleting metadata doesn't change the primary data it describes.",
        },
        {
          id: 'q5',
          kind: 'text',
          prompt: 'In 3 or 4 sentences, describe one way data can lead someone to a wrong conclusion, and what you would do about it. Use an example from this lesson.',
          minWords: 40,
          lines: 5,
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'submit',
      title: 'Review and submit',
      kind: 'submit',
      body: md`
        Look over your summary. You can go back to any step and change an answer, then hand in your work again.

        Finished early? After you hand in, press **Optional extra challenge** for one more step: clean two people's records of when the late bus leaves.
      `,
    },

    // ----------------------------------------------------------------------- optional extra challenge
    {
      id: 'bus',
      title: 'Optional extra challenge: clean the bus times',
      extra: true,
      body: md`
        Maya and Leo both wrote down when the late bus left school. Maya used 12-hour times, like 3:45 PM. Leo used **24-hour time**, where the hours after noon keep counting up from 12: 13:00 is 1 PM, so 15:45 is 3:45 PM.

        Combining data from two sources often means combining two formats. Use the **Late bus times** card. Clean every time to Maya's format, and flag anything that can't be cleaned. Then find when the bus leaves most often.
      `,
      demos: [{ kind: 'survey', id: 'bus', title: 'Late bus times', survey: 'bus', mode: 'flag', intro: 'Maya and Leo took turns writing the time, one day each.' }],
      goals: [
        {
          id: 'clean',
          label: 'Clean every time to one format, and flag the ones that can\'t be cleaned.',
          hint: '16:00 is 4 hours past noon, so 16:05 is 4:05 PM. A day has no hour 25.',
          check: did('bus', 'clean'),
        },
      ],
      questions: [
        {
          id: 'most',
          kind: 'text',
          afterGoals: true,
          prompt: 'What time does the late bus leave most often?',
          placeholder: 'Type a time, like 4:05 PM',
          expect: QUARTER_TO_FOUR,
          wrong: [{ match: /^\s*(?:3:50\s*(?:p\.?\s*m\.?)?|15:50)\s*\.?$/i, text: "3:50 PM was the time written most often, by Maya. After cleaning, Leo's 15:45s count as 3:45 PM too." }],
          expectHint: 'Not quite. Look at the count after cleaning.',
          explain: "3:45 PM: Maya wrote it twice, and Leo wrote 15:45 four times. Before cleaning, Maya's 3:50 PM looked like the most common time.",
        },
      ],
    },
  ],
};
