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
    eyebrow: "TANGIER • JANUARY 1, 2027",
    title: "A Letter for 2027",
    salutation: "To my one and only.",
    body: `As 2026 wraps up, I want to make you this letter that cant even express a fraction of my appreciation.

I know that I can’t make a summary of the entire year but what I can do is reminisce on some moments we have spent together during these incredible 3 months together.

One of those moments is what started it all, our first date where we went sunset watching, I just couldn’t believe at the time that you had actually agreed to it, I tried to not disappoint because I had already started to get super interested by everything that revolves around you and I was just getting to know how special you really are. I remember myself talking nonstop about random stuff while we were watching that boat leave and for the first time in a while I felt that I was free enough to chat about anything I wanted to, that was when I started falling for you.

I cant do this letter without bringing up the day I confessed that I liked you; Saturday, the 17th of October. I remember myself trying to gather up the courage to say so the day before, I was afraid that the feelings might not be reciprocated yet I still went for it because why not, and man I cant even describe the amount of relief, happiness, and mixed emotions of joy I had felt when you said that you liked me as well. I remember myself going home on the holidays with the biggest smile ever thinking that I had hit the jackpot, I wish I could tell myself back then that I havent even realized how luck I had gotten.

Our first kiss was ethereal, something out of this world, I still remember the itch I had on the back of my neck at the moment because of how nervous I was, yet as soon as our lips touched it felt as if fireworks had been lit up inside of me, it was short yet so so sweet. I recall preparing myself for it in advance yet it went in the most unexpected way possible that it was genuinely INSANE.

These months had downs as well, and I acknowledge them proudly as I personally believe that if we hadn’t argued or fought or had conversations, then we wouldn’t have grown as much as we did, so I’m grateful for the lows as well, as they have shaped our relationship and who we are now and im super glad that we never gave up on each other, as crazy as this might sound im so lucky to have someone who I can argue with, because that means we love eachother to the point where we both want the other to improve.

To conclude this short yet meaningful letter. I want to say that I am looking forward to spend not only this year, but the rest of my life with you Aya. You mean to me more than you can ever imagine and more than I can ever express and I hope that I can show you even a fraction of the love I feel for you sweetheart, you really are my other half and I’ll forever fight for us. Mwah elik.`,
    signOff: "With love.\nYours truly, Siraje."
  },
  }
};
