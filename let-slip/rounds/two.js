// What the second round tells: the same stories as in one.js, a while later. The
// same names, the same two voices. Rounds after it tell it again, with a few
// words changed.
//   number: which round it is; past: what he did in the rounds before: how many
//   snakes, robots and hoses, what he found (see main.js). Some of them remember. A stage
//   played alone has no past.
import one from "./one.js";

export default function two(number = 2, past = {}) {
  const blown = number - 1, again = number > 2, { snakes = 0, robots = 0, drives = 0, hose = 0, finds = [] } = past, many = (n, one, more) => (n === 1 ? one : `${n} ${more}`);
  return {
    // The word. There is always another base.
    word: {
      title: ["_THE BASE IS GONE. THERE IS ANOTHER BASE.", "_SOMEBODY THERE MUST KNOW THE WORD."],
      present: "_ANOTHER PRESENT. ANOTHER BALL. GOOD MAIL.",
      ballBack: "_THE BALL CAME BACK. IT ALWAYS KNOWS WHERE HE IS.",
      days: ["BASES BLOWN UP", "BY A DOG SO FAR:"],
      count: [String(blown)],
      ban: ["NO DOGS.", "EXCEPT THE CHAIR."],
      heard: "_A NEW BASE. IT SMELLS OF THE OLD ONE.",
      ice: ["CAUTION: ICE", "SOMEBODY SENT US A MACHINE.", "IT DOES NOT STOP."],
      machine: "_HIS ICE MACHINE. IT STARTED WITHOUT HIM.",
      button: "_THE SAME BUTTON. MAYBE IT WORKS THIS TIME.",
      ball: "_A TENNIS BALL. THEY KNEW HE WAS COMING.",
      slipper: finds.includes("slipper") ? "_THE OTHER SLIPPER. NOW HE HAS THE PAIR." : "_A SLIPPER. ITS OWNER IS IN A BAG.",
      computer: finds.includes("handheld") ? "_THE TINY COMPUTER AGAIN. IT GOT HERE FIRST." : "_A TINY COMPUTER. IT WAS HERE THE WHOLE TIME.",
      missing: robots ? [`MISSING: ${many(robots, "1 ROBOT", "ROBOTS")}.`, "LAST SEEN: FLAT."] : ["ALL ROBOTS ARE WELL.", "HE MUST BE TIRED."],
      won: `_${number} BASES. ${number} BANGS. NO WALK.`,
      lost: "_A LOUD DREAM. NO LEASH IN IT.",
      reward: again ? "YOUR REWARD: YOU WERE ELECTED AGAIN. SAME CHAIR." : "YOUR REWARD: YOU WERE ELECTED. HERE IS THE CHAIR.",
      rewarded: again ? "_IT STILL SPINS. IT IS STILL NOT A WALK." : "_IT SPINS. IT IS NOT A WALK.",
      prize: "chair",
    },

    // The old chair is tired. They have found another one.
    chair: {
      waiting: "_THEY ARE ALL LOOKING AT HIM. MAYBE SOMEBODY HAS A BALL.",
      agenda: [again ? "THE NEW CHAIR LEFT AGAIN" : "THE OLD CHAIR IS TIRED", "WHO BARKED AT US LAST TIME", "HE HAS FOUR LEGS", "HE NEVER LISTENS. PERFECT.", "ALL IN FAVOR, RAISE A HAND"],
      parting: ["YOU HAVE MY VOTE.", "HE BARKED AT ME. LOVELY.", "I VOTED FOR THE EARS.", "SO STRICT. SO GOOD.", "THE LAWN VOTED, TOO.", "PLEASE LOOK AT ME ONCE."],
      cookies: "_A CART WITH COOKIES. NOT ONE OF THEM IS SHAPED LIKE A WALK.",
      snacks: ["I VOTED. I GET A COOKIE.", "ONE FOR THE ROAD.", "THE CANDIDATE PAID FOR THESE.", "TWO. DON'T TELL."],
      reads: ["IT'S READING IT.", "OH. THIS ONE IS FOR ME.", "IT ONLY SAYS HELLO.", "WHO WROTE THIS?"],
      away: "_THE CONE IS ON. NOW THEY ALL BOW.",
      gone: "_THE OLD CHAIR LEFT. IT LOOKED GLAD.",
      won: "THE VOTES ARE IN. ALL OF THEM.",
      search: "_EVERYBODY RAISED A HAND. NOBODY HAD A LEASH.",
      lost: "_HE DREAMED HE SAID SIT. THEY ALL SAT.",
      wanted: ["VOTE HERE.", "THERE IS ONE NAME."],
      barks: ["VOTERS: 39.", "VOTES: 40."],
      turns: ["THE NEW CHAIR", "WILL LAND HERE."],
      elected: ["THE NEW CHAIR", "IS ELECTED. PLEASE,", "SOMEBODY TELL HIM."],
      picture: "_SOMEBODY PAINTED A DOG. GOOD-LOOKING DOG.",
      office: ["THE CHAIR'S OFFICE", "IT HAS A BOWL."],
      oath: ["THE CHAIR SWEARS", "TO SIT."],
    },

    // It has come along, and it is learning something.
    lawn: {
      road: ["BASE: STRAIGHT ON", "THE LAWN IS EXPECTING YOU"],
      guard: "_THE SAME LAWN. IT WAVES. IT REMEMBERS HIM.",
      grass: ["PLEASE DON'T", "WAVE BACK"],
      water: ["WATER DOES NOT", "HELP ANYMORE"],
      wakes: ["IT CAN COUNT.", "HIDE YOUR FEET."],
      mow: ["PUT MOWN GRASS", "IN THE LOCKED SHED"],
      door: ["WE MOVED THE DOOR", "BACK. IT FOLLOWED."],
      knocks: ["WE HEARD IT KNOCK.", "WE ARE NOT HOME."],
      parting: ["YOU AGAIN.", "IT KNOWS YOUR NAME NOW.", "IT PRACTICES AT NIGHT.", "IT WANTS TO BORROW SHOES.", "IT GOT INSIDE ONCE.", "IT ASKED WHERE YOU LIVE.", "WE ARE MOVING OUT."],
      drives: ["THE SNAKE IS DRIVING.", "SEAT BELT ON. GOODBYE.", "FINALLY, A CAR.", "NO FEET. HOLD ON."],
      stalled: ["THE MOWER CAUGHT A COLD."],
      kinked: ["THE HOSE GAVE UP."],
      leans: "_THE LAWN IS LEARNING TO WALK. HE COULD COME ALONG.",
      lost: "_HE DREAMED THE LAWN TOOK HIM FOR A WALK. NICE LAWN.",
      sighs: ["_THE GRASS HELD ON TO THE BED. THREE MORE TURNS.", "_THE PAD MOVED OVER A LITTLE. THREE MORE TURNS."],
      warm: "_THE GRASS IS PETTING HIM. A LITTLE TO THE LEFT.",
      blade: ["GRASS FOUND INSIDE:", "ONE BLADE. IT WAVED."],
      inside: "_GRASS, INDOORS. SOMEBODY LEFT IT IN.",
    },

    // It's a town by now.
    vacuum: {
      month: ["EMPLOYEE OF THE MONTH"],
      winners: ["THE BAG IS FULL.", "THE BAG HAS A MAYOR."],
      kitchen: ["KITCHEN", "DON'T LEAVE POTS OUT.", "THE VACUUM IS HUNGRY."],
      full: ["STAFF MEETING AT 3,", "IN THE BAG."],
      bag: ["WE HAVE A MAYOR NOW.", "THE PIANO IS OUT OF TUNE.", "THE DIRECTOR OPENED A SHOP.", "WE VOTED, TOO.", "IT RAINED IN HERE.", "MIND THE NEW STREET.", "PLEASE KNOCK."],
      hot: ["IT'S HOT IN HERE.", "WHO BROUGHT THE COFFEE?", "COFFEE FOR EVERYBODY."],
      people: "_THERE IS A TOWN IN THE BAG. IT HAS NO PARK.",
      goodbye: ["THE BAG", "WILL WRITE."],
      adrift: ["WE CAN SEE STARS.", "CLOSE THE WINDOW."],
    },

    // More candles, more followers, fewer robots.
    dot: {
      day40: ["DAY 300:", "THE DOT TOUCHED UNIT 4.", "LUCKY UNIT 4."],
      day90: ["DAY 301:", "NOW THEY ALL", "WANT A TURN."],
      day200: ["DAY 302: IT SPOKE.", "IT SAID: SIT."],
      bite: "_THE ROBOTS WAIT FOR THE DOT. HE WOULD JUST EAT IT.",
      robots: ["THAT WASN'T THE DOT.", "I WAS NEXT IN LINE.", "TELL THE DOT I WAITED."],
      awe: ["THERE IT IS.", "MY TURN.", "I BROUGHT A CANDLE."],
      zapped: ["IT TOUCHED ME.", "SO WARM.", "THANK YOU, DOT."],
    },

    hits: {
      ...one.hits,
      point: ["_THEY THROW VOTES NOW. NONE OF THEM SAYS WALK.", "_IT HAD HIS NAME ON IT. SPELLED RIGHT."],
      member: ["_IT ONLY WANTED TO SHAKE A PAW.", "_IT CALLED HIM CHAIR. HE IS A DOG."],
      sprinkler: ["_THE LAWN DRINKS IT NOW. HE TRIED SOME, TOO."],
      snake: ["_IT WAS WAITING FOR A MOWER TO DRIVE.", "_IT SAID SSS AGAIN. STILL NOT WALK."],
      mower: ["_THE MOWER WENT AROUND A LUMP. THE LUMP WAVED.", "_STILL NOBODY IN THE SEAT. A SNAKE WOULD FIT."],
      robot: ["_IT WAS WAITING IN LINE FOR THE DOT. HE CUT IN."],
      pot: ["_IT WAS HIDING FROM THE VACUUM. SO WOULD HE."],
      coffee: ["_MORE COFFEE. STILL NO WATER BOWL."],
      laser: ["_HE HAD THE DOT. THEN THE DOT HAD HIM.", "_THE ROBOTS ARE JEALOUS. IT ONLY TICKLED."],
      vacuum: ["_NICE TOWN IN THERE. THEY SHOWED HIM THE PIANO.", "_THE MAYOR SHOOK HIS PAW. NO WALK."],
      angry: ["_SOMEBODY IN THE BAG IS MAKING COFFEE."],
      bath: ["_THE BATH WASN'T FROZEN. HE HAD HOPED."],
    },

    mail: [
      ["TO: ALL STAFF", blown === 1 ? "THE BASE BLEW UP. PLEASE USE THE OTHER BASE." : "THE BASE BLEW UP AGAIN. PLEASE USE THE NEXT ONE."],
      ["FROM: SECURITY", "IT WAS THE DOG. HE PRESSED THE BUTTON THAT SAYS DO NOT."],
      ["FROM: THE SNAKES", snakes ? `HE BARKED AT ${many(snakes, "ONE OF US", "OF US")}${hose ? " AND A HOSE" : ""}. WE WANT A QUIETER LAWN.` : "HE NEVER BARKED AT US. WE WERE A LITTLE HURT."],
      ["TO: THE GARDENER", "THE LAWN IS HERE, TOO. WHO PACKED IT?"],
      ["FROM: THE GARDENER", "NOBODY PACKED IT. IT CAME ON FOOT."],
      ["FROM: THE ALIENS", again ? "OUR CHAIR FLEW AWAY. WE ARE ELECTING HIM AGAIN." : "WE FOUND A NEW CHAIR. HE HAS FOUR LEGS."],
      ["TO: THE ALIENS", "HAS ANYBODY TOLD HIM?"],
      ["FROM: THE ALIENS", "WE TRIED. HE BARKED AT US. WE LOVED IT."],
      ["TO: THE DIRECTOR", finds.includes("slipper") ? "WE FOUND YOUR SLIPPER. SOMEBODY HAS CHEWED IT." : "YOUR SLIPPER WAS AT THE OLD BASE. SO WAS THE OLD BASE."],
      ["FROM: THE DIRECTOR", "KEEP IT. NOBODY WEARS SHOES IN THE BAG."],
      ["FROM: THE ROBOTS", "THE DOT CAME WITH US. PLEASE SEND CANDLES."],
      ["TO: ALL STAFF", "UNIT 4 STOOD IN THE DOT. NOBODY ELSE DO THAT."],
      drives ? ["TO: THE SNAKES", `PLEASE BRING BACK ${many(drives, "THE MOWER", "MOWERS")}. WE CAN SEE YOU.`] : ["FROM: THE ROBOTS", "WE HAVE STARTED A LINE."],
      ["FROM: THE KITCHEN", "THE VACUUM IS LOOKING AT THE COFFEE POTS."],
      ["TO: ALL STAFF", "SOMEBODY SENT US AN ICE MACHINE. HOW DO YOU TURN IT OFF?"],
      ["TO: JUKENZIE", "CONGRATULATIONS. (RETURNED: NOT AT HOME.)"],
    ],
  };
}
