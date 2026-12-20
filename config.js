const SITE_CONFIG = {
  // 1. Your GitHub repo details for pulling Polaroids from Our-Map
  github: {
    username: "sidologia", // e.g., "siraje-idrissi"
    repo: "Our-Map",
    branch: "main",
    folder: "photos"
  },

  // 2. Hand-pick the exact photos from Our-Map/photos/ you want on the roadmap.
  // Dates are read automatically from photo EXIF metadata (fallbackDate is only used if missing).
  selectedPhotos: [
    { file: "IMG_001.jpg", caption: "Where it all started", fallbackDate: "2026-09-26" },
    { file: "IMG_014.jpg", caption: "", fallbackDate: "2026-10-12" },
    { file: "IMG_029.heic", caption: "Tangier afternoons", fallbackDate: "2026-11-05" },
    { file: "IMG_042.jpg", caption: "December 6", fallbackDate: "2026-12-06" }
  ],

  // 3. Midnight Unlock Time (Morocco Time = UTC+1)
  schedule: {
    midnightTime: "2027-01-01T00:00:00+01:00" // 12:00 AM Jan 1, 2027
  },

  // 4. Intro Video + 4 Gift Videos & Keycodes (case-insensitive)
  introVideo: {
    title: "Happy 2027 — Start Here",
    subtitle: "Watch this first to see how your midnight gifts work.",
    src: "videos/intro.mp4"
  },

  gifts: [
    {
      id: 1,
      label: "Gift #1",
      hint: "Open Gift #1 and enter the keycode inside.",
      keycode: "TANGIER26",
      videoTitle: "Gift #1 — The Story Behind It",
      videoSrc: "videos/gift1.mp4"
    },
    {
      id: 2,
      label: "Gift #2",
      hint: "Find the keycode tucked inside Gift #2.",
      keycode: "MIDNIGHT02",
      videoTitle: "Gift #2 — Clue & Memory",
      videoSrc: "videos/gift2.mp4"
    },
    {
      id: 3,
      label: "Gift #3",
      hint: "Enter the keycode from Gift #3 to unlock the next video.",
      keycode: "PURPLE03",
      videoTitle: "Gift #3 — Why I Picked This",
      videoSrc: "videos/gift3.mp4"
    },
    {
      id: 4,
      label: "Gift #4",
      hint: "Open the fourth gift for the final gift keycode.",
      keycode: "STARLIGHT04",
      videoTitle: "Gift #4 — Almost at the End",
      videoSrc: "videos/gift4.mp4"
    }
  ],

  // 5. The Letter & Post-Letter Video
  letterSection: {
    title: "A Letter for 2027",
    // Set to true if she can also read the letter on screen, or false if it's purely physical
    showDigitalLetter: true,
    letterText: `Dear Aya,\n\nSince September 26, these past few months have been my favorite chapter...\n\n(Write your full New Year's Eve letter here)\n\nHappy New Year, my love.`,
    postLetterPrompt: "Once you've finished reading the letter, enter the keycode from it:",
    keycode: "FOREVER2027",
    videoTitle: "One Last Thing — About the Letter",
    videoSrc: "videos/post-letter.mp4"
  }
};