/** Every text in the app. A new language is a copy of this file with the same keys. */
export const en = {
  appName: 'Rafidain Training',
  tabs: { today: 'Today', library: 'Library', progress: 'Progress', more: 'More' },
  empty: {
    today: 'Your next session will show up here.',
    library: 'Exercises, sessions and plans come in step 3.',
    progress: 'Levels and trends come in step 6.'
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
    loops: (n: number) => `Loops: ${n}`,
    state: { loading: 'Loading', ready: 'Ready', playing: 'Playing', error: 'Can not be played here' },
    openInstead: 'Open the video'
  }
}

export type Texts = typeof en
