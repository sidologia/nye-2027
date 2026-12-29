const SITE_CONFIG = {
  // 1. Your GitHub repo details for pulling film prints from Our-Map
  github: {
    username: "sidologia",
    repo: "Our-Map",
    branch: "main",
    folder: "photos"
  },

  // 2. Your 7 selected photos from Our-Map/photos/
  // Dates are read automatically from EXIF metadata and sorted chronologically.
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

  // 3. Midnight Unlock Time (Morocco Time = UTC+00)
  schedule: {
    midnightTime: "2027-01-01T00:00:00+00:00"
  },

  // 4. Email Delivery for Aya's Reply Letter & Wish Lanterns (via web3forms.com)
  delivery: {
    web3formsKey: "c8054325-4911-4160-941a-dd9e99ccc640",
    senderName: "Aya",
    recipientName: "Siraje"
  },

  // 5. Your Digital New Year's Eve Letter (Unlocked at the end of the roadmap at 12:00 AM)
  letter: {
    eyebrow: "JANUARY 1, 2027",
    title: "A Letter for 2027",
    salutation: "Dear Aya,",
    body: `Since September 26, these past few months have been my favorite chapter.\n\n(Write your full New Year's Eve letter here — press Enter twice for new paragraphs.)\n\nHere is to everything waiting for us in 2027.`,
    signOff: "Forever yours,\nSiraje"
  }
};
