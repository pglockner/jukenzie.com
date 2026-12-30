// What the first round tells, story by story. The stages and the maps only name
// a text ("chair.wanted"), so another round is another file like this one.
//
// Two voices: the world, which never explains itself, and Jukenzie, whose lines
// start with a _. He sees everything, and it is never a walk. How things are
// played (controls, tips, what it was that hit) is not told here.

// The prize for this round. Its name is said nowhere else.
const PRIZE = "ICE RESURFACER";

export default {
  // Somebody said it, and he heard.
  word: {
    title: ["_SOMEONE IN SPACE SAID 'WALK'.", "_THEN NOBODY WENT ON ONE."],
    present: "_A PRESENT. IT WAS A BALL.",
    ballBack: "_THE BALL CAME BACK BY ITSELF. GOOD BALL.",
    days: ["DAYS SINCE SOMEONE", "SAID THE W-WORD:"],
    count: ["0"],
    ban: ["NO WALKING.", "NO TALK OF WALKING."],
    heard: "_SOMEBODY SAID IT TODAY. HE HEARD RIGHT.",
    button: "_A BUTTON. IT MIGHT BE THE WALK BUTTON.",
    ball: "_A TENNIS BALL. THIS PLACE IS ALL RIGHT.",
    slipper: "_ONE SLIPPER, STILL WARM. TASTES OF DIRECTOR.",
    computer: "_A TINY COMPUTER. IT WAS HERE THE WHOLE TIME.",
    hydrant: ["PRICELESS ANTIQUE.", "PLEASE DON'T."],
    did: "_JUKENZIE DID.",
    won: "_THE BASE EXPLODED. STILL NO WALK.",
    lost: "_A LOUD DREAM. NO WALK IN IT.",
    reward: `YOUR REWARD: ONE ${PRIZE}, LIGHTLY USED.`,
    rewarded: "_IT IS NOT A WALK.",
  },

  // The Director's chair runs a meeting. It leaves, and no meeting can end
  // without one, so they look for another. What they ask for sounds more and
  // more like somebody who was there.
  chair: {
    waiting: "_THEY ALL DO WHAT AN EMPTY CHAIR SAYS. IT DOESN'T SAY WALK.",
    agenda: ["WELCOMING THE CHAIR", "WHY THE CHAIR IS EMPTY", "WHY THE CHAIR IS STILL WARM", "WHAT THE CHAIR IS LOOKING AT", "WHO SITS IN THE CHAIR NEXT"],
    parting: ["I CAN GO? THANK YOU.", "DON'T TELL THE CHAIR.", "THE CHAIR NEVER BLINKS.", "I WAS NEXT IN THE CHAIR.", "THE CHAIR KNOWS MY NAME.", "DON'T SIT IN IT. EVER."],
    away: "_THE CONE IS ON. EVERYONE LOOKS AWAY.",
    gone: "_THE CHAIR IS GONE. NOW THEY ALL LOOK AT HIS BED.",
    won: "THE MEETING CAN'T END WITHOUT A CHAIR.",
    search: "_THEY WENT TO FIND ONE. THE BASE HAS A LAWN.",
    lost: "_HE DREAMED HE WAS THE CHAIR. NOBODY THREW A BALL.",
    wanted: ["CHAIR WANTED.", "FOUR LEGS."],
    barks: ["STILL WANTED:", "A CHAIR", "THAT BARKS."],
    turns: ["NEW CHAIR", "MUST TURN", "3 TIMES."],
    fits: ["CHAIR WANTED.", "MUST FIT THROUGH", "THE DOG FLAP."],
    present: ["CHAIR WANTED.", "MUST HAVE BEEN", "AT THE MEETING."],
    candidate: ["NEW CHAIR:", "ONE CANDIDATE.", "HE HASN'T BEEN TOLD."],
    bed: "_SOMEONE IS GETTING A CHAIR. HE ALREADY HAS A BED.",
  },

  // It heard the word, too. It wants to come in.
  lawn: {
    road: ["BASE: STRAIGHT ON", "DON'T FEED THE LAWN"],
    guard: "_THE LAWN IS AWAKE. THE DOOR IS BEHIND IT.",
    grass: ["KEEP OFF", "THE GRASS"],
    water: ["WATER KEEPS", "IT ASLEEP"],
    wakes: ["IF IT WAKES,", "SAY NOTHING"],
    mow: ["MOW EVERY HOUR.", "IT GROWS BACK."],
    door: ["DO NOT LET IT", "REACH THE DOOR"],
    knocks: ["IF IT KNOCKS, IT'S", "THE LAWN"],
    parting: ["FINE. KEEP THE LAWN.", "THE LAWN MOVES AT NIGHT.", "THE LAWN ASKED ABOUT YOU.", "DON'T SLEEP ON THE LAWN.", "THE LAWN WANTS A WALK, TOO.", "THE LAWN HAS NO BOTTOM.", "WE ONLY RENTED."],
    leans: "_THE GRASS IS LEANING HIS WAY. FRIENDLY GRASS.",
    lost: "_IT IS A SOFT LAWN. SOMETHING TUCKED HIM IN.",
    sighs: ["_THERE WAS A LUMP. IT MOVED. THREE MORE TURNS.", "_THE LAWN IS HOLDING STILL FOR HIM. THREE MORE TURNS."],
    warm: "_THE LAWN IS BREATHING. NICE AND WARM.",
  },

  // Employee of the month. The others are all still here.
  vacuum: {
    month: ["EMPLOYEE OF THE MONTH"],
    winners: ["PREVIOUS WINNERS:", "SEE BAG."],
    seats: ["BREAK ROOM", "SEATS FREE: ALL"],
    kitchen: ["KITCHEN", "NOBODY LEFT TO WASH UP"],
    picnic: ["STAFF PICNIC CANCELED.", "NO STAFF."],
    full: ["THE VACUUM BAG IS FULL.", "DO NOT ANSWER IT."],
    bag: ["HELLO?", "IT'S ROOMY IN HERE.", "IS IT STILL MONDAY?", "THE DIRECTOR SAYS HI.", "DID THEY FIND A CHAIR?", "WE HAVE A PIANO NOW.", "PLEASE DON'T OPEN IT."],
    people: "_THE VACUUM IS FULL OF PEOPLE. NO BALLS, THOUGH.",
    goodbye: ["THE BAG", "SAYS GOODBYE."],
    adrift: ["HELLO?", "ARE WE OUTSIDE?"],
  },

  // The robots studied it, then they followed it, then it spoke.
  dot: {
    day1: ["DOT RESEARCH", "DAY 1: IT IS A DOT."],
    chase: ["PLEASE DO NOT", "CHASE THE DOT."],
    day40: ["DOT RESEARCH", "DAY 40: IT MOVED.", "WE WEPT."],
    bite: "_THEY WORSHIP THE DOT. NOBODY HAS TRIED BITING IT.",
    day90: ["THE WAY OF THE DOT", "DAY 90: BRING CANDLES."],
    day200: ["DAY 200:", "THE DOT SPOKE.", "IT SAID: NO DOGS."],
    robots: ["TELL THE DOT I TRIED.", "I CAN SEE THE DOT.", "THE DOT SAW THAT."],
  },

  // What he makes of a hit, once the tips have been given.
  hits: {
    point: ["_THEY THROW WORDS. NONE OF THEM IS WALK.", "_THAT ONE WAS ABOUT THE CHAIR. THEY ALL ARE."],
    member: ["_IT WAS LOOKING AT THE CHAIR, NOT AT HIM.", "_IT ASKED TO HIDE IN HIS BED. NO ROOM."],
    sprinkler: ["_THE WATER KEEPS THE LAWN ASLEEP. HE IS WIDE AWAKE."],
    snake: ["_IT WAS HIDING FROM THE LAWN. BAD SPOT.", "_IT SAID SSS. IT DIDN'T SAY WALK."],
    mower: ["_THE GRASS WAS BACK BEFORE THE MOWER WAS.", "_THE SEAT WAS EMPTY. THE SEAT BELT WAS ON."],
    robot: ["_ITS SIGN SAID NO DOGS. IT SAID NOTHING ABOUT WALKS."],
    pot: ["_IT WANTS A WASH. HE WANTS A WALK."],
    coffee: ["_COFFEE IS NOT FOR DOGS. HE CHECKED."],
    laser: ["_HE NEARLY HAD THE DOT THAT TIME.", "_THE ROBOTS CLAPPED. HE WILL GET THE DOT YET."],
    vacuum: ["_IT WAS ROOMY IN THERE. THEY ALL SAID HELLO.", "_SOMEONE IN THE BAG PATTED HIM. NO WALK."],
    bath: ["_HE IS CLEAN NOW. THAT IS NOT A WALK."],
  },

  // The undelivered mail, in the order in which it is read, whichever letter
  // goes first. All of the stories begin here.
  mail: [
    ["TO: ALL STAFF", "WHO SAID WALK OVER THE LOUDSPEAKER?"],
    ["TO: ALL STAFF", "DON'T WORRY. A DOG CAN'T HEAR IT FROM HERE."],
    ["FROM: SECURITY", "A DOG HEARD IT. HE IS COMING, IN HIS BED."],
    ["TO: THE DIRECTOR", "THE LOUDSPEAKER IS IN YOUR OFFICE."],
    ["FROM: THE DIRECTOR", "YES, I SAID WALK. I WAS ASKING THE LAWN."],
    ["TO: THE GARDENER", "THE LAWN IS AT THE DOOR AGAIN. MOW FASTER."],
    ["FROM: THE GARDENER", "I MOWED THE LAWN. IT ASKED FOR A WALK."],
    ["TO: THE DIRECTOR", "THE VACUUM IS OUTSIDE YOUR OFFICE. IT KNOCKED."],
    ["TO: ALL STAFF", "THE DIRECTOR IS GONE. THE CHAIR IS STILL WARM."],
    ["TO: ALL STAFF", "NOW THE DIRECTOR'S CHAIR IS GONE, TOO."],
    ["FROM: THE ALIENS", "WE FOUND A CHAIR. WE DO WHAT IT SAYS."],
    ["TO: ALL STAFF", "THE VACUUM IS EMPLOYEE OF THE MONTH AGAIN."],
    ["TO: ALL STAFF", "STAFF PHOTO AT NOON. IT WILL BE JUST THE VACUUM."],
    ["FROM: THE ROBOTS", "WE FOUND A RED DOT. WE QUIT."],
    ["FROM: THE DIRECTOR", "IT IS DARK IN HERE, AND SOFT. HOLD MY CALLS."],
    ["TO: JUKENZIE", "PLEASE STAY HOME. (RETURNED: NOT AT HOME.)"],
  ],
};
