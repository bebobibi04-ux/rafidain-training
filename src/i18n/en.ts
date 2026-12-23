/** Every text in the app. A new language is a copy of this file with the same keys. */
export const en = {
  appName: 'Rafidain Training',
  tabs: { today: 'Today', library: 'Library', progress: 'Progress', more: 'More' },
  empty: {
    today: 'Your next session will show up here.',
    progress: 'Levels and trends come in step 6.'
  },
  library: {
    tabs: { exercise: 'Exercises', session: 'Sessions', plan: 'Plans' },
    search: 'Search',
    clear: 'Clear the search',
    filters: (n: number) => (n ? `Filters (${n})` : 'Filters'),
    reset: 'Reset',
    found: {
      exercise: (n: number) => (n === 1 ? '1 exercise' : `${n} exercises`),
      session: (n: number) => (n === 1 ? '1 session' : `${n} sessions`),
      plan: (n: number) => (n === 1 ? '1 plan' : `${n} plans`)
    },
    nothing: 'Nothing matches. Try fewer filters or another word.',
    filter: {
      skill: 'Skill',
      place: 'Place',
      rating: 'Rating',
      level: 'Level',
      foot: 'Foot',
      type: 'Type',
      verified: 'Checked against the video',
      theme: 'Theme',
      length: 'Length'
    } as Record<string, string>,
    back: 'Back',
    notFound: 'This is not in the library.'
  },
  suggest: {
    title: 'What do you want to train?',
    open: 'Find by skill',
    where: 'Where are you today?',
    pick: 'Pick one or more skills.',
    sessions: 'Sessions',
    noSessions: 'No finished session trains this here.',
    exercises: 'Best exercises',
    noExercises: 'No exercise rated A or B trains this here. There may be some rated C in the library.',
    share: (percent: number) => `${percent} % on this`
  },
  place: { turf: 'Pitch', wall: 'Tunnel', both: 'Pitch or tunnel', mixed: 'Pitch and tunnel' },
  needsWall: 'Needs a wall',
  level: { 1: 'Basic', 2: 'Medium', 3: 'Hard' },
  foot: {
    both_separate: 'Left and right',
    left_only: 'Only left',
    any: 'Either foot',
    none: 'Foot does not matter'
  },
  exerciseType: { technique: 'Technique', warmup: 'Warm-up' },
  verified: { yes: 'Checked', no: 'Not checked' },
  sessionLength: { short: 'Up to 20 min', middle: '21 to 35 min', long: 'Over 35 min' },
  weeks: (n: number) => (n === 1 ? '1 week' : `${n} weeks`),
  minutes: (n: number) => `${n} min`,
  exercise: {
    rating: { A: 'Rated A', B: 'Rated B', C: 'Rated C' },
    basedOn: {
      speech: 'Based on what is said in the clip',
      onscreen_text: 'Based on the text in the clip',
      description: 'Based on the description of the clip'
    } as Record<string, string>,
    notChecked: 'Not checked yet. Claude wrote the steps from the clip. Try it and see if they match the video.',
    checked: (date: string) => `You checked it against the video ${date}.`,
    check: 'The steps match the video',
    uncheck: 'Undo',
    steps: 'Steps',
    coaching: 'Think about',
    mistakes: 'Common mistakes',
    easier: 'Easier',
    harder: 'Harder',
    onItsOwn: 'On its own',
    counting: 'How it counts',
    why: 'Why this rating',
    trains: 'Trains',
    also: (skills: string) => `also ${skills}`,
    finishing: 'Finishing',
    equipment: 'You need',
    missing: (what: string) => `Not written yet: ${what}.`,
    usedIn: 'Sessions with this exercise',
    noVideo: 'There is no video.'
  },
  dose: {
    sets: (n: number) => (n === 1 ? '1 set' : `${n} sets`),
    reps: (n: number) => `${n} reps`,
    seconds: (n: number) => `${n} s`,
    each: (sets: string, what: string) => `${sets} of ${what}`,
    rest: (n: number) => `${n} s rest`,
    perFoot: (left: number | null, right: number | null) =>
      !right ? `${left} left in total` : !left ? `${right} right in total` : `${left} left and ${right} right in total`,
    none: 'No set amount'
  },
  setFoot: { left: 'left', right: 'right', both: 'both', free: 'free' },
  setPlan: (feet: string) => `Feet: ${feet}`,
  measure: {
    clean_of: 'Count the clean reps',
    hits_of: 'Count the hits',
    max_in_row: 'Count the most in a row',
    time: 'Measure the time',
    none: 'Nothing to count',
    target: { left: (n: number) => `${n} left`, right: (n: number) => `${n} right`, total: (n: number) => `${n}` },
    outOf: (what: string, targets: string) => `${what}, out of ${targets}`
  },
  equipment: {
    balls: (n: number) => (n === 1 ? '1 ball' : `${n} balls`),
    cones: (n: number) => (n === 1 ? '1 cone' : `${n} cones`),
    wall: 'a wall',
    nothing: 'nothing'
  },
  session: {
    setup: 'Set-up',
    blocks: 'The session',
    why: 'Why',
    score: 'Count',
    short: (minutes: number) => `Short version, ${minutes} min`,
    warmUp: (minutes: number) => `Warm-up, ${minutes} min`,
    about: 'About this draft'
  },
  plan: {
    goal: 'Goal',
    measurable: 'How you know',
    test: 'Test',
    rule: 'When to go on',
    week: (n: number) => `Week ${n}`,
    must: 'Must',
    bonus: 'Bonus',
    missing: 'What this plan can not give you'
  },
  update: { ready: 'A new version is ready.', button: 'Update' },
  account: {
    title: 'Account',
    notConnected: 'The database is not connected.',
    email: 'Email',
    password: 'Password',
    signIn: 'Sign in',
    signingIn: 'Signing in',
    signOut: 'Sign out',
    signedIn: 'Signed in on this device.',
    failed: (why: string) => `Could not sign in: ${why}`
  },
  sync: {
    waiting: (n: number) => (n === 1 ? '1 change waiting to be sent' : `${n} changes waiting to be sent`),
    allSent: 'Everything is sent',
    offline: 'No network',
    lastSynced: (time: string) => `Last synced ${time}`,
    never: 'Not synced yet',
    failed: (why: string) => `Sync failed: ${why}`
  },
  content: {
    title: 'Content',
    counts: { exercise: 'Exercises', session: 'Sessions', plan: 'Plans', skill: 'Skills' },
    published: (date: string) => `Library from ${date}`,
    loading: 'The library is being loaded.'
  },
  backup: {
    title: 'Backup',
    why: 'A backup is one file with everything in the app. Save it somewhere other than on this phone.',
    export: 'Export everything',
    exported: 'The file is in your downloads.',
    last: (date: string) => `Last export ${date}`,
    never: 'Never exported',
    due: 'It is time for a new backup. It takes ten seconds.',
    open: 'Open the backup page',
    import: 'Import a backup',
    from: (date: string) => `Backup from ${date}`,
    problems: {
      notJson: 'This file can not be read. Nothing was changed.',
      notBackup: 'This is not a backup from Rafidain Training. Nothing was changed.',
      tooNew: 'This backup was made by a newer version of the app. Update the app first.',
      damaged: 'Something in this file is damaged. Nothing was changed.'
    },
    merge: 'Merge',
    mergeHint: (added: number, changed: number) =>
      `Keeps everything and adds what is missing. ${added} new, ${changed} newer in the file.`,
    replace: 'Replace everything',
    replaceHint: (added: number, changed: number, removed: number) =>
      `Makes the app like the file. ${added} new, ${changed} changed, ${removed} taken out. A backup of how it is now is saved first.`,
    sure: 'Replace everything in the app with this file?',
    yes: 'Yes, replace',
    cancel: 'Cancel',
    done: (added: number, changed: number, removed: number) =>
      `Done. ${added} added, ${changed} changed, ${removed} taken out.`
  },
  notifications: {
    title: 'Notifications',
    enable: 'Turn on notifications',
    on: 'This device will get notifications.',
    denied: 'Notifications are blocked for this app in the phone settings.',
    unsupported: 'This browser can not get notifications.',
    needsSignIn: 'Sign in first.'
  },
  install: { button: 'Install the app' },
  clip: {
    youtube: 'YouTube',
    tiktok: 'TikTok',
    part: (from: string, to: string) => `${from} to ${to}`,
    whole: 'the whole video',
    error: 'It can not be played here. Open it with the link instead.'
  }
}

export type Texts = typeof en
