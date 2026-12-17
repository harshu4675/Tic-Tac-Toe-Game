export const DISTRACTING_APP_CATALOG = [
  {
    appKey: 'instagram',
    appName: 'Instagram',
    category: 'short_video',
    androidPackage: 'com.instagram.android',
    iosBundleId: 'com.burbn.instagram',
    defaultDailyLimitMinutes: 20,
    defaultWeeklyLimitMinutes: 120,
    monogram: 'IG'
  },
  {
    appKey: 'youtube',
    appName: 'YouTube',
    category: 'short_video',
    androidPackage: 'com.google.android.youtube',
    iosBundleId: 'com.google.ios.youtube',
    defaultDailyLimitMinutes: 30,
    defaultWeeklyLimitMinutes: 180,
    monogram: 'YT'
  },
  {
    appKey: 'tiktok',
    appName: 'TikTok',
    category: 'short_video',
    androidPackage: 'com.zhiliaoapp.musically',
    iosBundleId: 'com.zhiliaoapp.musically',
    defaultDailyLimitMinutes: 15,
    defaultWeeklyLimitMinutes: 90,
    monogram: 'TT'
  },
  {
    appKey: 'facebook',
    appName: 'Facebook',
    category: 'social_feed',
    androidPackage: 'com.facebook.katana',
    iosBundleId: 'com.facebook.Facebook',
    defaultDailyLimitMinutes: 10,
    defaultWeeklyLimitMinutes: 60,
    monogram: 'FB'
  },
  {
    appKey: 'reddit',
    appName: 'Reddit',
    category: 'social_feed',
    androidPackage: 'com.reddit.frontpage',
    iosBundleId: 'com.reddit.Reddit',
    defaultDailyLimitMinutes: 15,
    defaultWeeklyLimitMinutes: 90,
    monogram: 'RD'
  },
  {
    appKey: 'x_twitter',
    appName: 'X',
    category: 'social_feed',
    androidPackage: 'com.twitter.android',
    iosBundleId: 'com.atebits.Tweetie2',
    defaultDailyLimitMinutes: 15,
    defaultWeeklyLimitMinutes: 90,
    monogram: 'X'
  },
  {
    appKey: 'snapchat',
    appName: 'Snapchat',
    category: 'messaging_feed',
    androidPackage: 'com.snapchat.android',
    iosBundleId: 'com.toyopagroup.picaboo',
    defaultDailyLimitMinutes: 10,
    defaultWeeklyLimitMinutes: 60,
    monogram: 'SC'
  }
];

export const FREE_FOREVER_POLICY = Object.freeze({
  allFeaturesFree: true,
  noSubscriptions: true,
  noLockedModes: true,
  noPaidThemes: true,
  localFallbackAlwaysAvailable: true
});

export const DEFAULT_TOTAL_DAILY_ENTERTAINMENT_MINUTES = 45;
export const DEFAULT_EMERGENCY_COOLDOWN_MINUTES = 15;
export const DEFAULT_WARNING_THRESHOLDS = [75, 90, 100];
