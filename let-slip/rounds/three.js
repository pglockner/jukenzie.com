// What is told on the way to Head Office and in it: all of the stories meet in
// the bag. The same names, the same two voices as in one.js.
//   number, past: as in two.js
import one from "./one.js";

export default function three(number = 3, past = {}) {
  const { finds = [], drives = 0 } = past, slippers = finds.filter((what) => what === "slipper").length;
  return {
    word: {
      title: ["_EVERYBODY LIVES IN THE BAG NOW.", "_SO THE WORD MUST BE IN THERE, TOO."],
      present: "_A PRESENT. HE ALREADY KNOWS. HE IS STILL HAPPY.",
      ballBack: "_THE BALL CAME BACK. HE NEVER EVEN THREW IT.",
      days: ["DAYS WITHOUT", "A DOG IN HERE:"],
      count: ["0"],
      ban: ["NO DOGS.", "WIPE YOUR PAWS."],
      heard: "_A HOSE. IT SMELLS OF EVERYBODY.",
      ball: "_A TENNIS BALL. SO THIS IS WHERE THEY GO.",
      slipper: ["_A SLIPPER. ITS OWNER MUST BE CLOSE.", "_THE OTHER SLIPPER. NOW HE HAS THE PAIR.", "_A THIRD SLIPPER. THE DIRECTOR HAS TWO FEET."][Math.min(2, slippers)],
      computer: "_A TINY COMPUTER. SO THIS IS WHERE IT LIVES.",
      director: ["I DID SAY WALK.", "I LENT OUT MY SHOES."],
      met: "_THAT IS THE ONE WHO SAID IT. NO SHOES, NO WALK.",
      won: "_THE BAG BURST. EVERYBODY GOT OUT.",
      lost: "_A LOUD DREAM. THE BAG WAS STILL DARK.",
    },

    // They have a chair now. He has one, too.
    chair: {
      waiting: "_THEY ARE WAITING FOR HIM TO SAY SOMETHING. HE WOULD LIKE A BALL.",
      agenda: ["OUR CHAIR CAME BACK", "WHY HE NEVER SITS", "WHERE HIS CHAIR ROLLED OFF TO", "WHO CAN END THIS MEETING", "ONLY HE CAN. RAISE A HAND"],
      parting: ["YES, CHAIR.", "HE SAID WOOF. THAT'S A RULE NOW.", "I WROTE THAT DOWN.", "CAN WE GO HOME YET?", "BEST CHAIR WE EVER HAD.", "HE LOOKED AT ME."],
      cookies: "_SOMETHING SMELLS OF COOKIES. IT IS ROLLING AWAY.",
      snacks: ["OH. COOKIES.", "JUST ONE.", "I'LL GET HIM AFTER THIS.", "THE CHAIR PAYS FOR THESE."],
      reads: ["A LETTER FROM THE CHAIR.", "IT SAYS WOOF.", "I WILL KEEP IT FOREVER.", "THIS ONE IS FOR THE LAWN."],
      away: "_THE CONE IS ON. THEY THINK IT IS A CROWN.",
      gone: "_HIS CHAIR ROLLED OFF. IT WENT INTO THE BAG.",
      won: "THE CHAIR HAS SPOKEN. HE SAID WOOF.",
      search: "_NOW THEY ALL BARK. NOBODY HAS A LEASH.",
      lost: "_HE DREAMED THE MEETING WAS OVER. NOBODY GOT UP.",
      wanted: ["LOST: ONE CHAIR.", "IT ROLLS. IT SPINS."],
      barks: ["IF FOUND,", "DON'T SIT ON IT."],
      turns: ["SOMEBODY", "SAT ON IT."],
      elected: ["STILL MISSING:", "ONE CHAIR,", "ONE SOMEBODY."],
      loose: ["LOOSE CHAIR.", "IT ONLY STOPS", "AT THE CURB."],
      vote: ["VOTE TODAY.", "HE ALREADY WON."],
      picture: "_THAT GOOD-LOOKING DOG AGAIN. HE GETS AROUND.",
      follows: "_HIS CHAIR. IT CAME ALL THIS WAY TO FIND HIM.",
    },

    // It is up to something.
    lawn: {
      road: ["HEAD OFFICE: STRAIGHT ON", "THE LAWN: ALSO STRAIGHT ON"],
      guard: "_THE LAWN AGAIN. THIS TIME IT WAVED FIRST.",
      grass: ["KEEP OFF THE GRASS.", "IT IS BUSY."],
      water: ["WE DON'T WATER IT.", "IT HELPS ITSELF."],
      wakes: ["IT IS UP", "BEFORE WE ARE."],
      mow: ["THE MOWER ASKED", "FOR A DAY OFF."],
      door: ["DOOR CLOSED.", "USE THE HOSE."],
      knocks: ["SHOES MISSING?", "ASK THE LAWN."],
      parting: ["NICE DAY FOR IT.", "IT ASKED FOR MY SHOE SIZE.", "I DON'T EVEN HAVE FEET.", "IT PACKED A LUNCH.", "IT SAYS YOU SMELL NICE.", "WE WILL MISS IT.", "GO ON. IT'S EXPECTING YOU."],
      drives: ["I HAVE A LICENSE NOW.", "MIRROR. SEAT BELT. SSS.", "NOT THIS MOWER AGAIN.", "WHERE IS THE BRAKE?"],
      stalled: ["THE MOWER IS OUT SICK."],
      kinked: ["THE HOSE IS ON BREAK."],
      leans: "_THE GRASS TICKLED HIS PAWS. IT WAS MEASURING THEM.",
      lost: "_HE DREAMED HE HAD SHOES. FOUR SMALL ONES.",
      sighs: ["_THE LAWN CAUGHT THE BED. THREE MORE TURNS.", "_THE PAD CAME TO MEET HIM. THREE MORE TURNS."],
      warm: "_THE LAWN IS HUMMING. IT IS A NICE TUNE.",
      blade: ["TO WHOEVER LET", "THE GRASS IN:", "IT SAYS THANKS."],
      inside: "_THE GRASS GOT IN, TOO. IT WANTS HIM TO COME OUTSIDE.",
    },

    // The town in the bag.
    vacuum: {
      month: ["EMPLOYEE OF THE MONTH"],
      winners: ["WELCOME TO THE BAG.", "POPULATION: ALL OF US."],
      hose: ["VISITORS:", "UP THE HOSE."],
      street: ["MAIN STREET", "IT IS OUR ONLY ONE."],
      hole: ["A SEAM CAME LOOSE.", "MIND THE HOLE."],
      shop: ["THE DIRECTOR'S SHOE SHOP", "ONE CUSTOMER SO FAR.", "MANY FEET."],
      exit: ["LOWER STREET", "WE SAID ONLY ONE.", "WE FORGOT THIS ONE."],
      piano: ["THE PIANO IS OUT OF TUNE.", "PLAY IT ANYWAY."],
      full: ["THE BAG IS FULL.", "PLEASE STOP MOVING IN."],
      goodbye: ["LEAVING ALREADY?", "TAKE A NEIGHBOR."],
      people: "_A TOWN WITH A STREET. NOBODY IS WALKING ON IT.",
      // A vacuum in the vacuum has a bag, too.
      bag: ["THIS BAG IS IN A BAG.", "WE HAVE A SMALLER PIANO.", "IS SOMEBODY OUT THERE?", "WE HAVE A VACUUM, TOO.", "DON'T ASK WHAT'S IN IT.", "PLEASE KNOCK TWICE."],
      hot: ["IT IS RAINING COFFEE.", "BEST RAIN SO FAR.", "BRING A CUP."],
      adrift: ["SO THIS IS OUTSIDE.", "IT IS BIGGER THAN THE BAG."],
    },

    // They have followed it all the way in.
    dot: {
      day40: ["DAY 400:", "THE DOT WENT INTO", "THE BAG. SO DID WE."],
      day90: ["DAY 401:", "PLEASE KNEEL."],
      day200: ["DAY 402:", "IT SPOKE AGAIN.", "IT SAID: DO NOT."],
      bite: "_THE BIGGEST DOT OF ALL. HE IS GOING TO BITE IT.",
      bitten: "_HE GOT THE DOT. IT TASTES LIKE LIGHT BULB.",
      robots: ["TELL THE DOT I FELL.", "THAT WAS A STRIKE.", "I WAS ABOUT TO KNEEL."],
      sits: ["FINALLY, A SEAT.", "HOW DO I STEER?"],
      awe: ["THERE IT IS.", "A SMALL ONE. STILL.", "I'LL KNEEL LATER."],
      zapped: ["WORTH IT.", "SO WARM.", "TELL THE BIG ONE."],
    },

    // Down through the hose, on the chair, and he isn't the only one.
    race: {
      early: "SOME OF THOSE WERE CAT YEARS.",
      starts: "_THE HOSE WASN'T THIS LONG ON THE WAY IN.",
      director: {
        stops: ["WHO HANGS A BOARD IN A HOSE?", "THAT WAS THE SAME BOARD.", "I SIGNED FOR THESE BOARDS."],
        shoved: ["THANK YOU. I HAVE NO BRAKES.", "THESE ARE MY GOOD SOCKS.", "TELL MY SHOES I'M FINE."],
        runs: ["COMING THROUGH. NO SHOES.", "SOCKS ARE FASTER THAN YOU THINK."],
        hopped: ["THAT IS MY HEAD.", "PLEASE USE THE CHAIR."],
        swallowed: ["OH WELL. BACK TO THE SHOP."],
        spat: ["IT SAYS I'M NOT DUST."],
      },
      robot: {
        stops: ["IT HAS A LAMPSHADE NOW.", "ANOTHER ONE. SO MANY.", "THIS ONE IS TALL. I'LL KNEEL TWICE."],
        shoved: ["I WASN'T DONE KNEELING.", "TELL THE LAMP I'LL WRITE.", "THE LAMP SAW THAT."],
        runs: ["I SEE A LIGHT AT THE END.", "THE NEXT LAMP IS MINE."],
        hopped: ["NO DOGS ON THE ROBOT.", "MY SIGN MEANT EVERYWHERE."],
        swallowed: ["IT IS DARK. THERE IS A STREET."],
        spat: ["THEY ONLY HAVE ONE LAMP IN THERE."],
      },
      coffee: {
        stops: ["MIND THE CUPS.", "NOW IT'S ON THE COOKIES."],
        shoved: ["I'M LATE FOR THE MEETING.", "THE MEETING NEEDS ME.", "I SPILLED THE MINUTES."],
        runs: ["HOT COFFEE COMING THROUGH.", "THEY STARTED WITHOUT ME."],
        hopped: ["THE LID STAYS ON.", "THAT PAW WAS COLD."],
        swallowed: ["THEN THEY GET COFFEE INSTEAD."],
        spat: ["THEY ONLY DRINK TEA IN THERE."],
      },
      places: [
        "_HE WON. THE PRIZE IS A CHAIR. HE IS SITTING ON IT.",
        "_SOMEBODY WAS FASTER. NOBODY KNOWS WHERE TO.",
        "_TWO WERE FASTER. HE HAD THE BETTER SEAT.",
        "_ALL OF THEM WERE FASTER. NONE OF THEM GOT TO SPIN.",
      ],
    },

    hits: {
      ...one.hits,
      point: ["_IT WAS A NOTE FOR THE CHAIR. HE IS THE CHAIR.", "_THEY VOTED ON HIM AGAIN. HE WON AGAIN."],
      member: ["_IT WANTED A PAW ON ITS SHOULDER.", "_IT ASKED HIM HOW TO END A MEETING. HE BARKED."],
      sprinkler: ["_THE LAWN HAD TURNED THE WATER ON ITSELF."],
      snake: ["_IT WAS WAITING FOR ITS MOWER.", "_IT WAS SAYING GOODBYE TO THE LAWN."],
      mower: ["_NOBODY IN THE SEAT. ONE SHOE ON THE PEDAL."],
      robot: ["_IT WAS IN A HURRY TO KNEEL.", "_ITS SIGN SAYS NO DOGS. IT NEVER LOOKS UP FROM IT."],
      pot: ["_IT MOVED TO THE BAG FOR THE QUIET."],
      coffee: ["_IT RAINED COFFEE. THE TOWN LIKES IT."],
      laser: ["_A SMALL DOT. THE BIG ONE MUST BE CLOSE.", "_THE ROBOTS TOOK NOTES."],
      vacuum: ["_THERE IS A TOWN IN THAT ONE, TOO. SMALLER HATS.", "_A BAG IN A BAG. HE HAS BEEN IN BOTH."],
      angry: ["_SOMEBODY SMALLER IS MAKING COFFEE IN THERE."],
    },

    mail: [
      ["TO: ALL STAFF", "HEAD OFFICE IS IN THE BAG NOW. PLEASE USE THE HOSE."],
      ["FROM: SECURITY", `A DOG BLEW UP ${number === 3 ? "BOTH OF OUR BASES" : `${number - 1} BASES`}. WE FEEL SAFE IN HERE.`],
      ["FROM: THE MAYOR", "WE HAVE A STREET NOW. PLEASE LOOK BOTH WAYS."],
      ["TO: THE MAYOR", "A CHAIR IS ROLLING UP AND DOWN IT. IT IS EMPTY."],
      ["FROM: THE ALIENS", "WE GAVE OUR CHAIR A CHAIR. NOW BOTH ARE GONE."],
      ["TO: THE ALIENS", "THEN WHO IS RUNNING THE MEETING?"],
      ["FROM: THE ALIENS", "NOBODY. IT WON'T STOP. PLEASE SEND THE DOG."],
      ["TO: THE DIRECTOR", "DID YOU SAY THE WORD OR NOT?"],
      ["FROM: THE DIRECTOR", "COME BY THE SHOP. I'M SITTING DOWN."],
      ["TO: ALL STAFF", "PLEASE COUNT YOUR SHOES."],
      ["FROM: THE GARDENER", "THE LAWN RETURNED MY RAKE. IT KEPT MY BOOTS."],
      drives ? ["FROM: THE SNAKES", "YOU CAN HAVE THE MOWER BACK. IT NEEDS GAS."] : ["FROM: THE SNAKES", "THE LAWN IS SO NEAT LATELY. WE ARE WORRIED."],
      ["FROM: THE ROBOTS", "WE FOUND THE BIGGEST DOT. IT HAS A SIGN ON IT."],
      ["TO: ALL STAFF", "THE PIANO IS OUT OF TUNE."],
      ["FROM: THE PIANO", "I KNOW."],
      ["TO: JUKENZIE", "PLEASE DON'T BITE ANYTHING. (RETURNED: NOT AT HOME.)"],
    ],
  };
}
