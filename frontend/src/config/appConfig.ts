// ==================================================================
//  Love.exe — The 365-Day Quest
//  CENTRAL CONFIGURATION — edit everything personal here.
//  Nothing in here is shown as a control to the player during gameplay.
// ==================================================================

export interface GalleryPhoto {
  /** Public path or full URL to the photo, e.g. "/photos/us-beach.jpg" (drop files in frontend/public/photos/) */
  src: string;
  /** Optional sweet caption shown under the polaroid */
  caption?: string;
}

export const appConfig = {
  websiteTitle: "Love.exe — The 365-Day Quest",

  // ---- Players -----------------------------------------------------
  playerOne: "beh",
  playerOneLabel: "Player One",
  playerTwo: "Your Player Two",
  playerTwoLabel: "Player Two",
  anniversary: "First Anniversary",

  // ---- Welcome screen message ({playerOne}/{playerTwo} get replaced) --
  openingLines: [
    "Hi, {playerOne}! ♡",
    "Welcome to our little anniversary adventure.",
    "I made something special just for you.",
    "You have three missions to complete, and each one brings you closer to a secret surprise waiting at the end.",
    "Are you ready, Player One?",
    "Good luck, love!",
  ],

  // ---- Secret anniversary date (the reward) -------------------------
  dateInvitation: {
    greeting: "To my favorite person, Player One: Rei...",
    intro: [
      "Hi, beh!",
      "You did it! I knew you could. ♡",
      "Now that you've completed all three missions, it's time to reveal your special reward.",
      "I would love to invite you on a special anniversary date with me, to celebrate our first year together and make another beautiful memory.",
    ],
    heading: "Anniversary Date Invitation ♡",
    date: "December 28, 2026",
    /** Countdown target (device local time). */
    dateISO: "2026-12-28T16:30:00",
    time: "4:30 PM",
    location: "",
    dressCode: "Something nice and comfortable — a lovely dress would be perfect ♡",
    signOff: "With love,",
    signature: "Your Player Two: Jd ♡",
    acceptButton: "I Accept the Date! ♡",
    acceptedMessage: "It's a date! See you, love. ♡",
    letterButton: "Read Your Anniversary Letter",
  },

  // ---- Final anniversary letter (kept exactly as written) -----------
  letter: {
    title: "Happy Anniversary, beh!",
    paragraphs: [
      "It’s been a year of joy, happiness, love, problems, learnings, patience, and everything in between. Every moment we’re together is a treasure I hold dearly. The warmth you give me when I’m with you is something I truly enjoy.",
      "Today marks our first year as an official boyfriend and girlfriend. From day 1 until now, I am still very happy that you chose me, and because of that, I already feel special. In return, I want you to feel special too.",
      "All the memories we’ve made, whether happy or sad, are moments I cherish and learn from. Thank you for being with me. I know there are times when we’re not okay, but please know that even in those moments, I still care for you.",
      "I won’t make this any longer. I just want you to know that this marks only the beginning of our journey together. I will love you forever, and you will always have a place in my heart that will never be replaced.",
      "I love you and happy anniversary, Beh! Let’s make new memories and grow stronger together. Let’s continue loving each other. :p",
      "Saranghaeyoooo, Budang!!!",
    ],
  },

  // ---- Secret love notes revealed on each mission win ----------------
  loveNotes: {
    cubeMaster: "You figured out every twist, just like you figured out my heart. Proud of you, budang! ♡",
    pingPongChampion: "Love Bot never stood a chance — neither did I, from the very first day. ♡",
    aimTrainer: "Twenty hits, but you hit my heart first. ♡",
  },

  // ---- Background music ---------------------------------------------
  music: {
    title: "blue",
    artist: "yung kai",
    /** Drop your legally obtained audio file at frontend/public/audio/blue-yung-kai.mp3 */
    file: "/audio/yung%20kai%20-%20blue%20(Lyrics).mp3",
    volume: 0.35,
  },

  // ---- Optional memories gallery (hidden until photos are added) -----
  gallery: {
    title: "Our Memories ♡",
    subtitle: "Little moments, beautiful memories.",
    photos: [] as GalleryPhoto[],
  },

  // ---- Mission copy ---------------------------------------------------
  missions: [
    {
      id: "cubeMaster",
      number: "01",
      title: "Cube Master",
      objective: "Solve five cubes with an average time of 25 seconds or less.",
      description: "Grab your real cube, scramble, and race the clock — five solves, one dreamy average.",
      difficulty: "★★★",
    },
    {
      id: "pingPongChampion",
      number: "02",
      title: "Ping Pong Champion",
      objective: "Defeat the computer opponent in a first-to-five match.",
      description: "Grab your racket and rally with Love Bot in a glowing neon arena.",
      difficulty: "★☆☆",
    },
    {
      id: "aimTrainer",
      number: "03",
      title: "Aim Trainer",
      objective: "Hit the moving Love Bot 20 times within 20 seconds.",
      description: "Love Bot zooms around the arena — tap it fast and watch it react!",
      difficulty: "★★☆",
    },
  ] as Array<{
    id: "cubeMaster" | "pingPongChampion" | "aimTrainer";
    number: string;
    title: string;
    objective: string;
    description: string;
    difficulty: string;
  }>,
};

/** Replace {playerOne} / {playerTwo} tokens in copy lines. */
export function fill(template: string): string {
  return template
    .replaceAll("{playerOne}", appConfig.playerOne)
    .replaceAll("{playerTwo}", appConfig.playerTwo);
}
