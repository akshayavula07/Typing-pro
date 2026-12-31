import dotenv from 'dotenv';
dotenv.config();

import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { DEFAULT_CERT_TIERS } from '../src/config';
import { todayDateStr } from '../src/utils/typingStats';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Typing Pro database...');

  // 1. Administrator creation is explicitly opt-in; catalog seeding never creates a login.
  if (process.argv.includes('--create-admin')) {
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || '';
    const adminName = (process.env.ADMIN_NAME || 'Typing Pro Administrator').trim();
    if (!adminEmail || adminPassword.length < 12) {
      throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) before creating an administrator.');
    }
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {},
      create: { email: adminEmail, username: 'admin', fullName: adminName, passwordHash, role: 'ADMIN', emailVerified: true, bio: 'Platform Administrator & Creator of Typing Pro.' },
    });
  }

  // 2. Seed Beginner-to-Pro Roadmap Levels 1–10
  const roadmapLevels = [
    {
      level: 1,
      title: 'Keyboard Introduction',
      subtitle: 'Posture & Home Row Anchors',
      description: 'Learn proper hand placement using the tactile F and J ridges and master the home row keys.',
      requiredLessons: 0,
      requiredWpm: 0,
      requiredAccuracy: 0,
      badgeColor: '#64748b',
    },
    {
      level: 2,
      title: 'Alphabet Mastery',
      subtitle: 'Complete A–Z, Numbers & Symbols',
      description: 'Build effortless muscle memory for lowercase, uppercase, top row, bottom row, numbers, and punctuation.',
      requiredLessons: 2,
      requiredWpm: 10,
      requiredAccuracy: 80,
      badgeColor: '#4e75be',
    },
    {
      level: 3,
      title: 'Basic Word Typing',
      subtitle: 'Smooth Letter Transitions',
      description: 'Move from single keys to two-, three-, and four-letter English words with steady rhythm.',
      requiredLessons: 4,
      requiredWpm: 18,
      requiredAccuracy: 85,
      badgeColor: '#2d53a1',
    },
    {
      level: 4,
      title: 'Sentence Typing',
      subtitle: 'Flow, Spaces & Capitalization',
      description: 'Practice full sentences combining shift keys, commas, periods, and natural word spacing.',
      requiredLessons: 6,
      requiredWpm: 25,
      requiredAccuracy: 88,
      badgeColor: '#4f46e5',
    },
    {
      level: 5,
      title: 'Paragraph Typing',
      subtitle: 'Sustained Focus & Reading Ahead',
      description: 'Type multi-sentence stories and articles while maintaining comfortable posture and accuracy.',
      requiredLessons: 8,
      requiredWpm: 32,
      requiredAccuracy: 90,
      badgeColor: '#6d28d9',
    },
    {
      level: 6,
      title: 'Speed Development',
      subtitle: 'Breaking the 40 WPM Barrier',
      description: 'Eliminate finger hesitation and increase burst speed across timed drills and word games.',
      requiredLessons: 10,
      requiredWpm: 40,
      requiredAccuracy: 91,
      badgeColor: '#7c3aed',
    },
    {
      level: 7,
      title: 'Accuracy Mastery',
      subtitle: 'Zero-Backtrack Precision',
      description: 'Train high precision with complex vocabulary and punctuation to surpass 95% accuracy.',
      requiredLessons: 12,
      requiredWpm: 50,
      requiredAccuracy: 94,
      badgeColor: '#8b5cf6',
    },
    {
      level: 8,
      title: 'Advanced Typing',
      subtitle: 'Complex Prose & Technical Syntax',
      description: 'Conquer long multi-syllable words, brackets, operators, and programming code snippets.',
      requiredLessons: 14,
      requiredWpm: 60,
      requiredAccuracy: 95,
      badgeColor: '#0284c7',
    },
    {
      level: 9,
      title: 'Professional Typing',
      subtitle: 'Executive & Business Velocity',
      description: 'Draft crisp business emails, reports, and technical specs at high professional speeds.',
      requiredLessons: 16,
      requiredWpm: 75,
      requiredAccuracy: 96,
      badgeColor: '#d4a843',
    },
    {
      level: 10,
      title: 'Typing Expert',
      subtitle: 'Elite Speed & Diamond Certification',
      description: 'Maintain blistering pace with near-flawless accuracy across long-form endurance challenges.',
      requiredLessons: 18,
      requiredWpm: 90,
      requiredAccuracy: 97,
      badgeColor: '#a78bfa',
    },
  ];

  for (const lvl of roadmapLevels) {
    await prisma.roadmapLevel.upsert({
      where: { level: lvl.level },
      update: {},
      create: lvl,
    });
  }

  // 3. Seed Structured Typing Lessons
  const lessons = [
    // ALPHABET
    {
      slug: 'alpha-home-row',
      category: 'ALPHABET',
      subcategory: 'home-row',
      difficulty: 'BEGINNER',
      levelNumber: 1,
      title: 'Home Row Foundation (ASDF JKL;)',
      description: 'Rest your left fingers on A S D F and right fingers on J K L ; — anchor index fingers on F and J.',
      content: 'asdf jkl; asdf jkl; fjdk slaf ghjk dad fad lad sad ask fall flask glad half dash lash jade',
      focusKeys: 'asdfjkl;',
      targetWpm: 15,
      targetAccuracy: 90,
      orderIndex: 1,
    },
    {
      slug: 'alpha-home-row-gh',
      category: 'ALPHABET',
      subcategory: 'home-row',
      difficulty: 'BEGINNER',
      levelNumber: 1,
      title: 'Home Row Reach (G & H Keys)',
      description: 'Extend your index fingers inward to G and H, returning cleanly to F and J after every press.',
      content: 'fgf jhj fgf jhj gash hash dash flash glad hall half jag lag slag flag shall glass',
      focusKeys: 'fghj',
      targetWpm: 18,
      targetAccuracy: 90,
      orderIndex: 2,
    },
    {
      slug: 'alpha-top-row',
      category: 'ALPHABET',
      subcategory: 'top-row',
      difficulty: 'BEGINNER',
      levelNumber: 2,
      title: 'Top Row Keys (QWERTY UIOP)',
      description: 'Practice upward finger reaches from the home row to Q W E R T and Y U I O P.',
      content: 'qwert yuiop qwert yuiop were your type quit port tier wire pure trip write power quiet poetry',
      focusKeys: 'qwertyuiop',
      targetWpm: 18,
      targetAccuracy: 88,
      orderIndex: 3,
    },
    {
      slug: 'alpha-bottom-row',
      category: 'ALPHABET',
      subcategory: 'bottom-row',
      difficulty: 'BEGINNER',
      levelNumber: 2,
      title: 'Bottom Row Keys (ZXCV BNM)',
      description: 'Develop comfortable downward reaches to Z X C V B N M while keeping your palms lifted.',
      content: 'zxcv bnm, zxcv bnm. zoom cave vibe name mind comb next zero calm bank menu move',
      focusKeys: 'zxcvbnm',
      targetWpm: 18,
      targetAccuracy: 88,
      orderIndex: 4,
    },
    {
      slug: 'alpha-lowercase-az',
      category: 'ALPHABET',
      subcategory: 'lowercase',
      difficulty: 'BEGINNER',
      levelNumber: 2,
      title: 'Full Alphabet A–Z (Lowercase)',
      description: 'Cycle smoothly through all 26 lowercase letters using proper finger assignments.',
      content: 'abcdefghijklmnopqrstuvwxyz zyxwvutsrqponmlkjihgfedcba the quick brown fox jumps over the lazy dog',
      focusKeys: 'abcdefghijklmnopqrstuvwxyz',
      targetWpm: 20,
      targetAccuracy: 90,
      orderIndex: 5,
    },
    {
      slug: 'alpha-uppercase-az',
      category: 'ALPHABET',
      subcategory: 'uppercase',
      difficulty: 'BEGINNER',
      levelNumber: 2,
      title: 'Full Alphabet A–Z (Uppercase & Shift)',
      description: 'Use the opposite hand Shift key for every capital letter to keep typing fluid.',
      content: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ Alpha Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliet Kilo Lima',
      focusKeys: 'Shift',
      targetWpm: 18,
      targetAccuracy: 90,
      orderIndex: 6,
    },
    {
      slug: 'alpha-numbers',
      category: 'ALPHABET',
      subcategory: 'numbers',
      difficulty: 'INTERMEDIATE',
      levelNumber: 2,
      title: 'Number Row (0–9)',
      description: 'Build confident top-row reaches to digits 0 through 9 without glancing down.',
      content: '12345 67890 1029 3847 5601 2026 1998 4500 7812 9340 15 30 60 120 180 300 600',
      focusKeys: '1234567890',
      targetWpm: 20,
      targetAccuracy: 90,
      orderIndex: 7,
    },
    {
      slug: 'alpha-symbols',
      category: 'PUNCTUATION',
      subcategory: 'symbols',
      difficulty: 'INTERMEDIATE',
      levelNumber: 3,
      title: 'Special Characters & Punctuation',
      description: 'Master common punctuation, brackets, currency signs, and code symbols.',
      content: '! @ # $ % ^ & * ( ) - _ = + [ ] { } ; : , . / ? user@typing.io $49.99 (100% ready!)',
      focusKeys: '!@#$%^&*()',
      targetWpm: 18,
      targetAccuracy: 88,
      orderIndex: 8,
    },

    // WORDS
    {
      slug: 'word-beginner-short',
      category: 'WORD',
      subcategory: 'beginner',
      difficulty: 'BEGINNER',
      levelNumber: 3,
      title: 'Beginner Words (2–3 Letters)',
      description: 'Build steady word-level rhythm using crisp two- and three-letter words.',
      content: 'am an as at be by do go he hi if in is it me my no of on or so to up us we act add age air all and ant any ape arc arm art ask bag bar bat bed big bit box boy bus cat cup day dog dry ear eat egg end eye fan far fit fly fox fun gas get got hat hot ice ink jam joy key kid kit lab law leg lip log low man map mat net new nod not nut oak oat odd off oil old one out owl own pan pen pet pie pin pit pot rag ran rat red run sad sat saw sea see set sit six sky son sun tap tea ten tie tip top toy try two use van war way web wet win yes yet zip zoo',
      focusKeys: '',
      targetWpm: 25,
      targetAccuracy: 92,
      orderIndex: 9,
    },
    {
      slug: 'word-intermediate-common',
      category: 'WORD',
      subcategory: 'intermediate',
      difficulty: 'INTERMEDIATE',
      levelNumber: 4,
      title: 'Intermediate Common English Words',
      description: 'Fluid practice across the most frequently used everyday English vocabulary.',
      content: 'about above after again against almost along always among around become before behind believe between build called change clear close coming could country course create decide develop during early enough every example family feel find first follow friend great group hand happy happen heart help high home house however idea important include increase interest keep kind know large last learn leave life light little live long look love make many mean might minute modern money morning most move much music name near never next night number often open order other over part people person place plan play point power present problem public question quick quiet reach read really reason right room school seem sense serve several short should show since small social sound speak stand start state still story study system table take tell thank think through time together toward turn under until very voice walk want water where which while white whole word work world would write young',
      focusKeys: '',
      targetWpm: 38,
      targetAccuracy: 93,
      orderIndex: 10,
    },
    {
      slug: 'word-advanced-complex',
      category: 'WORD',
      subcategory: 'advanced',
      difficulty: 'ADVANCED',
      levelNumber: 7,
      title: 'Advanced Long & Complex Words',
      description: 'Challenge finger agility and accuracy on sophisticated multi-syllable words.',
      content: 'accomplishment accountability acknowledging architecture authentication breathtaking calibration championship collaborative comprehension configuration conscientious consistency contemplation correspondence determination differentiation documentation efficiency entrepreneurship extraordinary flexibility fundamental harmonization implementation improvement infrastructure innovation institutionalize interpretation justification knowledgeability longitudinal magnificent manifestation methodology optimization orchestration organizational perseverance philosophical precision predictability prioritization professionalism proficiency pronunciation questionnaire recommendation reliability resilience responsibility revolutionize sophistication standardization sustainability synchronization transformation transparency understanding universality visualization',
      focusKeys: '',
      targetWpm: 50,
      targetAccuracy: 95,
      orderIndex: 11,
    },
    {
      slug: 'word-professional-tech',
      category: 'WORD',
      subcategory: 'professional',
      difficulty: 'PROFESSIONAL',
      levelNumber: 8,
      title: 'Professional Tech & Business Vocabulary',
      description: 'Sharpen career typing fluency across modern software, finance, and operations terms.',
      content: 'algorithm analytics api-gateway asynchronous benchmark blockchain bandwidth compliance containerization cryptography dashboard database deployment encryption endpoint enterprise scalability fibonacci firewall framework governance heuristic immutable indexing integration kubernetes latency load-balancer microservice middleware monetization observability orchestration pagination pipeline polymorphic postgresql quarterly refactoring regression repository resilience schema scalability serialization shareholder stakeholder telemetry throughput tokenization transaction typescript validation virtualization webhook workflow',
      focusKeys: '-_',
      targetWpm: 58,
      targetAccuracy: 95,
      orderIndex: 12,
    },

    // SENTENCES
    {
      slug: 'sentence-simple',
      category: 'SENTENCE',
      subcategory: 'simple',
      difficulty: 'BEGINNER',
      levelNumber: 4,
      title: 'Simple English Sentences',
      description: 'Combine words into clean sentences with proper capitalization and ending punctuation.',
      content: 'Practice makes typing feel calm and easy. Keep your eyes on the screen while you type. Rest your fingers lightly on the home row keys. Good posture helps you stay focused longer. Accuracy builds lasting speed over time. Take a short breath before each new line. Every small lesson moves you closer to mastery.',
      focusKeys: '.Shift',
      targetWpm: 30,
      targetAccuracy: 92,
      orderIndex: 13,
    },
    {
      slug: 'sentence-complex',
      category: 'SENTENCE',
      subcategory: 'complex',
      difficulty: 'INTERMEDIATE',
      levelNumber: 5,
      title: 'Complex Sentences & Punctuation',
      description: 'Navigate clauses, semicolons, quotes, dashes, and varied sentence rhythm.',
      content: 'Although speed often grabs attention first, seasoned typists know that accuracy—paired with steady rhythm—is the true foundation of performance. "Slow down to speed up," they advise; when your fingers learn exact paths, errors disappear naturally. Whether drafting proposals, debugging code, or writing essays, deliberate practice yields compounding returns!',
      focusKeys: '",;—!',
      targetWpm: 42,
      targetAccuracy: 94,
      orderIndex: 14,
    },
    {
      slug: 'sentence-punctuation-drill',
      category: 'PUNCTUATION',
      subcategory: 'punctuation-caps',
      difficulty: 'INTERMEDIATE',
      levelNumber: 6,
      title: 'Punctuation & Capitalization Drill',
      description: 'Strengthen Shift coordination alongside apostrophes, colons, parentheses, and question marks.',
      content: "Wait—did Dr. Patel confirm Tuesday's agenda (3:30 PM)? Yes! She noted three priorities: Budget Review, Q4 Roadmap, and Client Onboarding. Remember, \"Details aren't small when they shape trust.\" Please verify Item #42 before sending the invoice to billing@acme-corp.com; thank you!",
      focusKeys: '?:()"\'',
      targetWpm: 38,
      targetAccuracy: 93,
      orderIndex: 15,
    },

    // PARAGRAPHS & STORIES
    {
      slug: 'paragraph-story-focus',
      category: 'PARAGRAPH',
      subcategory: 'story',
      difficulty: 'INTERMEDIATE',
      levelNumber: 5,
      title: 'Short Story: The Quiet Workshop',
      description: 'Build endurance by typing a flowing narrative while keeping your eyes a word ahead.',
      content: 'Every morning before the city woke, Maya unlocked her quiet wooden workshop at the corner of Elm Street. Sunlight spilled softly across polished oak tables, catching dust motes suspended in the cool air. She brewed a single cup of jasmine tea, opened her leather notebook, and laid her hands across the mechanical keyboard. Each keystroke sounded like steady rainfall against a skylight—rhythmic, purposeful, and completely unhurried. By noon she had finished three chapters, proving once again that quiet consistency outperforms frantic haste.',
      focusKeys: '',
      targetWpm: 45,
      targetAccuracy: 94,
      orderIndex: 16,
    },
    {
      slug: 'paragraph-article-science',
      category: 'PARAGRAPH',
      subcategory: 'article',
      difficulty: 'ADVANCED',
      levelNumber: 6,
      title: 'Article: Muscle Memory & Deliberate Practice',
      description: 'Practice sustained typing speed on an informative non-fiction article passage.',
      content: 'Cognitive scientists describe touch typing as a classic example of procedural automation. During early stages, learners consciously locate each letter, engaging visual attention and slowing thought flow. With structured repetition, the cerebellum encodes motor sequences linking common letter combinations—like "th", "ing", and "tion"—into single effortless motions. Once these neural pathways mature, your conscious mind is freed to focus entirely on ideas, clarity, and creative problem solving rather than individual keys.',
      focusKeys: '',
      targetWpm: 55,
      targetAccuracy: 95,
      orderIndex: 17,
    },

    // PROGRAMMING CODE
    {
      slug: 'code-typescript-api',
      category: 'CODE',
      subcategory: 'typescript',
      difficulty: 'ADVANCED',
      levelNumber: 8,
      title: 'Programming Code: TypeScript & React',
      description: 'Type real-world TypeScript functions, generics, braces, arrows, and JSX syntax.',
      content: 'export async function fetchScore(userId: string): Promise<number> {\n  const res = await fetch(`/api/users/${userId}/score`);\n  if (!res.ok) throw new Error(`HTTP ${res.status}`);\n  const data = (await res.json()) as { bestWpm: number };\n  return Math.round(data.bestWpm * 10) / 10;\n}',
      focusKeys: '{}[]()<>;:=`',
      targetWpm: 45,
      targetAccuracy: 95,
      orderIndex: 18,
    },
    {
      slug: 'code-python-algo',
      category: 'CODE',
      subcategory: 'python',
      difficulty: 'ADVANCED',
      levelNumber: 9,
      title: 'Programming Code: Python Algorithm',
      description: 'Sharpen symbol transitions with Python comprehensions, colons, and dictionary logic.',
      content: 'def calculate_accuracy(target: str, typed: str) -> float:\n    if not typed:\n        return 0.0\n    matches = sum(1 for a, b in zip(target, typed) if a == b)\n    return round((matches / max(len(typed), 1)) * 100.0, 2)',
      focusKeys: '_():[]->',
      targetWpm: 48,
      targetAccuracy: 95,
      orderIndex: 19,
    },

    // BUSINESS EMAIL
    {
      slug: 'email-professional-update',
      category: 'EMAIL',
      subcategory: 'business',
      difficulty: 'PROFESSIONAL',
      levelNumber: 9,
      title: 'Business Email: Project Status Update',
      description: 'Type a polished executive email complete with greeting, structured bullets, and sign-off.',
      content: 'Subject: Q4 Product Launch Readiness Update\n\nHi Team,\n\nI am pleased to share that our beta rollout is on schedule for Friday, November 14th. QA completed 98% of regression checks, and page load latency dropped by 34% after caching optimization. Please review the final release checklist before 4:00 PM tomorrow.\n\nBest regards,\nAlex Morgan',
      focusKeys: ':,-%@',
      targetWpm: 60,
      targetAccuracy: 96,
      orderIndex: 20,
    },
    {
      slug: 'email-expert-endurance',
      category: 'PARAGRAPH',
      subcategory: 'expert',
      difficulty: 'PROFESSIONAL',
      levelNumber: 10,
      title: 'Expert Endurance: Precision Under Pressure',
      description: 'Level 10 mastery drill combining brisk prose, numbers, and disciplined punctuation.',
      content: 'Excellence is never an accident; it is the visible result of high intention, sincere effort, intelligent direction, and skillful execution. Across 365 days of focused 15-minute sessions, even a 25 WPM beginner can transform into a confident 90+ WPM professional achieving 98% accuracy. Stay relaxed, keep your wrists neutral, trust your training, and let every clean keystroke compound into lasting mastery.',
      focusKeys: '',
      targetWpm: 80,
      targetAccuracy: 97,
      orderIndex: 21,
    },
  ];

  for (const lesson of lessons) {
    await prisma.lesson.upsert({
      where: { slug: lesson.slug },
      update: {},
      create: lesson,
    });
  }

  // 4. Seed Game Configurations
  const games = [
    {
      slug: 'word-rain',
      name: 'Word Rain',
      description: 'Type falling words swiftly before they hit the baseline. Chain hits for score multipliers!',
      icon: 'CloudRain',
      difficultiesJson: JSON.stringify(['easy', 'medium', 'hard']),
      orderIndex: 1,
    },
    {
      slug: 'typing-racer',
      name: 'Typing Racer',
      description: 'Accelerate your cyber-racer down the track by typing words smoothly against rival AI cars.',
      icon: 'Car',
      difficultiesJson: JSON.stringify(['easy', 'medium', 'hard']),
      orderIndex: 2,
    },
    {
      slug: 'word-shooter',
      name: 'Word Shooter',
      description: 'Lock on to incoming target drones and fire laser bursts by completing each displayed word.',
      icon: 'Crosshair',
      difficultiesJson: JSON.stringify(['easy', 'medium', 'hard']),
      orderIndex: 3,
    },
    {
      slug: 'speed-challenge',
      name: 'Speed Challenge',
      description: 'Race the clock to type as many accurate words as possible before time runs out.',
      icon: 'Zap',
      difficultiesJson: JSON.stringify(['easy', 'medium', 'hard']),
      orderIndex: 4,
    },
    {
      slug: 'alphabet-challenge',
      name: 'Alphabet Challenge',
      description: 'Spot and strike random letters instantaneously to train pure keyboard reflex speed.',
      icon: 'Type',
      difficultiesJson: JSON.stringify(['easy', 'medium', 'hard']),
      orderIndex: 5,
    },
    {
      slug: 'word-puzzle',
      name: 'Word Puzzle',
      description: 'Identify and fill in the missing letters to complete each vocabulary challenge accurately.',
      icon: 'Puzzle',
      difficultiesJson: JSON.stringify(['easy', 'medium', 'hard']),
      orderIndex: 6,
    },
    {
      slug: 'word-survival',
      name: 'Word Survival',
      description: 'Survive escalating waves before the countdown drains. Hit 10-word streaks to restore lives!',
      icon: 'Shield',
      difficultiesJson: JSON.stringify(['easy', 'medium', 'hard']),
      orderIndex: 8,
    },
    {
      slug: 'multiplayer-race',
      name: 'Multiplayer Typing Race',
      description: 'Create or join a live Socket.IO room and race real players head-to-head in real time.',
      icon: 'Users',
      difficultiesJson: JSON.stringify(['easy', 'medium', 'hard']),
      orderIndex: 7,
    },
  ];

  for (const game of games) {
    await prisma.gameConfig.upsert({
      where: { slug: game.slug },
      update: {},
      create: game,
    });
  }

  // 5. Seed Achievements
  const achievements = [
    { code: 'first-lesson', title: 'First Steps', description: 'Complete your first typing lesson.', icon: 'BookOpen', category: 'LESSONS', xpReward: 50, threshold: 1 },
    { code: 'lesson-5', title: 'Dedicated Learner', description: 'Complete 5 structured lessons.', icon: 'GraduationCap', category: 'LESSONS', xpReward: 120, threshold: 5 },
    { code: 'lesson-15', title: 'Curriculum Champion', description: 'Complete 15 structured lessons.', icon: 'Award', category: 'LESSONS', xpReward: 300, threshold: 15 },
    { code: 'speed-30', title: 'Warm-Up Pace', description: 'Reach 30 WPM in a typing test.', icon: 'Gauge', category: 'SPEED', xpReward: 75, threshold: 30 },
    { code: 'speed-50', title: 'Cruising Speed', description: 'Reach 50 WPM in a typing test.', icon: 'Zap', category: 'SPEED', xpReward: 150, threshold: 50 },
    { code: 'speed-75', title: 'Velocity Pro', description: 'Reach 75 WPM in a typing test.', icon: 'Flame', category: 'SPEED', xpReward: 250, threshold: 75 },
    { code: 'speed-100', title: 'Centurion Typist', description: 'Break the 100 WPM barrier!', icon: 'Crown', category: 'SPEED', xpReward: 500, threshold: 100 },
    { code: 'acc-95', title: 'Sharp Shooter', description: 'Achieve 95% or higher accuracy.', icon: 'Target', category: 'ACCURACY', xpReward: 100, threshold: 95 },
    { code: 'acc-99', title: 'Perfectionist', description: 'Achieve 99% or higher accuracy.', icon: 'Sparkles', category: 'ACCURACY', xpReward: 300, threshold: 99 },
    { code: 'streak-3', title: '3-Day Streak', description: 'Practice 3 consecutive days.', icon: 'CalendarCheck', category: 'STREAK', xpReward: 100, threshold: 3 },
    { code: 'streak-7', title: 'Weekly Warrior', description: 'Practice 7 consecutive days.', icon: 'Flame', category: 'STREAK', xpReward: 250, threshold: 7 },
    { code: 'streak-30', title: 'Unstoppable Habit', description: 'Maintain a 30-day practice streak.', icon: 'Trophy', category: 'STREAK', xpReward: 1000, threshold: 30 },
    { code: 'gamer-1', title: 'Arcade Challenger', description: 'Play and finish your first typing game.', icon: 'Gamepad2', category: 'GAMES', xpReward: 50, threshold: 1 },
    { code: 'gamer-10', title: 'Game Enthusiast', description: 'Complete 10 typing game rounds.', icon: 'Joystick', category: 'GAMES', xpReward: 200, threshold: 10 },
    { code: 'cert-1', title: 'Certified Typist', description: 'Earn your first Typing Pro certificate.', icon: 'ShieldCheck', category: 'CERTIFICATION', xpReward: 400, threshold: 1 },
  ];

  for (const ach of achievements) {
    await prisma.achievement.upsert({
      where: { code: ach.code },
      update: {},
      create: ach,
    });
  }

  // 6. Seed Today's Daily Challenge
  const today = todayDateStr();
  await prisma.dailyChallenge.upsert({
    where: { dateStr: today },
    update: {},
    create: {
      dateStr: today,
      title: 'Precision Sprint Challenge',
      description: 'Type this passage cleanly at 40+ WPM with 94%+ accuracy to earn bonus XP.',
      category: 'SPEED',
      targetWpm: 40,
      targetAccuracy: 94,
      content: 'Focus beats haste every single time. When your eyes glide ahead to the upcoming word and your shoulders stay relaxed, clean keystrokes flow naturally across the keyboard.',
      xpReward: 120,
    },
  });

  // 7. Seed Site Settings (FAQs, cert tiers, about, contact)
  const settings = [
    { key: 'cert_tiers', valueJson: JSON.stringify(DEFAULT_CERT_TIERS) },
    {
      key: 'announcement',
      valueJson: JSON.stringify({
        enabled: true,
        text: 'Welcome to Typing Pro – Build speed, accuracy, and earn verifiable skill certificates.',
      }),
    },
    {
      key: 'faqs',
      valueJson: JSON.stringify([
        {
          q: 'How is WPM calculated on Typing Pro?',
          a: 'We use the international standard where 5 characters (including spaces and punctuation) equal 1 word. Gross WPM = (Total Characters ÷ 5) ÷ Minutes. Net WPM = (Correct Characters ÷ 5) ÷ Minutes. Accuracy = (Correct Keystrokes ÷ Total Keystrokes) × 100.',
        },
        {
          q: 'Can absolute beginners start from scratch?',
          a: 'Yes! Start with Level 1 (Keyboard Introduction) and our interactive Alphabet Practice featuring color-coded virtual keyboard guidance and finger placement diagrams for both hands.',
        },
        {
          q: 'Are Typing Pro certificates verifiable by employers?',
          a: 'Yes. Every earned PDF certificate carries a unique Certificate ID and scannable QR code linked to our public verification page. Certificates are clearly identified as Typing Pro platform-issued skill assessments, not externally accredited qualifications.',
        },
        {
          q: 'How does the anti-cheating system protect certification tests?',
          a: 'Official certification sessions disable copy/paste, randomize passages server-side, monitor tab switching and focus loss, analyze keystroke timing variance for bot patterns, and recalculate scores exclusively on the server.',
        },
        {
          q: 'Is my progress saved automatically?',
          a: 'Yes. When logged in, every completed lesson, timed test, game score, weak-key pattern, streak, and achievement is saved automatically to the database.',
        },
        {
          q: 'Do you support keyboard layouts other than QWERTY?',
          a: 'Yes! You can switch between QWERTY, Dvorak, Colemak, and AZERTY layouts anytime from your settings or the practice studio.',
        },
      ]),
    },
  ];

  for (const s of settings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  console.log('Catalog initialization complete.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
