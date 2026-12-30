// What is told differently once he has been on the walk, from round four on. It
// was the only one, and he remembers it: from here on nobody says "no walk".
//   told: the texts of the round (two.js, three.js); number: which round it is
export default function after(told, number) {
  const head = !!told.word.director;
  return {
    ...told,
    word: {
      ...told.word,
      title: ["_HE HAS BEEN ON A WALK.", "_THERE MIGHT BE ANOTHER ONE."],
      won: `_${number} BASES. THE WALK WAS BETTER.`,
      lost: "_A LOUD DREAM. THE WALK WAS NOT A DREAM.",
      ...(head ? {
        director: ["YOU AGAIN. NICE.", "STILL NO SHOES."],
        met: "_THE DIRECTOR HAS NEW SOCKS. GOOD FOR THE DIRECTOR.",
        reward: "YOUR REWARD: ONE SHOE, STILL WARM.",
        rewarded: "_HE KNOWS WHO CAN USE IT.",
        prize: "shoe",
      } : { rewarded: "_IT STILL SPINS. THE LAWN DOES NOT SPIN." }),
    },
    chair: { ...told.chair, ...(head ? {} : { search: "_EVERYBODY RAISED A HAND. HE RAISED A PAW." }) },
    lawn: {
      ...told.lawn,
      guard: "_HE KNOWS THIS LAWN. THIS LAWN KNOWS HIM.",
      leans: "_THE LAWN IS LEANING HIS WAY. HE LEANED BACK.",
      lost: "_HE DREAMED OF THE WALK. THE LAWN DID, TOO.",
    },
    vacuum: { ...told.vacuum, ...(head ? { people: "_THE STREET IS LONGER NOW. SOMEBODY MUST HAVE WALKED ON IT." } : {}) },
    ...(told.race && { race: { ...told.race, starts: "_THE HOSE HAS GROWN. IT GETS FED." } }),
    hits: {
      ...told.hits,
      ...(head ? {} : {
        point: ["_IT HAD HIS NAME ON IT. SPELLED RIGHT."],
        snake: ["_IT WAS WAITING FOR A MOWER TO DRIVE.", "_IT SAID SSS. HE KNOWS WHAT IT MEANS NOW."],
        vacuum: ["_NICE TOWN IN THERE. THEY SHOWED HIM THE PIANO.", "_THE MAYOR SHOOK HIS PAW AND ASKED ABOUT THE LAWN."],
      }),
      bath: ["_HE IS CLEAN NOW. THE LAWN WON'T KNOW HIM."],
    },
  };
}
