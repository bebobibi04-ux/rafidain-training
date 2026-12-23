/** Every text in the app. A new language is a copy of this file with the same keys. */
export const en = {
  appName: 'Rafidain Training',
  tabs: { today: 'Today', library: 'Library', progress: 'Progress', more: 'More' },
  empty: {
    today: 'Your next session will show up here.',
    library: 'Exercises, sessions and plans come in step 3.',
    progress: 'Levels and trends come in step 6.',
    openTests: 'Open the tests'
  },
  update: { ready: 'A new version is ready.', button: 'Update' },
  account: {
    title: 'Account',
    notConnected: 'The database is not connected yet. Tests 3, 5 and 6 work without it.',
    email: 'Email',
    password: 'Password',
    signIn: 'Sign in',
    signingIn: 'Signing in',
    signOut: 'Sign out',
    signedIn: 'Signed in on this device.',
    failed: (why: string) => `Could not sign in: ${why}`
  },
  sync: {
    waiting: (n: number) => (n === 1 ? '1 log waiting to be sent' : `${n} logs waiting to be sent`),
    allSent: 'Everything is sent',
    offline: 'No network',
    lastSynced: (time: string) => `Last synced ${time}`,
    never: 'Not synced yet',
    failed: (why: string) => `Sync failed: ${why}`
  },
  tests: {
    title: 'The six tests',
    intro: 'Do each test, then mark what happened. Copy the report at the bottom when you are done.',
    worked: 'Worked',
    failed: 'Did not work',
    needsSignIn: 'Sign in above first.',
    sync: {
      title: 'Sync between phone and computer',
      how: 'Open this page on both devices. Send from one and watch the list on the other. It should show up within a few seconds.',
      send: 'Send from this device',
      none: 'Nothing sent yet.',
      message: 'Message',
      session: (sets: number) => `Test session, ${sets} sets`,
      waiting: 'waiting',
      sent: 'sent'
    },
    offline: {
      title: 'No network in the middle of a session',
      how: [
        'Start the test session and do two sets.',
        'Turn on flight mode and do two more sets.',
        'Close the app completely, open it again and do the last set.',
        'Finish, then turn off flight mode. The session should arrive once.'
      ],
      start: 'Start test session',
      set: (n: number) => `Set ${n} done`,
      progress: (n: number) => `${n} of 5 sets saved on this device`,
      finish: 'Finish session',
      again: 'Send everything again',
      againHint: 'This tries to make copies. The two numbers should still be the same.',
      counts: 'Logs on this device / in the database'
    },
    install: {
      title: 'Install on the home screen',
      how: 'Open this page in Chrome. Press Install, or the three dots and then Add to home screen.',
      button: 'Install',
      done: 'This is the installed app.',
      notYet: 'You are in the browser now, not in the installed app.'
    },
    push: {
      title: 'Notification when the app is closed',
      how: 'Turn notifications on here on the phone, then close the app. Then start the job on GitHub from the computer.',
      enable: 'Turn on notifications',
      ok: 'This device will get notifications.',
      denied: 'Notifications are blocked for this app in the phone settings.',
      unsupported: 'This browser can not get notifications.',
      noKey: 'The notification key is missing in the app.',
      keysTitle: 'Create notification keys (once, on the computer)',
      keysHow: 'The secret key goes into GitHub and nowhere else. The public key goes to Claude. Do not leave this page before both are copied.',
      keysCreate: 'Create keys',
      copyPrivate: 'Copy the secret key',
      copyPublic: 'Copy the public key'
    },
    video: {
      title: 'Video clips that loop',
      how: 'Press play on both. Each one should start at the right time and start over at the end.',
      youtube: 'YouTube',
      tiktok: 'TikTok',
      part: (from: string, to: string) => `${from} to ${to}`,
      loops: (n: number) => `Loops: ${n}`,
      state: { loading: 'Loading', ready: 'Ready', playing: 'Playing', error: 'Can not be played here' },
      openInstead: 'Open the video'
    },
    screen: {
      title: 'Screen stays on, phone vibrates',
      how: 'Press start and put the phone down for two minutes. The screen should stay on and the phone should vibrate every 20 seconds.',
      start: 'Start',
      stop: 'Stop',
      on: (time: string) => `Screen kept on for ${time}`,
      lost: 'The phone took back control of the screen.',
      noLock: 'This device can not keep the screen on.',
      vibrated: (n: number) => `Vibrated ${n} times`,
      noVibration: 'This device can not vibrate.'
    }
  },
  report: { title: 'Report', button: 'Copy report', copied: 'Copied', failed: 'Could not copy' }
}

export type Texts = typeof en
