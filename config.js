const SITE_CONFIG = {
  // 1. Your GitHub repo details for pulling film prints from Our-Map
  github: {
    username: "sidologia",
    repo: "Our-Map",
    branch: "main",
    folder: "photos"
  },

  // 2. Your 7 selected photos from Our-Map/photos/
  // Dates are read automatically from each photo's EXIF metadata and sorted chronologically.
  // Optional: fill in "caption" (front) or "backNote" (reverse side when spun around).
  selectedPhotos: [
    {
      file: "IMG_5489.jpg",
      caption: "The day you made me breakfast and showed me that cool house wrapped in vines",
      backNote: "",
      fallbackDate: "2026-09-26"
    },
    {
      file: "IMG_2626.jpg",
      caption: "Our first time going out together",
      backNote: "",
      fallbackDate: "2026-10-10"
    },
    {
      file: "IMG_2899.jpg",
      caption: "HIVEMIIIIIND !!!!!!",
      backNote: "",
      fallbackDate: "2026-10-25"
    },
    {
      file: "IMG_4029.jpg",
      caption: "The first day we held hands for a full hangout",
      backNote: "",
      fallbackDate: "2026-11-10"
    },
    {
      file: "IMG_5081.jpg",
      caption: "The day we played with our first ''adopted'' dog",
      backNote: "",
      fallbackDate: "2026-11-24"
    },
    {
      file: "IMG_5299.jpg",
      caption: "The day when we first laid down together (was on our first hangout spot)",
      backNote: "",
      fallbackDate: "2026-12-06"
    },
    {
      file: "IMG_6455.jpg",
      caption: "Honestly i just wanted to add this picture because its so cool lol",
      backNote: "",
      fallbackDate: "2026-12-20"
    }
  ],

  // 3. Midnight Unlock Time (Morocco Time = UTC+1)
  schedule: {
    midnightTime: "2027-01-01T00:00:00+00:00" // 12:00 AM Jan 1, 2027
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
    showDigitalLetter: false,
    letterText: `Dear Aya,\n\nSince September 26, these past few months have been my favorite chapter...\n\n(Write your full New Year's Eve letter here)\n\nHappy New Year, my love.`,
    postLetterPrompt: "Once you've finished reading the letter, enter the keycode from it:",
    keycode: "FOREVER2027",
    videoTitle: "One Last Thing — About the Letter",
    videoSrc: "videos/post-letter.mp4"
  }
};
