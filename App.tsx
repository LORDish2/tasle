import React, { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Stage = 'splash' | 'intro' | 'about' | 'contact' | 'app';
type Tab = 'Home' | 'Ideas' | 'Notes' | 'Profile';
type Scope = 'For you' | 'Browse all' | 'Saved';

type Category =
  | 'Clubs joined'
  | 'Clubs started'
  | 'Competitions'
  | 'Achievements'
  | 'Preparation';

type Entry = {
  id: string;
  category: Category;
  title: string;
  details: string;
  shared: boolean;
};

type Panel =
  | { kind: 'story' | 'student' | 'pathway'; id: string }
  | { kind: 'preview' | 'roadmap' | 'advisor' | 'mentor' | 'advice' }
  | null;

type MentorAdvice = { id: number; body: string; createdAt: string };

const adviceEndpoint = process.env.EXPO_PUBLIC_TASLE_API_URL
  ? `${process.env.EXPO_PUBLIC_TASLE_API_URL.replace(/\/$/, '')}/api/advice`
  : Platform.OS === 'web' ? '/api/advice' : null;

type Opportunity = {
  id: string;
  interest: string;
  title: string;
  summary: string;
  eligibility: string;
  minGrade?: number;
  maxGrade?: number;
  timing?: string;
  steps: string[];
  links: { label: string; url: string }[];
};

const C = {
  bg: '#F7F5EF',
  paper: '#FFFDF9',
  olive: '#66734F',
  ink: '#30392C',
  muted: '#77786F',
  line: '#E8E1D5',
  tan: '#EEE6D8',
};

const TABS: Tab[] = ['Home', 'Ideas', 'Notes', 'Profile'];
const ICONS = ['⌂', '✧', '▤', '○'];

const INTERESTS = [
  'Technology',
  'Science',
  'Art',
  'Sports',
  'Business',
  'Community Service',
];

const CATEGORIES: Category[] = [
  'Clubs joined',
  'Clubs started',
  'Competitions',
  'Achievements',
  'Preparation',
];

const showDemo = process.env.EXPO_PUBLIC_TASLE_DEMO === 'true';

const STUDENTS = [
  {
    id: 'maya',
    name: 'Maya',
    grade: '8',
    color: '#DCE3CC',
    topic: 'Science',
    story: 'A tiny experiment',
    text: 'I planted seeds in two different spots and started a notebook to see how they grow. This week I am sketching the changes.',
    portfolio: [
      'Science club member',
      'Started a gardening group',
      'Participated in a school science fair',
    ],
  },
  {
    id: 'jordan',
    name: 'Jordan',
    grade: '9',
    color: '#EAD8C8',
    topic: 'Art',
    story: 'Making a first draft',
    text: 'I designed a poster for our school play. Trying different colors helped me find a direction I liked. Still learning, one draft at a time.',
    portfolio: [
      'Art club member',
      'School play poster project',
      'Started a lunchtime sketch circle',
    ],
  },
  {
    id: 'sam',
    name: 'Sam',
    grade: '10',
    color: '#DFDFE9',
    topic: 'Community Service',
    story: 'A small contribution',
    text: 'I helped at a neighborhood cleanup and learned how the team organizes supplies. Next time I want to help plan part of the day.',
    portfolio: [
      'National Beta Club member',
      'Neighborhood cleanup participant',
      'School volunteer group organizer',
    ],
  },
];

const POSTS = [
  ...STUDENTS.map(person => ({
    ...person,
    owner: false,
    likes: 6,
  })),
  {
    id: 'own-demo',
    name: 'Your example post',
    grade: '',
    color: '#E8DFC8',
    topic: 'Starting small',
    story: 'One step at a time.',
    text: 'I am exploring what interests me and choosing one small step to try this week. This is a fictional practice post for testing.',
    portfolio: [] as string[],
    owner: true,
    likes: 3,
  },
];

const ROADMAP = [
  ['8th grade', 'Explore interests and build good study habits.'],
  ['9th grade', 'Try projects, clubs, and community activities.'],
  ['10th grade', 'Go deeper into activities you enjoy.'],
  ['11th grade', 'Explore colleges, academic options, and leadership.'],
  ['12th grade', 'Prepare applications, essays, and financial aid plans.'],
  ['Other', 'Choose a starting point that fits your situation.'],
];

const IDEAS: Opportunity[] = [
  {
    id: 'isef',
    interest: 'Science',
    title: 'Regeneron ISEF',
    summary:
      'Build an original research project and compete for selection through an ISEF-affiliated science fair.',
    eligibility:
      'Grades 9–12 or equivalent; under 20 on May 1 preceding ISEF. Age, location, fair territory, and current-year rules still need checking.',
    minGrade: 9,
    maxGrade: 12,
    steps: [
      'Find the ISEF-affiliated fair serving your location. Ask its coordinator whether you must advance from a school or district fair, and record the current deadlines.',
      'Choose an original research question with a science teacher or adult sponsor. Start a notebook and review the current ISEF rules before beginning research.',
      'Identify all required forms and reviews with your sponsor. Obtain any required SRC, IRB, or other preapprovals before the relevant research begins.',
      'Conduct your approved research. Keep dated methods, data, analysis, and limitations, and identify your independent contribution honestly.',
      "Follow your fair's entry route. Prepare the required report, abstract, display, and presentation. A school-fair win alone does not qualify you for ISEF.",
      'If an affiliated fair selects you for an ISEF place, complete finalist registration and paperwork with its director. Advancement is never automatic.',
    ],
    links: [
      {
        label: 'Find an affiliated fair',
        url: 'https://findafair.societyforscience.org/',
      },
      {
        label: 'Official ISEF eligibility and project rules',
        url: 'https://www.societyforscience.org/isef/international-rules/rules-for-all-projects/',
      },
      {
        label: 'Research approvals and forms',
        url: 'https://www.societyforscience.org/isef/international-rules/',
      },
    ],
  },
  {
    id: 'jic',
    interest: 'Science',
    title: 'Thermo Fisher Scientific Junior Innovators Challenge',
    summary:
      'A middle-school research pathway to explore before high-school ISEF eligibility.',
    eligibility:
      'Grades 6–8 at a participating Society-affiliated fair in the U.S. or a U.S. territory. A fair nomination is required; students cannot apply directly without it.',
    minGrade: 6,
    maxGrade: 8,
    steps: [
      'Find a participating Society-affiliated fair in the U.S. or a U.S. territory. Ask about JIC nomination eligibility and current deadlines.',
      'Choose a feasible research question with an adult sponsor. Follow the current research rules and obtain required approvals before the relevant work.',
      'Complete your research, keep a notebook, and enter the fair through its required route.',
      "If nominated among the fair's top 10% of eligible middle-school participants, complete the national application. Nomination is not a finalist award.",
    ],
    links: [
      {
        label: 'Official JIC entry requirements',
        url: 'https://www.societyforscience.org/jic/eligibility-and-important-information/',
      },
      {
        label: 'Find an affiliated fair',
        url: 'https://findafair.societyforscience.org/',
      },
      {
        label: 'Current JIC dates',
        url: 'https://www.societyforscience.org/jic/',
      },
    ],
  },
  {
    id: 'usaco',
    interest: 'Technology',
    title: 'USA Computing Olympiad (USACO)',
    summary:
      'Develop algorithmic problem-solving skills through online contests, beginning in Bronze.',
    eligibility:
      'Online contests and training welcome participants internationally, including non-students. U.S. training-camp and national-team selection have separate pre-college and U.S. eligibility requirements.',
    steps: [
      'Read the official contest rules and calendar, then create an account. New participants begin in Bronze; no school qualifier is required.',
      'Practice basic input/output, arrays, sorting, and search using archived Bronze problems. Start untimed if programming is new.',
      'Review your own attempts, test edge cases, and study official analysis after trying each practice problem independently.',
      'Enter an official contest and follow its timing and independent-work rules. Do not use prohibited outside help or AI during competition.',
      'Use official results to confirm any promotion. Promotion criteria can vary; record your actual division and outcomes.',
    ],
    links: [
      {
        label: 'Official USACO rules',
        url: 'https://usaco.org/index.php?page=instructions',
      },
      {
        label: 'Official calendar and announcements',
        url: 'https://usaco.org/',
      },
      {
        label: 'Official contest archive',
        url: 'https://usaco.org/index.php?page=contests',
      },
    ],
  },
  {
    id: 'scholastic',
    interest: 'Art',
    title: 'Scholastic Art & Writing Awards',
    summary:
      'Create original work for a regional competition with a route to national recognition.',
    eligibility:
      'Grades 7–12, age 13 or older, in eligible U.S./Canadian locations; Quebec is excluded. Check the current terms and your regional requirements.',
    minGrade: 7,
    maxGrade: 12,
    steps: [
      'Check your age, grade, eligible location, regional program, and submission deadline on the official pages.',
      'Choose an art or writing category and create original work. Keep drafts and follow current copyright, originality, and AI policies.',
      'Revise with educator feedback and prepare the required files. Review entry fees and fee-waiver options.',
      'Submit through the official portal by your regional deadline. Record regional and national recognition separately and accurately.',
    ],
    links: [
      {
        label: 'Official entry instructions',
        url: 'https://www.artandwriting.org/awards/how-to-enter/',
      },
      {
        label: 'Eligibility and account requirements',
        url: 'https://cms.artandwriting.org/faq-category/creating-your-account/',
      },
    ],
  },
  {
    id: 'deca',
    interest: 'Business',
    title: 'DECA competitive events → ICDC',
    summary:
      "Prepare for a named business event and work toward DECA's International Career Development Conference.",
    eligibility:
      "High-school division membership and your chartered association's rules apply. Confirm school access, membership deadlines, available events, fees, and qualification requirements with an advisor.",
    minGrade: 9,
    maxGrade: 12,
    steps: [
      'Ask a chapter or chartered-association advisor about membership, available events, registration, and qualification stages. Do not assume direct individual entry.',
      'Choose a specific event and read its current rubric and requirements. Principles events are intended for first-year DECA members.',
      'Practice its exam, role-play, presentation, or written components using authorized materials and advisor feedback.',
      'Enter the required qualifying stages. Confirm advancement from official results; participation alone does not qualify you for ICDC.',
      'If selected for ICDC, arrange registration and travel with your advisor. Record your actual event, role, learning, and placement.',
    ],
    links: [
      {
        label: 'Official event list and guidelines',
        url: 'https://www.deca.org/compete',
      },
    ],
  },
  {
    id: 'barron',
    interest: 'Community Service',
    title: 'Gloria Barron Prize for Young Heroes',
    summary:
      'A recognition pathway for substantial service you have led, not a prize for simply joining a club.',
    eligibility:
      'Ages 8–18 at the application deadline, with specific U.S./Canadian permanent-residency and current-residence requirements. Check all official conditions and the current application cycle.',
    steps: [
      'Read the official age, residence, service, and current application requirements. Identify a genuine community need with a relevant organization.',
      'Plan and lead a useful service activity. Define your role and a realistic way to measure benefit before claiming impact.',
      'Keep dated evidence of your contribution, collaboration, and results while protecting the privacy of people you serve.',
      'When your work fits the criteria, follow the current application stages and arrange required references. Describe achievements honestly.',
    ],
    links: [
      {
        label: 'Official prize criteria and application FAQs',
        url: 'https://barronprize.org/faqs/',
      },
      {
        label: 'Official eligibility terms',
        url: 'https://barronprize.org/terms-and-conditions/',
      },
    ],
  },
  {
    id: 'usatf',
    interest: 'Sports',
    title: 'USATF Junior Olympic Track & Field',
    summary:
      'A national competition pathway for students interested in track and field; choose a different route if this is not your sport.',
    eligibility:
      'Age divisions, age verification, membership, location, and event-specific rules apply. Grade alone cannot establish eligibility. Check the current season with your USATF association.',
    steps: [
      'With a coach or guardian, identify your USATF association, age division, membership requirements, and current qualifying-meet calendar.',
      'Choose a suitable event and make a realistic training plan with a qualified coach.',
      'Enter the authorized association qualifying route. Check current event-specific advancement rules; school results do not automatically qualify you.',
      'Confirm any regional or national qualification using official results and organizer instructions. Record your actual event and level reached.',
    ],
    links: [
      {
        label: 'Official USATF youth resources',
        url: 'https://www.usatf.org/programs/youth',
      },
      {
        label: 'Example association advancement explanation',
        url: 'https://florida.usatf.org/news/2025/junior-olympics-advancement-steps',
      },
    ],
  },
  {
    id: 'sts',
    interest: 'Science',
    title: 'Regeneron Science Talent Search',
    summary:
      'A national research competition for students in their final year of secondary school, built around original individual research.',
    eligibility:
      'Final-year secondary students living and attending school in the U.S. or its territories; some U.S. citizens abroad also qualify. Individual research only. Read the complete current rules.',
    minGrade: 12,
    maxGrade: 12,
    steps: [
      'Read the current senior-year, residence, and individual-research eligibility rules. Record the application and recommendation deadlines.',
      'Develop original individual research with appropriate adult oversight and required preapprovals. Team research is not eligible for STS.',
      'Prepare the required report, recommendations, school records, and application responses. Disclose assistance and describe your contribution honestly.',
      'Review and submit every required component through the official portal. Younger students can build research skills for a future eligible year.',
    ],
    links: [
      {
        label: 'Official STS eligibility FAQs',
        url: 'https://www.societyforscience.org/regeneron-sts/frequently-asked-questions/',
      },
      {
        label: 'Application materials and current deadline',
        url: 'https://www.societyforscience.org/regeneron-sts/application-requirements/',
      },
    ],
  },
  {
    id: 'cyberpatriot',
    interest: 'Technology',
    title: 'CyberPatriot National Youth Cyber Defense Competition',
    summary:
      'A team cybersecurity competition with middle-school and high-school divisions and a route toward national finals.',
    eligibility:
      'Students participate through eligible schools or organizations with an adult coach. Confirm division, roster, team size, fees, and geographic requirements in the current rules.',
    minGrade: 6,
    maxGrade: 12,
    timing:
      'Reviewed Oct 25, 2026: the published 2026–27 team-creation and roster deadlines have passed. Plan for a later cycle unless the organizer confirms an authorized option.',
    steps: [
      'Find an adult coach and eligible school or organization. Check the next available registration cycle before recruiting or paying.',
      'Learn Windows, Linux, and networking foundations with official training resources and your team.',
      'Complete authorized practice rounds and follow the current equipment, roster, and integrity rules.',
      'Participate in scored rounds through your registered team. Advance only through confirmed official results.',
    ],
    links: [
      {
        label: 'Official competition overview',
        url: 'https://www.uscyberpatriot.org/competition/Competition-Overview/competition-overview',
      },
      {
        label: 'Team registration and current dates',
        url: 'https://www.uscyberpatriot.org/competition/Competition-Overview/join-the-competition',
      },
    ],
  },
  {
    id: 'congressional-app',
    interest: 'Technology',
    title: 'Congressional App Challenge',
    summary:
      'Build an original app and enter through a participating U.S. congressional district, individually or with a small team.',
    eligibility:
      "Middle- or high-school students who reside in the U.S. and meet a participating district's residence or school requirements. Teams may have up to four members; district team rules also apply.",
    minGrade: 6,
    maxGrade: 12,
    timing:
      "Reviewed Oct 25, 2026: the national site lists Oct 26, 2026 as the submission date. Check your district's exact deadline and time; do not rush an unfinished project or assume a later cycle is open.",
    steps: [
      'Check whether your U.S. congressional district participates and confirm its exact deadline, eligibility, team rules, and permitted project dates.',
      'Choose a manageable problem and build an original working app. Keep a record of your contribution and follow the current assistance rules.',
      'Test the app and prepare the demonstration video and required responses using the official instructions.',
      "Submit through the official process by your district's deadline. If this cycle is too close, prepare for a future eligible cycle instead.",
    ],
    links: [
      {
        label: 'Official eligibility and rules',
        url: 'https://www.congressionalappchallenge.us/students/rules/',
      },
      {
        label: 'Current registration instructions',
        url: 'https://www.congressionalappchallenge.us/students/student-registration/',
      },
    ],
  },
  {
    id: 'youngarts',
    interest: 'Art',
    title: 'YoungArts National Arts Competition',
    summary:
      'Submit original visual, literary, or performing art for national review in your discipline.',
    eligibility:
      "The published criteria use grades 10–12 OR ages 15–18 at the season's reference date, plus U.S. citizenship, permanent residence, or qualifying taxable-income status. Grade alone cannot determine eligibility; check the official questionnaire.",
    steps: [
      'Use the official eligibility questionnaire and check the current or next application window. Age can qualify some students whose grade alone would not.',
      'Choose a discipline and list its required portfolio pieces, recordings, formats, and presentation rules.',
      'Prepare and refine original work with discipline-specific feedback. Follow current originality policies.',
      'Check the application, media files, fees or waiver options, and deadline before submitting through the official portal.',
    ],
    links: [
      {
        label: 'Official discipline requirements and application',
        url: 'https://youngarts.org/apply/',
      },
      {
        label: 'Official eligibility FAQs',
        url: 'https://youngarts.org/faq/',
      },
    ],
  },
  {
    id: 'congressional-art',
    interest: 'Art',
    title: 'Congressional Art Competition',
    summary:
      'A district-based visual art competition with selected winning artwork displayed at the U.S. Capitol.',
    eligibility:
      "Primarily high-school students in participating U.S. congressional districts. Ask your representative's office about current local eligibility, permitted media, size limits, and any exceptions.",
    minGrade: 9,
    maxGrade: 12,
    steps: [
      "Contact your representative's office to confirm district participation, local eligibility, the next deadline, and submission instructions.",
      'Choose a permitted medium and create original artwork within the current size and presentation limits.',
      'Complete the required student release form and prepare labeling or delivery materials with your teacher or guardian.',
      "Submit to your representative's office by its deadline. Record participation and winning recognition distinctly.",
    ],
    links: [
      {
        label: 'Official House entry instructions',
        url: 'https://www.house.gov/educators-and-students/congressional-art-competition',
      },
    ],
  },
  {
    id: 'diamond',
    interest: 'Business',
    title: 'Diamond Challenge',
    summary:
      'Develop a business or social-innovation concept with a team for a global entrepreneurship competition.',
    eligibility:
      'Teams of 2–4 high-school students aged 14–18 at the submission deadline, with an adult advisor aged 21 or older. Additional concept and submission rules apply.',
    minGrade: 9,
    maxGrade: 12,
    steps: [
      'Confirm a team of 2–4 eligible high-school students aged 14–18 and an adult advisor aged at least 21 under the current rules.',
      'Choose the business-innovation or social-innovation track. Investigate a real problem and gather honest evidence about potential users or beneficiaries.',
      'Prepare the required concept narrative and pitch materials. Explain your solution, alternatives, and economic or social sustainability.',
      'Submit on time in the chosen format. If selected, follow the next-round instructions; advancement is not automatic.',
    ],
    links: [
      {
        label: 'Official rules, tracks, and timeline',
        url: 'https://diamondchallenge.org/competition/',
      },
    ],
  },
  {
    id: 'blue-ocean',
    interest: 'Business',
    title: 'Blue Ocean Student Entrepreneur Competition',
    summary:
      'A virtual entrepreneurship competition built around an original business concept and a recorded pitch.',
    eligibility:
      'Students at high-school or equivalent pre-university level worldwide; separate age rules apply to homeschooled participants. Individual entries or teams of up to five are permitted under the published rules.',
    minGrade: 9,
    maxGrade: 12,
    steps: [
      'Check school-status and team eligibility, the current deadline, and public-video requirements, then register through the organizer.',
      'Complete the required Blue Ocean mini-course and use its tools to explore an underserved audience and a differentiated idea.',
      'Prepare an original pitch using the current template, judging criteria, language, and video-format requirements.',
      'Upload and submit as instructed. External video platforms have their own public visibility, likes, and comment settings.',
    ],
    links: [
      {
        label: 'Official rules and participation steps',
        url: 'https://blueoceancompetition.org/compete/',
      },
    ],
  },
  {
    id: 'congressional-award',
    interest: 'Community Service',
    title: 'The Congressional Award',
    summary:
      'A noncompetitive achievement program combining service, personal development, fitness, and exploration. This is not a competition.',
    eligibility:
      'A U.S.-based youth program: registration begins at age 13½; record-book submission starts at 14; activities must be completed before the 24th birthday. Check the complete program and address requirements.',
    steps: [
      'Read the official program book and confirm age, address, registration, fee, and activity-start-date requirements. Earlier activity does not automatically count.',
      'With an advisor, set goals across service, personal development, physical fitness, and expedition or exploration.',
      "Complete the selected level's time and duration requirements. Keep dated records and arrange required validators.",
      'Review the record book with your advisor and submit through the official process. This is a noncompetitive achievement program, not a contest.',
    ],
    links: [
      {
        label: 'Official program and program book',
        url: 'https://www.congressionalaward.org/the-program/',
      },
      {
        label: 'Official registration eligibility',
        url: 'https://www.congressionalaward.org/register/',
      },
    ],
  },
  {
    id: 'diana',
    interest: 'Community Service',
    title: 'The Diana Award',
    summary:
      'Nomination-based recognition for sustained youth social action, with specific age and impact requirements.',
    eligibility:
      "The published 2026 criteria require age 16–24 at nomination and at least 12 months of social action. A qualifying adult who knows the work professionally must nominate; self-nominations are not permitted. Recheck the next cycle's criteria.",
    timing:
      'Reviewed Oct 25, 2026: nominations for the 2026 award are closed. Future nomination dates are to be announced on the official page.',
    steps: [
      'Read the current nomination guide and future-cycle announcements. Published criteria require sustained social action and a qualifying age at nomination.',
      "Document your own leadership, collaboration, and community impact with dated evidence, protecting other people's privacy.",
      'Discuss fit with an eligible adult who knows your work professionally. Self-nominations and family nominations are not allowed.',
      'If a qualified adult chooses to nominate during an open window, help them find accurate evidence and required supporters. Selection remains competitive.',
    ],
    links: [
      {
        label: 'Official nomination criteria and cycle status',
        url: 'https://diana-award.org.uk/our-programmes-and-initiatives/award-and-development/about-the-award/diana-award-nomination-centre',
      },
    ],
  },
  {
    id: 'aau-track',
    interest: 'Sports',
    title: 'AAU Junior Olympic Games — Track & Field',
    summary:
      'A national track-and-field pathway with district, regional, and other authorized qualifying routes.',
    eligibility:
      'Age group, membership, event, and current qualifying rules apply. Check the official season handbook and local meet requirements with a coach; this is separate from the USATF pathway.',
    steps: [
      'With a coach, confirm your AAU age division, membership, age verification, and current district or regional qualifying route.',
      'Choose an appropriate event and prepare a realistic training plan with a qualified coach.',
      'Enter the authorized qualifying meet and check the current advancement rules for your event. Alternative routes must be officially authorized.',
      'Verify qualification through official results, then follow the national registration and supervision requirements if you advance.',
    ],
    links: [
      {
        label: 'Official AAU qualification routes',
        url: 'https://www.aausports.org/track-and-field/how-to-qualify-aau-junior-olympic-games/',
      },
    ],
  },
  {
    id: 'usta',
    interest: 'Sports',
    title: 'USTA Junior Tennis Tournament Pathway',
    summary:
      'Explore junior tennis events from developmental competition toward higher-level and national events.',
    eligibility:
      'Age division, playing level, membership, residency, ranking, and individual-event entry rules apply. Closed events can restrict entry by location; national entry is not automatic.',
    steps: [
      'With a coach, decide whether a Junior Circuit or Level 7 event fits your experience. Read the official level guidance.',
      'Find a suitable tournament and check age division, residency restrictions, entry criteria, dates, fees, and match format.',
      'Compete and keep a reflection log. Progress according to readiness and results rather than skipping directly to an elite event.',
      'Review ranking and selection requirements for higher-level events as you improve. National entry is not automatic.',
    ],
    links: [
      {
        label: 'Official junior tournament structure and finder',
        url: 'https://www.usta.com/juniortournaments/',
      },
      {
        label: 'Official level guidance',
        url: 'https://customercare.usta.com/hc/en-us/articles/20567231948820-Tournament-Level-Guidance',
      },
    ],
  },
];

function outsideGrade(idea: Opportunity, grade: string) {
  if (grade === 'Other') return false;

  return (
    (idea.minGrade !== undefined && Number(grade) < idea.minGrade) ||
    (idea.maxGrade !== undefined && Number(grade) > idea.maxGrade)
  );
}

function Action({
  label,
  onPress,
  secondary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled }}
      style={[s.button, secondary && s.secondary, disabled && { opacity: 0.6 }]}
    >
      <Text style={[s.buttonText, secondary && { color: C.olive }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[s.chip, active && s.chipActive]}
    >
      <Text style={[s.chipText, active && { color: 'white' }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function Check({
  label,
  checked,
  onPress,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
}) {
  const value = useState(() => new Animated.Value(checked ? 1 : 0))[0];

  useEffect(() => {
    const animation = Animated.timing(value, {
      toValue: checked ? 1 : 0,
      duration: 320,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    });

    animation.start();

    return () => animation.stop();
  }, [checked, value]);

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={onPress}
      style={s.checkRow}
    >
      <Animated.View
        style={[
          s.box,
          {
            backgroundColor: value.interpolate({
              inputRange: [0, 1],
              outputRange: [C.paper, C.olive],
            }),
          },
        ]}
      >
        <View style={s.shortAnchor}>
          <Animated.View
            style={[
              s.stroke,
              {
                width: value.interpolate({
                  inputRange: [0, 0.4, 1],
                  outputRange: [0, 8, 8],
                  extrapolate: 'clamp',
                }),
              },
            ]}
          />
        </View>

        <View style={s.longAnchor}>
          <Animated.View
            style={[
              s.stroke,
              {
                width: value.interpolate({
                  inputRange: [0, 0.4, 1],
                  outputRange: [0, 0, 15],
                  extrapolate: 'clamp',
                }),
              },
            ]}
          />
        </View>
      </Animated.View>

      <Text style={[s.text, s.flex]}>{label}</Text>
    </Pressable>
  );
}

export default function App() {
  const [stage, setStage] = useState<Stage>('splash');
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [completedOnboarding, setCompletedOnboarding] = useState(false);
  const saveQueue = useRef(Promise.resolve());
  const [tab, setTab] = useState<Tab>('Home');

  const [name, setName] = useState('');
  const [grade, setGrade] = useState('Other');
  const [college, setCollege] = useState('');
  const [interests, setInterests] = useState<string[]>([]);

  const [personalEmail, setPersonalEmail] = useState('');
  const [schoolEmail, setSchoolEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [contactError, setContactError] = useState('');
  const contactBeforeEdit = useRef({ personalEmail: '', schoolEmail: '', phone: '' });

  const [liked, setLiked] = useState<string[]>([]);
  const [seen, setSeen] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);

  const [scope, setScope] = useState<Scope>('For you');
  const [ideaCategory, setIdeaCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [includeOutsideGrade, setIncludeOutsideGrade] = useState(true);
  const [stepsDone, setStepsDone] = useState<string[]>([]);

  const [entries, setEntries] = useState<Entry[]>([]);
  const [category, setCategory] = useState<Category>('Clubs joined');
  const [entryTitle, setEntryTitle] = useState('');
  const [entryDetails, setEntryDetails] = useState('');
  const [entryShared, setEntryShared] = useState(false);
  const [entryError, setEntryError] = useState('');
  const [entryFilter, setEntryFilter] = useState<Category | 'All'>('All');

  const [tasksDone, setTasksDone] = useState<string[]>([]);
  const [panel, setPanel] = useState<Panel>(null);
  const [linkError, setLinkError] = useState('');
  const [guidance, setGuidance] = useState<'activities' | 'college'>('activities');
  const [mentorDraft, setMentorDraft] = useState('');
  const [mentorText, setMentorText] = useState('');
  const [mentorSaved, setMentorSaved] = useState(false);
  const [mentorCode, setMentorCode] = useState('');
  const [sharingAdvice, setSharingAdvice] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [shareError, setShareError] = useState('');
  const [advice, setAdvice] = useState<MentorAdvice[]>([]);
  const [adviceChecked, setAdviceChecked] = useState(false);
  const showExamples = showDemo || (adviceChecked && advice.length === 0);
  const [loadingAdvice, setLoadingAdvice] = useState(!showDemo && adviceEndpoint !== null);
  const adviceRequestPending = useRef(false);
  const [adviceError, setAdviceError] = useState('');
  const [navWidth, setNavWidth] = useState(0);

  const nextEntryId = useRef(0);
  const [splashOpacity] = useState(() => new Animated.Value(1));
  const [introOpacity] = useState(() => new Animated.Value(0));
  const [navPosition] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('tasle:profile:v1').then(raw => {
      if (!active || !raw) return;
      const data = JSON.parse(raw);
      if (typeof data.name === 'string') setName(data.name);
      if (typeof data.grade === 'string') setGrade(data.grade);
      if (typeof data.college === 'string') setCollege(data.college);
      if (Array.isArray(data.interests)) setInterests(data.interests);
      if (typeof data.personalEmail === 'string') setPersonalEmail(data.personalEmail);
      if (typeof data.schoolEmail === 'string') setSchoolEmail(data.schoolEmail);
      if (typeof data.phone === 'string') setPhone(data.phone);
      if (Array.isArray(data.liked)) setLiked(data.liked);
      if (Array.isArray(data.seen)) setSeen(data.seen);
      if (Array.isArray(data.saved)) setSaved(data.saved);
      if (Array.isArray(data.stepsDone)) setStepsDone(data.stepsDone);
      if (Array.isArray(data.entries)) {
        setEntries(data.entries);
        nextEntryId.current = data.entries.reduce((max: number, entry: Entry) => {
          const match = /^entry-(\d+)$/.exec(entry.id);
          return match ? Math.max(max, Number(match[1])) : max;
        }, 0);
      }
      if (Array.isArray(data.tasksDone)) setTasksDone(data.tasksDone);
      if (typeof data.mentorDraft === 'string') setMentorDraft(data.mentorDraft);
      setCompletedOnboarding(data.completedOnboarding === true);
    }).catch(() => {
      if (active) setStorageError(true);
    }).finally(() => {
      if (active) setHydrated(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!hydrated || storageError || (completedOnboarding && stage === 'contact')) return;
    const data = JSON.stringify({ name, grade, college, interests, personalEmail,
      schoolEmail, phone, liked, seen, saved, stepsDone, entries, tasksDone, mentorDraft,
      completedOnboarding });
    saveQueue.current = saveQueue.current.then(() =>
      AsyncStorage.setItem('tasle:profile:v1', data),
    ).catch(() => { setStorageError(true); });
  }, [hydrated, storageError, name, grade, college, interests, personalEmail,
    schoolEmail, phone, liked, seen, saved, stepsDone, entries, tasksDone, mentorDraft, completedOnboarding, stage]);

  useEffect(() => {
    if (!hydrated || stage !== 'splash') return;
    const timer = setTimeout(() => {
      Animated.timing(splashOpacity, {
        toValue: 0,
        duration: 500,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (!finished) return;

        setStage(completedOnboarding ? 'app' : 'intro');

        Animated.timing(introOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }).start();
      });
    }, completedOnboarding ? 0 : 700);

    return () => {
      clearTimeout(timer);
      splashOpacity.stopAnimation();
    };
  }, [hydrated, splashOpacity, introOpacity, completedOnboarding, stage]);

  useEffect(() => {
    const animation = Animated.spring(navPosition, {
      toValue: TABS.indexOf(tab),
      damping: 20,
      stiffness: 180,
      mass: 0.8,
      useNativeDriver: Platform.OS !== 'web',
    });

    animation.start();

    return () => animation.stop();
  }, [tab, navPosition]);

  const toggle = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
  ) => {
    setter(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id],
    );
  };

  const displayName = name.trim() || 'Student';

  const gradeLabel =
    grade === 'Other' ? 'Exploring your own path' : `Grade ${grade}`;

  const activeStudent =
    panel && (panel.kind === 'story' || panel.kind === 'student')
      ? STUDENTS.find(person => person.id === panel.id)
      : undefined;

  const activeIdea =
    panel?.kind === 'pathway'
      ? IDEAS.find(idea => idea.id === panel.id)
      : undefined;

  const nextStep = activeIdea
    ? activeIdea.steps.findIndex(
        (_, index) => !stepsDone.includes(`${activeIdea.id}:${index}`),
      )
    : -1;

  const publicEntries = entries.filter(entry => entry.shared);

  const visibleEntries = entries.filter(
    entry => entryFilter === 'All' || entry.category === entryFilter,
  );

  const query = search.trim().toLowerCase();

  const results = IDEAS.filter(idea => {
    if (
      scope === 'For you' &&
      interests.length &&
      !interests.includes(idea.interest)
    ) {
      return false;
    }

    if (scope === 'Saved' && !saved.includes(idea.id)) return false;

    if (ideaCategory !== 'All' && idea.interest !== ideaCategory) {
      return false;
    }

    if (!includeOutsideGrade && outsideGrade(idea, grade)) return false;

    return (
      !query ||
      [idea.title, idea.interest, idea.summary, idea.eligibility]
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  });

  const tasks = [
    {
      id: 'explore',
      label: `Explore one ${
        interests[0]?.toLowerCase() || 'new'
      } activity this week`,
    },
    {
      id: 'talk',
      label: 'Talk to a teacher or counselor about your interests',
    },
    {
      id: 'reflect',
      label: 'Write down something you learned or created',
    },
  ];

  const finishOnboarding = () => {
    const invalidEmail = [personalEmail, schoolEmail].some(
      email =>
        email.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()),
    );

    if (invalidEmail) {
      setContactError(
        'Enter a valid email address, or leave it blank for this demo.',
      );
      return;
    }

    setContactError('');
    setCompletedOnboarding(true);
    if (!completedOnboarding) setTab('Home');
    setStage('app');
  };

  const addEntry = () => {
    if (!entryTitle.trim()) {
      setEntryError('Add a title first.');
      return;
    }

    const id = `entry-${++nextEntryId.current}`;

    setEntries(current => [
      {
        id,
        category,
        title: entryTitle.trim(),
        details: entryDetails.trim(),
        shared: entryShared,
      },
      ...current,
    ]);

    setEntryTitle('');
    setEntryDetails('');
    setEntryShared(false);
    setEntryError('');
    setEntryFilter('All');
  };

  const openIdea = (id: string) => {
    setLinkError('');
    setPanel({ kind: 'pathway', id });
  };

  const openLink = async (url: string) => {
    try {
      setLinkError('');
      await Linking.openURL(url);
    } catch {
      setLinkError(
        `Could not open the page. Copy this address into a browser: ${url}`,
      );
    }
  };

  const saveNextAction = () => {
    if (!activeIdea || nextStep < 0) return;

    const id = `path-${activeIdea.id}-${nextStep}`;

    const entry: Entry = {
      id,
      category: 'Preparation',
      title: `${activeIdea.title} — Step ${nextStep + 1}`,
      details: `${activeIdea.steps[nextStep]}\n\n${activeIdea.links[0].url}`,
      shared: false,
    };

    setEntries(current =>
      current.some(item => item.id === id) ? current : [entry, ...current],
    );

    setEntryFilter('Preparation');
    setPanel(null);
    setTab('Notes');
  };

  const suggestedIdea = IDEAS.find(idea =>
    interests.includes(idea.interest) && !outsideGrade(idea, grade) &&
    idea.steps.some((_, index) => !stepsDone.includes(`${idea.id}:${index}`)),
  );

  const collegeNextStep = Number(grade) === 12
    ? 'Check admissions and financial aid deadlines on each school’s official website.'
    : Number(grade) === 11
      ? 'Build a shortlist and compare programs, costs, and application requirements.'
      : 'Explore subjects you enjoy and ask your counselor which courses you can take next.';

  const loadAdvice = useCallback(async () => {
    if (!adviceEndpoint) {
      setAdviceError('The advice server is unavailable in this build.');
      setAdviceChecked(true);
      return;
    }
    if (adviceRequestPending.current) return;
    adviceRequestPending.current = true;
    setLoadingAdvice(true);
    setAdviceError('');
    try {
      const response = await fetch(adviceEndpoint);
      if (!response.ok) throw new Error('Advice request failed');
      setAdvice(await response.json());
    } catch {
      setAdviceError('Could not load mentor advice. Try refreshing.');
    } finally {
      adviceRequestPending.current = false;
      setAdviceChecked(true);
      setLoadingAdvice(false);
    }
  }, []);

  useEffect(() => {
    if (showDemo || stage !== 'app' || tab !== 'Home') return;
    const timer = setTimeout(() => void loadAdvice(), 0);
    return () => clearTimeout(timer);
  }, [stage, tab, loadAdvice]);

  const openAdvice = () => {
    setPanel(showDemo ? { kind: 'advice' } : null);
    void loadAdvice();
  };

  const shareAdvice = async () => {
    const body = mentorText.trim();
    const code = mentorCode.trim();
    if (!adviceEndpoint || !body || !code || sharingAdvice) return;

    setSharingAdvice(true);
    setShareError('');
    setShareMessage('');
    try {
      const response = await fetch(adviceEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Mentor-Code': code },
        body: JSON.stringify({ body }),
      });
      if (!response.ok) {
        setShareError(response.status === 403
          ? 'That mentor access code did not match.'
          : 'Could not share your advice. Try again.');
        return;
      }
      setMentorDraft(current => current === body ? '' : current);
      setMentorText('');
      setMentorCode('');
      setMentorSaved(false);
      setShareMessage('Advice shared. Students can now read it in Mentor advice.');
    } catch {
      setShareError('Could not confirm sharing. Check Mentor advice before trying again.');
    } finally {
      setSharingAdvice(false);
    }
  };

  const adviceFeed = (
    <>
      <Action
        secondary
        label={loadingAdvice ? 'Loading advice…' : 'Refresh advice'}
        disabled={loadingAdvice}
        onPress={() => void loadAdvice()}
      />
      {!!adviceError && <Text accessibilityRole="alert" style={s.error}>{adviceError}</Text>}
      {!loadingAdvice && !adviceError && advice.length === 0 && (
        <Text style={s.muted}>Mentor advice will appear here when someone shares it.</Text>
      )}
      {advice.map(post => (
        <View key={post.id} style={s.card}>
          <Text style={s.note}>{new Date(post.createdAt).toLocaleDateString()}</Text>
          <Text style={s.text}>{post.body}</Text>
        </View>
      ))}
    </>
  );

  const portfolio = (items: Entry[]) =>
    CATEGORIES.map(group => {
      const matches = items.filter(entry => entry.category === group);

      if (!matches.length) return null;

      return (
        <View key={group}>
          <Text style={s.section}>{group}</Text>

          {matches.map(entry => (
            <View key={entry.id} style={s.card}>
              <Text style={s.cardTitle}>{entry.title}</Text>
              {!!entry.details && (
                <Text style={s.text}>{entry.details}</Text>
              )}
            </View>
          ))}
        </View>
      );
    });

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" />
      {storageError && <Text accessibilityRole="alert">Could not access saved data. Changes may not be saved; restart the app to try again.</Text>}

      {stage === 'splash' ? (
        <Animated.View
          style={[s.splash, { opacity: splashOpacity }]}
        >
          <Text style={s.welcomeBrand}>Welcome to Tasle</Text>
          <Text style={s.welcomeSub}>
            A thoughtful approach to your future.
          </Text>
        </Animated.View>
      ) : stage === 'intro' ? (
        <Animated.View
          style={[s.intro, { opacity: introOpacity }]}
        >
          <View style={s.introMain}>
            <Text style={s.eyebrow}>TASLE</Text>
            <Text style={s.introTitle}>Let&apos;s get started</Text>
            <Text style={s.introDescription}>
              Your journey is yours to shape. We&apos;ll help you explore what
              matters to you, one step at a time.
            </Text>
          </View>

          <View style={s.introFooter}>
            <Action
              label="Next"
              onPress={() => setStage('about')}
            />
          </View>
        </Animated.View>
      ) : (
        <KeyboardAvoidingView
          style={s.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={s.header}>
            <Text style={s.logo}>tasle.</Text>
            <Text style={s.small}>
              A thoughtful approach to your future.
            </Text>
          </View>

          {stage === 'about' ? (
            <ScrollView
              style={s.flex}
              contentContainerStyle={s.body}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={s.eyebrow}>{completedOnboarding ? 'YOUR PROFILE' : 'STEP 1 OF 2'}</Text>
              <Text style={s.title}>Let&apos;s get to know you</Text>
              <Text style={s.muted}>
                Your journey doesn&apos;t have to look like anyone else&apos;s.
              </Text>

              <Text style={s.label}>What should we call you?</Text>
              <TextInput
                accessibilityLabel="Your name"
                style={s.input}
                placeholder="Type here"
                placeholderTextColor={C.muted}
                value={name}
                onChangeText={setName}
              />

              <Text style={s.label}>What grade are you in?</Text>
              <View style={s.wrap}>
                {['8', '9', '10', '11', '12', 'Other'].map(item => (
                  <Chip
                    key={item}
                    label={item === 'Other' ? item : `${item}th`}
                    active={grade === item}
                    onPress={() => setGrade(item)}
                  />
                ))}
              </View>

              <Text style={s.label}>What interests you?</Text>
              <Text style={s.helper}>
                Starting points, not commitments. You can change these
                later.
              </Text>

              <View style={s.wrap}>
                {INTERESTS.map(item => (
                  <Chip
                    key={item}
                    label={item}
                    active={interests.includes(item)}
                    onPress={() => toggle(item, setInterests)}
                  />
                ))}
              </View>

              <Text style={s.label}>Dream college (optional)</Text>
              <TextInput
                accessibilityLabel="Dream college"
                style={s.input}
                placeholder="It's okay if you're undecided"
                placeholderTextColor={C.muted}
                value={college}
                onChangeText={setCollege}
              />

              <Action
                label={completedOnboarding ? 'Save profile' : 'Continue'}
                onPress={() => setStage(completedOnboarding ? 'app' : 'contact')}
              />
            </ScrollView>
          ) : stage === 'contact' ? (
            <ScrollView
              style={s.flex}
              contentContainerStyle={s.body}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={s.eyebrow}>{completedOnboarding ? 'YOUR PROFILE' : 'STEP 2 OF 2'}</Text>
              <Text style={s.title}>Your contact details</Text>
              <Text style={s.muted}>
                Optional for testing. Use example details or leave these
                blank.
              </Text>

              <Text style={s.label}>Personal email</Text>
              <TextInput
                accessibilityLabel="Personal email"
                style={s.input}
                placeholder="you@example.com"
                placeholderTextColor={C.muted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                value={personalEmail}
                onChangeText={setPersonalEmail}
              />

              <Text style={s.label}>School email</Text>
              <TextInput
                accessibilityLabel="School email"
                style={s.input}
                placeholder="student@school.edu"
                placeholderTextColor={C.muted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                value={schoolEmail}
                onChangeText={setSchoolEmail}
              />

              <Text style={s.label}>Phone number</Text>
              <TextInput
                accessibilityLabel="Phone number"
                style={s.input}
                placeholder="Optional phone number"
                placeholderTextColor={C.muted}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />

              {!!contactError && (
                <Text accessibilityRole="alert" style={s.error}>
                  {contactError}
                </Text>
              )}

              <Action label={completedOnboarding ? 'Save contact details' : 'Enter Tasle'} onPress={finishOnboarding} />
              <Action
                label="Back"
                secondary
                onPress={() => {
                  setContactError('');
                  if (completedOnboarding) {
                    const previous = contactBeforeEdit.current;
                    setPersonalEmail(previous.personalEmail);
                    setSchoolEmail(previous.schoolEmail);
                    setPhone(previous.phone);
                  }
                  setStage(completedOnboarding ? 'app' : 'about');
                }}
              />

              <Text style={s.note}>
                Contact details are optional and are stored on this device.
                They do not appear in your portfolio preview.
              </Text>
            </ScrollView>
          ) : (
            <>
              <ScrollView
                key={tab}
                style={s.flex}
                contentContainerStyle={s.body}
                keyboardShouldPersistTaps="handled"
              >
                {tab === 'Home' && (
                  <>
                    {!showDemo && <Text style={s.title}>Mentor advice</Text>}
                    <Action
                      secondary
                      label={mentorDraft ? 'Reopen mentor draft' : 'Draft mentor advice'}
                      onPress={() => {
                        setMentorText(mentorDraft);
                        setMentorSaved(false);
                        setMentorCode('');
                        setShareError('');
                        setShareMessage('');
                        setPanel({ kind: 'mentor' });
                      }}
                    />
                    {!showDemo && adviceFeed}
                  </>
                )}

                {showExamples && tab === 'Home' && (
                  <>
                    <Text style={s.section}>Example stories</Text>
                    <Text style={s.note}>
                      {showDemo
                        ? 'These stories and posts are fictional.'
                        : 'These fictional examples will stay here until you can connect with real mentor advice in Tasle.'}
                    </Text>

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={s.stories}
                    >
                      {STUDENTS.map(person => (
                        <Pressable
                          key={person.id}
                          accessibilityRole="button"
                          accessibilityLabel={`Open ${person.name}'s fictional story`}
                          style={s.storyItem}
                          onPress={() => {
                            setSeen(current =>
                              current.includes(person.id)
                                ? current
                                : [...current, person.id],
                            );
                            setPanel({ kind: 'story', id: person.id });
                          }}
                        >
                          <View
                            style={[
                              s.storyRing,
                              seen.includes(person.id) && {
                                borderColor: C.line,
                              },
                            ]}
                          >
                            <View
                              style={[
                                s.storyCircle,
                                { backgroundColor: person.color },
                              ]}
                            >
                              <Text style={s.avatarText}>
                                {person.name.charAt(0)}
                              </Text>
                            </View>
                          </View>

                          <Text style={s.small}>{person.name}</Text>
                          <Text style={s.tiny}>Example</Text>
                        </Pressable>
                      ))}
                    </ScrollView>

                    {showDemo && <Action label="Read mentor advice" onPress={openAdvice} />}

                    {POSTS.filter(post => showDemo || !post.owner).map(post => (
                      <View key={post.id} style={s.card}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={
                            post.owner
                              ? 'Open your profile'
                              : `View ${post.name}'s example portfolio`
                          }
                          style={s.row}
                          onPress={() =>
                            post.owner
                              ? setTab('Profile')
                              : setPanel({
                                  kind: 'student',
                                  id: post.id,
                                })
                          }
                        >
                          <View
                            style={[
                              s.avatar,
                              { backgroundColor: post.color },
                            ]}
                          >
                            <Text style={s.avatarText}>
                              {(post.owner ? displayName : post.name)
                                .charAt(0)
                                .toUpperCase()}
                            </Text>
                          </View>

                          <View style={s.flex}>
                            <Text style={s.cardTitle}>{post.name}</Text>
                            <Text style={s.small}>
                              {post.owner
                                ? 'Your demo post'
                                : `Grade ${post.grade}`}
                              {' · Fictional example'}
                            </Text>
                          </View>
                        </Pressable>

                        <View style={s.postArt}>
                          <Text style={s.eyebrow}>
                            {post.topic.toUpperCase()}
                          </Text>
                          <Text style={s.artTitle}>{post.story}</Text>
                          <Text style={s.small}>
                            A Tasle example story
                          </Text>
                        </View>

                        <Text style={s.text}>{post.text}</Text>

                        {showDemo && (
                          <View style={s.postFooter}>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={
                                liked.includes(post.id)
                                  ? 'Unlike post'
                                  : 'Like post'
                              }
                              accessibilityState={{
                                selected: liked.includes(post.id),
                              }}
                              onPress={() => toggle(post.id, setLiked)}
                              style={[
                                s.like,
                                liked.includes(post.id) && s.likeActive,
                              ]}
                            >
                              <Text style={s.text}>
                                {liked.includes(post.id)
                                  ? '♥ Liked'
                                  : '♡ Like'}
                              </Text>
                            </Pressable>

                            <Text style={[s.tiny, s.flex]}>
                              Encouragement, without comparison.
                            </Text>
                          </View>
                        )}
                      </View>
                    ))}
                  </>
                )}

                {tab === 'Ideas' && (
                  <>
                    <Text style={s.eyebrow}>
                      THE OPPORTUNITY CATALOG
                    </Text>
                    <Text style={s.title}>Find a path that fits.</Text>
                    <Text style={s.muted}>
                      Browse {IDEAS.length} competition and recognition
                      pathways. Compare your options, then open a
                      step-by-step plan.
                    </Text>

                    <Action
                      secondary
                      label="Get activity and college guidance"
                      onPress={() => setPanel({ kind: 'advisor' })}
                    />

                    <View style={s.scopeRow}>
                      {(['For you', 'Browse all', 'Saved'] as Scope[]).map(
                        item => (
                          <Pressable
                            key={item}
                            accessibilityRole="tab"
                            accessibilityState={{
                              selected: scope === item,
                            }}
                            style={[
                              s.scopeButton,
                              scope === item && s.scopeActive,
                            ]}
                            onPress={() => {
                              setScope(item);
                              setIdeaCategory('All');
                            }}
                          >
                            <Text
                              style={[
                                s.scopeText,
                                scope === item && { color: C.paper },
                              ]}
                            >
                              {item}
                            </Text>
                          </Pressable>
                        ),
                      )}
                    </View>

                    <TextInput
                      accessibilityLabel="Search opportunities"
                      style={s.input}
                      placeholder="Search competitions, subjects, or skills..."
                      placeholderTextColor={C.muted}
                      value={search}
                      onChangeText={setSearch}
                      autoCorrect={false}
                      returnKeyType="search"
                    />

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={s.filters}
                    >
                      <Chip
                        label="All interests"
                        active={ideaCategory === 'All'}
                        onPress={() => setIdeaCategory('All')}
                      />
                      {INTERESTS.map(item => (
                        <Chip
                          key={item}
                          label={item}
                          active={ideaCategory === item}
                          onPress={() => {
                            setIdeaCategory(item);
                            if (scope === 'For you') {
                              setScope('Browse all');
                            }
                          }}
                        />
                      ))}
                    </ScrollView>

                    <Check
                      checked={includeOutsideGrade}
                      label="Include pathways outside my grade range"
                      onPress={() =>
                        setIncludeOutsideGrade(current => !current)
                      }
                    />

                    <Text style={s.helper}>
                      {scope === 'For you'
                        ? interests.length
                          ? `Inspired by ${interests.join(', ')}.`
                          : 'Choose interests in your profile to personalize this view. Showing all interests for now.'
                        : scope === 'Saved'
                          ? 'Your saved shortlist.'
                          : 'Explore every interest, including ones you have not selected.'}
                    </Text>

                    {!!college.trim() && (
                      <View style={s.banner}>
                        <Text style={s.cardTitle}>
                          Your college goal: {college.trim()}
                        </Text>
                        <Text style={s.small}>
                          {collegeNextStep}
                        </Text>
                      </View>
                    )}

                    <Text
                      accessibilityLiveRegion="polite"
                      style={s.note}
                    >
                      {results.length} pathways found · Grade alone does
                      not establish eligibility.
                    </Text>

                    {!results.length && (
                      <View style={s.card}>
                        <Text style={s.cardTitle}>
                          No pathways in this view yet.
                        </Text>
                        <Text style={s.muted}>
                          Try another search or category, or save
                          opportunities while browsing.
                        </Text>
                        <Action
                          secondary
                          label="Browse every pathway"
                          onPress={() => {
                            setScope('Browse all');
                            setIdeaCategory('All');
                            setSearch('');
                            setIncludeOutsideGrade(true);
                          }}
                        />
                      </View>
                    )}

                    {INTERESTS.map(group => {
                      const matches = results.filter(
                        idea => idea.interest === group,
                      );

                      if (!matches.length) return null;

                      return (
                        <View key={group}>
                          <Text style={s.section}>{group}</Text>

                          {matches.map(idea => (
                            <View key={idea.id} style={s.card}>
                              <View style={s.row}>
                                <View style={s.flex}>
                                  <Text style={s.cardTitle}>
                                    {idea.title}
                                  </Text>
                                  <Text style={s.small}>
                                    {idea.id === 'congressional-award'
                                      ? 'Noncompetitive achievement program'
                                      : 'Competition or recognition pathway'}
                                  </Text>
                                </View>

                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel={
                                    saved.includes(idea.id)
                                      ? `Remove ${idea.title} from saved`
                                      : `Save ${idea.title}`
                                  }
                                  accessibilityState={{
                                    selected: saved.includes(idea.id),
                                  }}
                                  style={s.saveButton}
                                  onPress={() =>
                                    toggle(idea.id, setSaved)
                                  }
                                >
                                  <Text style={s.saveText}>
                                    {saved.includes(idea.id) ? '✓' : '+'}
                                  </Text>
                                </Pressable>
                              </View>

                              <Text style={s.text}>{idea.summary}</Text>
                              <Text style={s.badge}>
                                {outsideGrade(idea, grade)
                                  ? 'Outside your selected grade range · read the requirements'
                                  : 'Potential interest match · eligibility not confirmed'}
                              </Text>

                              {!!idea.timing && (
                                <Text style={s.note}>{idea.timing}</Text>
                              )}

                              <Action
                                label="View pathway & step-by-step plan →"
                                onPress={() => openIdea(idea.id)}
                              />
                            </View>
                          ))}
                        </View>
                      );
                    })}

                    <Text style={s.note}>
                      Curated catalog reviewed October 25, 2026. Official
                      pages provide current dates, local routes, costs,
                      and eligibility. Tasle does not track live
                      availability.
                    </Text>

                    <Action
                      secondary
                      label="Explore the grade-by-grade roadmap"
                      onPress={() => setPanel({ kind: 'roadmap' })}
                    />
                  </>
                )}

                {tab === 'Notes' && (
                  <>
                    <Text style={s.eyebrow}>YOUR JOURNEY</Text>
                    <Text style={s.title}>Keep your progress.</Text>
                    <Text style={s.muted}>
                      Clubs, competitions, wins, and everything you are
                      learning.
                    </Text>

                    <View style={s.card}>
                      <Text style={s.cardTitle}>
                        Small steps this week
                      </Text>
                      {tasks.map(task => (
                        <Check
                          key={task.id}
                          label={task.label}
                          checked={tasksDone.includes(task.id)}
                          onPress={() => toggle(task.id, setTasksDone)}
                        />
                      ))}
                    </View>

                    <Text style={s.section}>Add to your journal</Text>
                    <Text style={s.helper}>
                      Big organizations and small school clubs both belong
                      here. For a competition, include the event, date,
                      your result, and what you learned.
                    </Text>

                    <View style={s.wrap}>
                      {CATEGORIES.map(item => (
                        <Chip
                          key={item}
                          label={item}
                          active={category === item}
                          onPress={() => setCategory(item)}
                        />
                      ))}
                    </View>

                    <Text style={s.label}>Title</Text>
                    <TextInput
                      accessibilityLabel="Entry title"
                      style={s.input}
                      placeholder="For example: Started a school chess club"
                      placeholderTextColor={C.muted}
                      value={entryTitle}
                      onChangeText={setEntryTitle}
                    />

                    <Text style={s.label}>Details</Text>
                    <TextInput
                      accessibilityLabel="Entry details"
                      style={[s.input, s.multiline]}
                      multiline
                      placeholder="Your role, dates, result, or what you learned..."
                      placeholderTextColor={C.muted}
                      value={entryDetails}
                      onChangeText={setEntryDetails}
                    />

                    <Check
                      checked={entryShared}
                      label="Include this entry in my public portfolio preview"
                      onPress={() =>
                        setEntryShared(current => !current)
                      }
                    />

                    <Text style={s.note}>
                      Unchecked entries stay private. This demo&apos;s public
                      preview is only visible on this device.
                    </Text>

                    {!!entryError && (
                      <Text accessibilityRole="alert" style={s.error}>
                        {entryError}
                      </Text>
                    )}

                    <Action label="Add entry" onPress={addEntry} />

                    <Text style={s.section}>Your entries</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={s.filters}
                    >
                      <Chip
                        label="All"
                        active={entryFilter === 'All'}
                        onPress={() => setEntryFilter('All')}
                      />
                      {CATEGORIES.map(item => (
                        <Chip
                          key={item}
                          label={item}
                          active={entryFilter === item}
                          onPress={() => setEntryFilter(item)}
                        />
                      ))}
                    </ScrollView>

                    {!visibleEntries.length && (
                      <View style={s.banner}>
                        <Text style={s.muted}>
                          No entries here yet. Your small steps belong
                          here, too.
                        </Text>
                      </View>
                    )}

                    {visibleEntries.map(entry => (
                      <View key={entry.id} style={s.card}>
                        <Text style={s.eyebrow}>
                          {entry.category.toUpperCase()}
                        </Text>
                        <Text style={s.cardTitle}>{entry.title}</Text>
                        {!!entry.details && (
                          <Text style={s.text}>{entry.details}</Text>
                        )}
                        <Text style={s.note}>
                          {entry.shared
                            ? 'Included in portfolio preview'
                            : 'Private journal entry'}
                        </Text>

                        <Action
                          secondary
                          label={
                            entry.shared
                              ? 'Make private'
                              : 'Include in portfolio'
                          }
                          onPress={() =>
                            setEntries(current =>
                              current.map(item =>
                                item.id === entry.id
                                  ? { ...item, shared: !item.shared }
                                  : item,
                              ),
                            )
                          }
                        />

                        <Pressable
                          accessibilityRole="button"
                          style={s.removeButton}
                          onPress={() =>
                            setEntries(current =>
                              current.filter(
                                item => item.id !== entry.id,
                              ),
                            )
                          }
                        >
                          <Text style={s.small}>Remove entry</Text>
                        </Pressable>
                      </View>
                    ))}
                  </>
                )}

                {tab === 'Profile' && (
                  <>
                    <Text style={s.eyebrow}>YOUR SPACE</Text>
                    <Text style={s.title}>{displayName}</Text>
                    <Text style={s.muted}>{gradeLabel}</Text>

                    <View style={s.hero}>
                      <Text style={s.heroLabel}>
                        A PORTFOLIO THAT GROWS WITH YOU
                      </Text>
                      <Text style={s.heroTitle}>Your own path.</Text>
                      <Text style={s.heroText}>
                        {interests.join(' · ') ||
                          'Still exploring your interests'}
                      </Text>
                      {!!college.trim() && (
                        <Text style={s.heroText}>
                          Dream college: {college.trim()}
                        </Text>
                      )}
                    </View>

                    <Action
                      label="View public portfolio preview"
                      onPress={() => setPanel({ kind: 'preview' })}
                    />
                    <Text style={s.note}>
                      Contact details and private notes never appear in
                      the preview. Real accounts and online sharing are
                      not connected yet.
                    </Text>

                    {portfolio(publicEntries)}

                    {!publicEntries.length && (
                      <View style={s.card}>
                        <Text style={s.muted}>
                          Add entries in Notes and choose which ones to
                          include here.
                        </Text>
                      </View>
                    )}

                    {showDemo && (
                      <>
                        <Text style={s.section}>Private author view</Text>
                        <View style={s.card}>
                          <Text style={s.cardTitle}>
                            Your fictional practice post
                          </Text>
                          <Text style={s.text}>
                            {3 + (liked.includes('own-demo') ? 1 : 0)} likes
                          </Text>
                          <Text style={s.note}>
                            Only the author view displays this demo total.
                            Other authors&apos; totals remain hidden.
                          </Text>
                        </View>
                      </>
                    )}

                    <Text style={s.section}>Saved pathways</Text>

                    {!saved.length && (
                      <Text style={s.muted}>
                        Save an opportunity from Ideas to keep it here.
                      </Text>
                    )}

                    {IDEAS.filter(idea => saved.includes(idea.id)).map(
                      idea => (
                        <View key={idea.id} style={s.card}>
                          <Text style={s.cardTitle}>{idea.title}</Text>
                          <Text style={s.text}>{idea.summary}</Text>
                          <Action
                            label="Continue pathway"
                            onPress={() => openIdea(idea.id)}
                          />
                          <Action
                            secondary
                            label="Remove from saved"
                            onPress={() => toggle(idea.id, setSaved)}
                          />
                        </View>
                      ),
                    )}

                    <Action
                      secondary
                      label="Edit my details and interests"
                      onPress={() => setStage('about')}
                    />

                    <Action
                      secondary
                      label="Edit contact details"
                      onPress={() => {
                        contactBeforeEdit.current = { personalEmail, schoolEmail, phone };
                        setStage('contact');
                      }}
                    />

                    <Text style={s.note}>
                      Your profile, notes, and progress are saved on this device.
                    </Text>
                  </>
                )}
              </ScrollView>

              <View style={s.navOuter}>
                <View
                  style={s.nav}
                  onLayout={event =>
                    setNavWidth(event.nativeEvent.layout.width)
                  }
                >
                  {navWidth > 0 && (
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        s.navPill,
                        {
                          width: (navWidth - 12) / 4,
                          transform: [
                            {
                              translateX: navPosition.interpolate({
                                inputRange: [0, 3],
                                outputRange: [
                                  0,
                                  ((navWidth - 12) / 4) * 3,
                                ],
                              }),
                            },
                          ],
                        },
                      ]}
                    />
                  )}

                  {TABS.map((item, index) => (
                    <Pressable
                      key={item}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: tab === item }}
                      onPress={() => setTab(item)}
                      style={s.navItem}
                    >
                      <Text
                        style={[
                          s.navIcon,
                          tab === item && s.activeText,
                        ]}
                      >
                        {ICONS[index]}
                      </Text>
                      <Text
                        style={[
                          s.navText,
                          tab === item && s.activeText,
                        ]}
                      >
                        {item}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </>
          )}
        </KeyboardAvoidingView>
      )}

      <Modal
        visible={panel !== null}
        animationType="slide"
        onRequestClose={() => setPanel(null)}
      >
        <SafeAreaView style={s.root}>
          <KeyboardAvoidingView
            style={s.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={s.modalHeader}>
              <Text style={s.logo}>tasle.</Text>
              <Pressable
                accessibilityRole="button"
                style={s.close}
                onPress={() => setPanel(null)}
              >
                <Text style={s.text}>Close ×</Text>
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={s.body}
              keyboardShouldPersistTaps="handled"
            >
              {activeStudent && panel?.kind === 'story' && (
                <>
                  <Text style={s.eyebrow}>
                    FICTIONAL EXAMPLE STORY
                  </Text>
                  <View
                    style={[
                      s.storyArt,
                      { backgroundColor: activeStudent.color },
                    ]}
                  >
                    <Text style={s.storyInitial}>
                      {activeStudent.name.charAt(0)}
                    </Text>
                    <Text style={s.title}>{activeStudent.story}</Text>
                    <Text style={s.text}>{activeStudent.text}</Text>
                  </View>

                  <Text style={s.section}>
                    {activeStudent.name} · Grade {activeStudent.grade}
                  </Text>
                  <Action
                    label="View example portfolio"
                    onPress={() =>
                      setPanel({
                        kind: 'student',
                        id: activeStudent.id,
                      })
                    }
                  />
                </>
              )}

              {activeStudent && panel?.kind === 'student' && (
                <>
                  <Text style={s.eyebrow}>
                    FICTIONAL STUDENT PORTFOLIO
                  </Text>
                  <Text style={s.title}>{activeStudent.name}</Text>
                  <Text style={s.muted}>
                    Grade {activeStudent.grade} · {activeStudent.topic}
                  </Text>

                  {activeStudent.portfolio.map(item => (
                    <View key={item} style={s.card}>
                      <Text style={s.text}>{item}</Text>
                    </View>
                  ))}

                  <Text style={s.note}>
                    These names and achievements are invented examples.
                  </Text>
                </>
              )}

              {panel?.kind === 'preview' && (
                <>
                  <Text style={s.eyebrow}>
                    PUBLIC PORTFOLIO PREVIEW
                  </Text>
                  <Text style={s.title}>{displayName}</Text>
                  <Text style={s.muted}>{gradeLabel}</Text>
                  <Text style={s.text}>
                    {interests.join(' · ') || 'Still exploring'}
                  </Text>

                  {portfolio(publicEntries)}

                  {!publicEntries.length && (
                    <Text style={s.note}>
                      Choose entries from Notes to build your portfolio.
                    </Text>
                  )}

                  <Text style={s.note}>
                    Local preview only. Nothing has been published online.
                  </Text>
                </>
              )}

              {panel?.kind === 'roadmap' && (
                <>
                  <Text style={s.title}>Your roadmap</Text>
                  <Text style={s.muted}>
                    Ideas, not requirements. Explore at your own pace.
                  </Text>

                  {ROADMAP.map(([year, text]) => (
                    <View key={year} style={s.card}>
                      <Text style={s.cardTitle}>{year}</Text>
                      <Text style={s.text}>{text}</Text>
                    </View>
                  ))}
                </>
              )}

              {panel?.kind === 'advisor' && (
                <>
                  <Text style={s.title}>Tasle Advisor</Text>
                  <View style={s.wrap}>
                    <Chip label="Activities" active={guidance === 'activities'} onPress={() => setGuidance('activities')} />
                    <Chip label="College planning" active={guidance === 'college'} onPress={() => setGuidance('college')} />
                  </View>
                  <View style={s.card}>
                    {guidance === 'college' ? (
                      <>
                        <Text style={s.cardTitle}>{college.trim() || 'Explore your options'}</Text>
                        <Text style={s.text}>{collegeNextStep}</Text>
                        {!!college.trim() && (
                          <Text style={s.text}>
                            Look up {college.trim()}’s programs, costs, and aid on its official website.
                          </Text>
                        )}
                      </>
                    ) : suggestedIdea ? (
                      <>
                        <Text style={s.cardTitle}>{suggestedIdea.title}</Text>
                        <Text style={s.text}>{suggestedIdea.eligibility}</Text>
                        <Action label="Open pathway" onPress={() => openIdea(suggestedIdea.id)} />
                      </>
                    ) : (
                      <>
                        <Text style={s.text}>
                          Browse pathways by interest and check the eligibility for anything you’d like to try.
                        </Text>
                        <Action label="Browse activities" onPress={() => {
                          setScope('Browse all');
                          setIdeaCategory('All');
                          setSearch('');
                          setPanel(null);
                          setTab('Ideas');
                        }} />
                      </>
                    )}
                  </View>
                </>
              )}

              {showDemo && panel?.kind === 'advice' && (
                <>
                  <Text style={s.title}>Mentor advice</Text>
                  {adviceFeed}
                </>
              )}

              {panel?.kind === 'mentor' && (
                <>
                  <Text style={s.title}>Draft mentor advice</Text>
                  <Text style={s.muted}>
                    Share a lesson you learned and one practical step a student can try.
                    Your draft is stored on this device. Leave out names and contact details.
                  </Text>
                  <TextInput
                    accessibilityLabel="Mentor advice"
                    style={[s.input, s.multiline]}
                    multiline
                    maxLength={1200}
                    placeholder="What would you tell a student getting started?"
                    placeholderTextColor={C.muted}
                    value={mentorText}
                    editable={!sharingAdvice}
                    onChangeText={value => {
                      setMentorText(value);
                      setMentorSaved(false);
                      setShareMessage('');
                    }}
                  />
                  <Action secondary disabled={sharingAdvice} label="Keep draft" onPress={() => {
                    setMentorDraft(mentorText.trim());
                    setMentorSaved(true);
                  }} />
                  {mentorSaved && (
                    <Text accessibilityLiveRegion="polite" style={s.note}>
                      {storageError ? 'Draft kept for this session.' : mentorText.trim() ? 'Draft kept.' : 'Draft cleared.'}
                    </Text>
                  )}
                  <Text style={s.label}>Mentor access code</Text>
                  <TextInput
                    accessibilityLabel="Mentor access code"
                    style={s.input}
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!sharingAdvice}
                    value={mentorCode}
                    onChangeText={setMentorCode}
                  />
                  <Text style={s.note}>Sharing makes this advice visible to students using this Tasle server.</Text>
                  <Action
                    label={sharingAdvice ? 'Sharing…' : 'Share with students'}
                    disabled={!adviceEndpoint || !mentorCode.trim() || !mentorText.trim() || sharingAdvice}
                    onPress={() => void shareAdvice()}
                  />
                  {!!shareError && <Text accessibilityRole="alert" style={s.error}>{shareError}</Text>}
                  {!!shareMessage && (
                    <>
                      <Text accessibilityLiveRegion="polite" style={s.note}>{shareMessage}</Text>
                      <Action secondary label="Read mentor advice" onPress={openAdvice} />
                    </>
                  )}
                </>
              )}

              {activeIdea && (
                <>
                  <Text style={s.eyebrow}>
                    {activeIdea.interest.toUpperCase()}
                    {' · OPPORTUNITY PATHWAY'}
                  </Text>
                  <Text style={s.title}>{activeIdea.title}</Text>
                  <Text style={s.muted}>{activeIdea.summary}</Text>

                  <View style={s.banner}>
                    <Text style={s.cardTitle}>Check your fit first</Text>
                    <Text style={s.text}>{activeIdea.eligibility}</Text>

                    {outsideGrade(activeIdea, grade) && (
                      <Text style={s.error}>
                        Your selected grade is outside this pathway&apos;s
                        stated grade range. Browsing or completing this
                        checklist does not establish eligibility.
                      </Text>
                    )}

                    <Text style={s.note}>
                      Confirm age, residence, entry route, costs, and
                      current dates with the organizer.
                    </Text>
                  </View>

                  {!!activeIdea.timing && (
                    <View style={s.banner}>
                      <Text style={s.cardTitle}>Entry-window note</Text>
                      <Text style={s.text}>{activeIdea.timing}</Text>
                    </View>
                  )}

                  <View style={s.nextCard}>
                    <Text style={s.cardTitle}>
                      {nextStep < 0
                        ? 'Checklist completed'
                        : `Your next action · Step ${nextStep + 1}`}
                    </Text>
                    <Text style={s.text}>
                      {nextStep < 0
                        ? 'Reflect on what you learned and record your actual results. This checklist does not register you or confirm qualification.'
                        : activeIdea.steps[nextStep]}
                    </Text>
                  </View>

                  <Text style={s.section}>Your step-by-step plan</Text>

                  {activeIdea.steps.map((step, index) => (
                    <View
                      key={`${activeIdea.id}:${index}`}
                      style={s.card}
                    >
                      <Text style={s.eyebrow}>STEP {index + 1}</Text>
                      <Check
                        label={step}
                        checked={stepsDone.includes(
                          `${activeIdea.id}:${index}`,
                        )}
                        onPress={() =>
                          toggle(
                            `${activeIdea.id}:${index}`,
                            setStepsDone,
                          )
                        }
                      />
                    </View>
                  ))}

                  {nextStep >= 0 && (
                    <Action
                      label="Save my next action to private Notes"
                      onPress={saveNextAction}
                    />
                  )}

                  <Action
                    secondary
                    label={
                      saved.includes(activeIdea.id)
                        ? 'Saved · tap to remove'
                        : 'Save this pathway'
                    }
                    onPress={() => toggle(activeIdea.id, setSaved)}
                  />

                  <Text style={s.section}>Official resources</Text>

                  {activeIdea.links.map(link => (
                    <View key={link.url} style={s.card}>
                      <Action
                        secondary
                        label={`${link.label} ↗`}
                        onPress={() => {
                          void openLink(link.url);
                        }}
                      />
                      <Text selectable style={s.note}>
                        {link.url}
                      </Text>
                    </View>
                  ))}

                  {!!linkError && (
                    <Text accessibilityRole="alert" style={s.error}>
                      {linkError}
                    </Text>
                  )}

                  <Text style={s.note}>
                    This is Tasle&apos;s suggested preparation plan. Official
                    organizer rules take priority. Dates and requirements
                    can change. Nothing is submitted by the app, and
                    progress is saved on this device.
                  </Text>
                </>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
  },
  flex: {
    flex: 1,
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  welcomeBrand: {
    fontSize: 35,
    fontWeight: '700',
    color: '#3F4B36',
    textAlign: 'center',
  },
  welcomeSub: {
    fontSize: 15,
    color: C.muted,
    marginTop: 15,
    textAlign: 'center',
  },
  intro: {
    flex: 1,
    paddingHorizontal: 28,
    paddingBottom: 30,
  },
  introMain: {
    flex: 1,
    justifyContent: 'center',
  },
  introTitle: {
    fontSize: 37,
    fontWeight: '700',
    color: C.ink,
    marginBottom: 16,
  },
  introDescription: {
    fontSize: 17,
    lineHeight: 27,
    color: C.muted,
    maxWidth: 320,
  },
  introFooter: {
    alignItems: 'flex-end',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop:
      Platform.OS === 'android' ? StatusBar.currentHeight || 12 : 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    backgroundColor: C.paper,
  },
  logo: {
    fontSize: 30,
    fontWeight: '700',
    color: C.olive,
  },
  body: {
    padding: 22,
    paddingBottom: 36,
  },
  title: {
    fontSize: 29,
    fontWeight: '700',
    color: C.ink,
    marginBottom: 9,
  },
  eyebrow: {
    fontSize: 10,
    letterSpacing: 1.7,
    fontWeight: '700',
    color: C.olive,
    marginBottom: 10,
  },
  muted: {
    color: C.muted,
    fontSize: 15,
    lineHeight: 23,
  },
  text: {
    color: C.ink,
    fontSize: 15,
    lineHeight: 23,
  },
  small: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  tiny: {
    color: C.muted,
    fontSize: 10,
    lineHeight: 16,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: C.ink,
    marginTop: 23,
    marginBottom: 10,
  },
  helper: {
    fontSize: 13,
    color: C.muted,
    lineHeight: 20,
    marginBottom: 10,
  },
  note: {
    fontSize: 12,
    color: C.muted,
    lineHeight: 19,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D9D2C5',
    borderRadius: 15,
    backgroundColor: C.paper,
    padding: 14,
    fontSize: 16,
    color: C.ink,
  },
  multiline: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.paper,
  },
  chipActive: {
    backgroundColor: C.olive,
    borderColor: C.olive,
  },
  chipText: {
    color: C.ink,
    fontSize: 13,
  },
  button: {
    borderRadius: 15,
    backgroundColor: C.olive,
    paddingVertical: 15,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  secondary: {
    backgroundColor: C.tan,
  },
  card: {
    backgroundColor: C.paper,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 21,
    padding: 18,
    marginTop: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: C.ink,
    marginBottom: 5,
  },
  section: {
    fontSize: 20,
    fontWeight: '700',
    color: C.ink,
    marginTop: 26,
    marginBottom: 10,
  },
  banner: {
    backgroundColor: C.tan,
    borderRadius: 17,
    padding: 15,
    marginTop: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stories: {
    paddingVertical: 23,
    gap: 18,
  },
  storyItem: {
    alignItems: 'center',
    width: 74,
    gap: 4,
  },
  storyRing: {
    width: 72,
    height: 72,
    padding: 4,
    borderWidth: 2,
    borderColor: C.olive,
    borderRadius: 36,
  },
  storyCircle: {
    flex: 1,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: C.ink,
    fontSize: 24,
    fontWeight: '600',
  },
  postArt: {
    backgroundColor: C.tan,
    padding: 24,
    borderRadius: 16,
    minHeight: 160,
    justifyContent: 'center',
    marginVertical: 16,
  },
  artTitle: {
    color: C.ink,
    fontSize: 28,
    fontWeight: '600',
    marginBottom: 12,
  },
  postFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 17,
  },
  like: {
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 25,
  },
  likeActive: {
    backgroundColor: '#E9EDDF',
    borderColor: '#D6DEC7',
  },
  hero: {
    backgroundColor: C.olive,
    borderRadius: 23,
    padding: 24,
    marginTop: 21,
  },
  heroLabel: {
    color: C.line,
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '700',
  },
  heroTitle: {
    color: 'white',
    fontSize: 29,
    fontWeight: '600',
    marginTop: 9,
  },
  heroText: {
    color: 'white',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  box: {
    width: 28,
    height: 28,
    borderWidth: 2,
    borderColor: C.olive,
    borderRadius: 5,
  },
  shortAnchor: {
    position: 'absolute',
    left: 4,
    top: 11.5,
    width: 8,
    height: 3,
    transform: [{ rotate: '45deg' }],
  },
  longAnchor: {
    position: 'absolute',
    left: 8,
    top: 9,
    width: 15,
    height: 3,
    transform: [{ rotate: '-45deg' }],
  },
  stroke: {
    height: 3,
    borderRadius: 2,
    backgroundColor: C.paper,
  },
  error: {
    color: '#9C3D2B',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 12,
  },
  filters: {
    gap: 8,
    paddingTop: 14,
    paddingBottom: 5,
  },
  removeButton: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  scopeRow: {
    flexDirection: 'row',
    gap: 5,
    padding: 5,
    borderRadius: 19,
    backgroundColor: C.tan,
    marginTop: 22,
    marginBottom: 14,
  },
  scopeButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 15,
  },
  scopeActive: {
    backgroundColor: C.olive,
  },
  scopeText: {
    color: C.ink,
    fontWeight: '600',
    fontSize: 13,
  },
  saveButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.tan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontSize: 22,
    color: C.olive,
    fontWeight: '600',
  },
  badge: {
    color: C.olive,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
    marginTop: 12,
  },
  nextCard: {
    backgroundColor: '#E9EDDF',
    borderRadius: 17,
    padding: 18,
    marginTop: 16,
  },
  navOuter: {
    backgroundColor: C.bg,
    paddingHorizontal: 16,
    paddingBottom: 10,
    paddingTop: 7,
  },
  nav: {
    flexDirection: 'row',
    backgroundColor: C.paper,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 27,
    padding: 6,
    shadowColor: '#3F4B36',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  navPill: {
    position: 'absolute',
    left: 6,
    top: 6,
    bottom: 6,
    backgroundColor: '#E7EBDE',
    borderRadius: 21,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    minHeight: 55,
  },
  navIcon: {
    fontSize: 24,
    color: C.muted,
  },
  navText: {
    fontSize: 11,
    color: C.muted,
    fontWeight: '600',
    marginTop: 3,
  },
  activeText: {
    color: C.olive,
    fontWeight: '800',
  },
  modalHeader: {
    paddingHorizontal: 22,
    paddingTop:
      Platform.OS === 'android' ? StatusBar.currentHeight || 12 : 8,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  close: {
    padding: 12,
  },
  storyArt: {
    borderRadius: 24,
    padding: 26,
    minHeight: 360,
    justifyContent: 'center',
  },
  storyInitial: {
    fontSize: 70,
    color: C.olive,
    marginBottom: 26,
  },
});