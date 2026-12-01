// The schools in English (minest): the words over src/school/schools.ts, by school id and skill id. Colours,
// icons, building roles and the right answers stay there, so a question's options are in the same order here.

import { SCHOOLS, type School, type Skill } from './schools';

export type { School, Skill } from './schools';

interface SkillWords {
  name: string;
  lesson: string;
  /** [question, its four options] twice, in the order of schools.ts. */
  quiz: readonly (readonly [q: string, options: readonly string[]])[];
}
interface SchoolWords {
  motto: string;
  build: string;
  skills: Readonly<Record<string, SkillWords>>;
}

const HALL = 'Build a house of at least 9 cells (say 3 × 3) and 3 or more storeys: it grows into a university hall with a small bell cupola on its roof. ';

export const EN: Readonly<Record<string, SchoolWords>> = {
  mit: {
    motto: 'Mens et Manus · Mind and Hand',
    build: HALL + 'Then raise a 5-storey tower beside it as the clock tower.',
    skills: {
      'mit-code': {
        name: 'Coding: loops and conditions',
        lesson: 'Programs decide with two things. A loop makes the computer do something many times (“repeat 3 times: print hi”). A condition makes it choose (“if the score is 60 or more, show Pass, otherwise show Fail”). Most programs are loops and conditions put together.',
        quiz: [
          ['How many times does “repeat 3 times { print hi }” print hi?', ['0 times', '3 times', 'Once', '4 times']],
          ['“If score ≥ 60 show Pass, otherwise show Fail.” The score is 59. What shows?', ['Fail', 'Pass', 'Nothing', '59']],
        ],
      },
      'mit-ohm': {
        name: 'Circuits: Ohm’s law',
        lesson: 'Voltage U, current I and resistance R are tied by U = I × R. With the same resistance, more voltage means more current; with the same voltage, more resistance means less current. A 9-volt battery across 3 ohms gives 9 ÷ 3 = 3 amps.',
        quiz: [
          ['12 volts across 4 ohms: what is the current?', ['48 A', '8 A', '16 A', '3 A']],
          ['The resistance stays the same and the voltage doubles. The current…', ['stays the same', 'drops to 0', 'doubles', 'halves']],
        ],
      },
      'mit-robot': {
        name: 'Robots: sense, think, act',
        lesson: 'A robot has three parts. Sensors sense (camera, ultrasonic range finder, touch switch), the controller thinks (it runs a program and decides), and actuators act (motors, servos, speakers). An ultrasonic sensor sends out a sound and times the echo to learn how far away things are.',
        quiz: [
          ['How does a robot vacuum “know” there is a wall ahead?', ['Its wheels', 'Its sensors', 'Its motors', 'Its battery']],
          ['The motor that turns a robot’s wheels is…', ['an actuator', 'a sensor', 'a controller', 'a program']],
        ],
      },
    },
  },
  harvard: {
    motto: 'Veritas · Truth',
    build: HALL + 'Set four of them round an open lawn: the lawn is Harvard Yard.',
    skills: {
      'harvard-econ': {
        name: 'Economics: supply and demand',
        lesson: 'Supply and demand set a price together. When there is less of something and just as many people want it, its price tends to rise. The higher the price, the less people usually want to buy. In a year with a poor strawberry harvest, strawberries are dear.',
        quiz: [
          ['The strawberry harvest is poor and demand is unchanged. The price usually…', ['falls', 'stays the same', 'becomes free', 'rises']],
          ['A product’s price goes up. The amount people want to buy usually…', ['stays the same', 'doubles', 'goes down', 'goes up']],
        ],
      },
      'harvard-speech': {
        name: 'Public speaking',
        lesson: 'A good talk opens with a question or a story, makes about three points clearly with an example for each, and closes by coming back to the opening question. When you want to say “um…”, a one-second pause is stronger than filling the silence.',
        quiz: [
          ['You are about to say “um…” in a talk. What is better?', ['Look at your phone', 'Pause', 'Speak faster', 'Repeat the last sentence']],
          ['About how many main points should a talk have?', ['About three', 'As many as possible', 'More than ten', 'None']],
        ],
      },
      'harvard-nego': {
        name: 'Negotiation: interests and BATNA',
        lesson: 'The Harvard Negotiation Project (“Getting to Yes”) teaches: separate the people from the problem, and look at what each side really wants (interests), not what it says it demands (positions). Your BATNA is your best alternative to a negotiated agreement; the better it is, the less you fear walking away. Two people want one orange: one wants the juice, the other the peel for a cake. Seeing the interests, both get what they need.',
        quiz: [
          ['What is a BATNA?', ['The other side’s lowest price', 'The first clause of a contract', 'The time of the negotiation', 'Your best alternative if there is no agreement']],
          ['Two people want one orange: one to make juice, one to use the peel in a cake. What is best?', ['The stronger one takes it', 'Throw it away', 'One takes the flesh, the other the peel', 'Cut it in half']],
        ],
      },
    },
  },
  oxford: {
    motto: 'Dominus Illuminatio Mea · The Lord is my light',
    build: HALL + 'Raise two towers beside it that do not touch each other, like Oxford’s spires.',
    skills: {
      'oxford-debate': {
        name: 'Oxford-style debate',
        lesson: 'An Oxford-style debate is about a “motion”. One side speaks for it and the other against, taking turns and answering questions. The audience votes before and after. The winner is not the side with more votes but the side that changed more minds.',
        quiz: [
          ['What is the topic of an Oxford-style debate called?', ['The vote', 'The motion', 'The slogan', 'The title']],
          ['How is the winner of an Oxford-style debate decided?', ['By the change in votes before and after', 'By who is louder', 'By who speaks longer', 'By drawing lots']],
        ],
      },
      'oxford-socratic': {
        name: 'Socratic questioning',
        lesson: 'Socrates did not hand out answers; he kept asking: “What do you mean by fair?” “What is your evidence?” “What if it were the other way round?” Questions make a vague idea clear and show gaps you had not seen. Oxford tutorials often work this way.',
        quiz: [
          ['Which is most like a Socratic question?', ['“The answer is B.”', '“Stop asking and do it.”', '“This one is too easy.”', '“What exactly do you mean by ‘fair’?”']],
          ['What is the main aim of Socratic questioning?', ['To prove the teacher is the best', 'To memorise the model answer', 'To test and clarify ideas', 'To end the discussion quickly']],
        ],
      },
      'oxford-lit': {
        name: 'English literature: the sonnet',
        lesson: 'A Shakespearean sonnet has 14 lines: three groups of four and a closing couplet. Most lines have ten syllables, alternating light and heavy: iambic pentameter. “To be, or not to be” comes from Shakespeare’s tragedy Hamlet.',
        quiz: [
          ['How many lines are in a sonnet?', ['12', '14', '4', '8']],
          ['Which work does “To be, or not to be” come from?', ['Hamlet', 'Romeo and Juliet', 'Harry Potter', 'Robinson Crusoe']],
        ],
      },
    },
  },
  cambridge: {
    motto: 'Hinc lucem et pocula sacra · From here, light and sacred draughts',
    build: HALL + 'Set it by the river and put a chapel next to it.',
    skills: {
      'cam-newton': {
        name: 'Newton’s laws of motion',
        lesson: 'Newton, of Trinity College, Cambridge, set out three laws. One: with no net force, a thing stays still or keeps moving steadily in a straight line (inertia). Two: F = m × a, so the same push gives a heavier thing less acceleration. Three: action and reaction are equal and opposite, so a rocket that pushes gas down is pushed up.',
        quiz: [
          ['A rocket pushes gas down and flies up. This shows…', ['the first law: inertia', 'universal gravitation', 'conservation of energy', 'the third law: action and reaction']],
          ['With the same push, an object’s mass doubles. Its acceleration…', ['stays the same', 'drops to 0', 'halves', 'doubles']],
        ],
      },
      'cam-calc': {
        name: 'Calculus: what a derivative means',
        lesson: 'A derivative is “how fast it is changing”: the slope of the tangent at a point on a curve. The derivative of position over time is velocity; the derivative of velocity is acceleration. The derivative of y = x² is 2x, so at x = 3 the rate of change is 6.',
        quiz: [
          ['What is the derivative of position with respect to time?', ['Temperature', 'Velocity', 'Mass', 'Area']],
          ['What is the derivative of y = x² at x = 3?', ['6', '9', '3', '2']],
        ],
      },
      'cam-dna': {
        name: 'The DNA double helix',
        lesson: 'In 1953 Watson and Crick, at the Cavendish Laboratory in Cambridge, proposed the double helix structure of DNA (Rosalind Franklin’s X-ray work was key evidence). The two strands are held together by base pairs: A pairs with T, and C with G.',
        quiz: [
          ['In DNA, which base pairs with A?', ['C', 'G', 'A', 'T']],
          ['What shape is DNA?', ['A single straight strand', 'A ring', 'A double helix', 'A cube']],
        ],
      },
    },
  },
  stanford: {
    motto: 'Die Luft der Freiheit weht · The wind of freedom blows',
    build: HALL + 'Lay a plaza in front and raise a tower of 5 or more storeys beside it, like Hoover Tower.',
    skills: {
      'stan-design': {
        name: 'Design thinking',
        lesson: 'Design thinking at Stanford’s d.school has five steps: empathise (understand the people who will use it), define (state the problem), ideate (think of many ideas), prototype (make a quick rough version) and test (let people try it, then improve). A rough prototype is cheap; the earlier you test it, the fewer wrong turns.',
        quiz: [
          ['What is the first step of design thinking?', ['Sell the product', 'Empathise', 'Test', 'Prototype']],
          ['Why start with a rough prototype?', ['To test and improve early at low cost', 'Because you cannot make a nice one', 'To skip testing', 'Because the prototype is the final product']],
        ],
      },
      'stan-mvp': {
        name: 'Startups: the minimum viable product',
        lesson: 'An MVP (minimum viable product) uses the fewest features that can answer “does anyone really want this?” If you want to open a tea shop, selling one kind of tea at a weekend stall and listening to customers is smarter than fitting out a big shop first.',
        quiz: [
          ['What is an MVP closest to?', ['The product with the most features', 'The most expensive product', 'The last version', 'Testing an idea with the fewest features']],
          ['You want to open a tea shop. Which is most like an MVP?', ['Make 50 flavours first', 'Film an advert first', 'Sell one tea at a weekend stall and see', 'Rent and fit out three floors']],
        ],
      },
      'stan-ai': {
        name: 'AI: supervised learning',
        lesson: 'Supervised learning teaches a computer with labelled examples: show it many photos marked “cat” or “dog” and it learns the pattern, then recognises new photos. Keep some data it has never seen (a test set) to check it. Doing well only on the training examples and badly on new ones is called overfitting; it is like learning by rote.',
        quiz: [
          ['Training a model on many photos labelled cat or dog is…', ['data deletion', 'supervised learning', 'unsupervised learning', 'drawing by hand']],
          ['A model is accurate on its training data and poor on new data. This is called…', ['overfitting', 'undercharging', 'acceleration', 'a regular expression']],
        ],
      },
    },
  },
  tsinghua: {
    motto: 'Self-discipline and social commitment',
    build: HALL + 'On the path to it, build an arch (two pillars with a block on top): that is the Old Gate.',
    skills: {
      'thu-truss': {
        name: 'Structures: why triangles are stable',
        lesson: 'Three sticks nailed into a triangle keep their shape when pushed; four nailed into a square lean over. That is why bridge trusses, bicycle frames and roofs are full of triangles: engineers use them to spread a load among the bars.',
        quiz: [
          ['Why are bridge trusses and bicycle frames made of triangles?', ['Triangles look nice', 'Triangles use the least paint', 'A rule says so', 'Triangles are stable and keep their shape']],
          ['Push hard on a square frame made of four nailed sticks. It…', ['becomes a triangle', 'gets longer', 'changes shape', 'does not move at all']],
        ],
      },
      'thu-dougong': {
        name: 'Architecture: dougong brackets',
        lesson: 'Dougong are the wooden brackets between the columns and the roof beams of old Chinese buildings. They step outward layer by layer, carrying the weight of the big roof to the columns and letting the eaves reach further out. Liang Sicheng founded Tsinghua’s architecture department; he and Lin Huiyin deciphered the Song-dynasty manual Yingzao Fashi and studied many old buildings.',
        quiz: [
          ['Where are dougong found in an old building?', ['At the top of the roof', 'Between the columns and the roof beams', 'Under the foundations', 'On the doors']],
          ['Which architect founded Tsinghua’s architecture department and studied the Yingzao Fashi?', ['Liang Sicheng', 'Lu Ban', 'Zhan Tianyou', 'Qian Xuesen']],
        ],
      },
      'thu-run': {
        name: 'Sport: running well',
        lesson: 'Tsinghua has a saying: “no sport, no Tsinghua”. To run well, warm up for 5–10 minutes, run at a pace where you can still talk (aerobic), and stretch afterwards. A rough guess of maximum heart rate is 220 minus your age; easy running is about 60–70% of it.',
        quiz: [
          ['By “220 − age”, what is a 12-year-old’s maximum heart rate, roughly?', ['232', '120', '180', '208']],
          ['What should you do before a run?', ['Sprint at once', 'Lie down', 'Warm up', 'Eat until you are full']],
        ],
      },
    },
  },
  pku: {
    motto: 'Freedom of thought, openness to all',
    build: HALL + 'Dig a lake beside it and raise a tall tower on the shore: that is Boya Pagoda.',
    skills: {
      'pku-poem': {
        name: 'Classical Chinese verse',
        lesson: 'A jueju has four lines and a lüshi has eight; lines have five characters or seven. Li Bai’s “Quiet Night Thought” (床前明月光) is a five-character jueju; Du Fu’s “Climbing High” (登高) is a seven-character lüshi. A lüshi follows tone patterns, and its two middle couplets are parallel.',
        quiz: [
          ['“Quiet Night Thought” (床前明月光，疑是地上霜…) is a…', ['five-character lüshi', 'five-character jueju', 'seven-character lüshi', 'seven-character jueju']],
          ['How many lines does a seven-character lüshi have?', ['8', '4', '7', '14']],
        ],
      },
      'pku-history': {
        name: 'Chinese history: the dynasties',
        lesson: 'Roughly in order: Xia, Shang, Zhou, Qin, Han, Three Kingdoms, Jin, Northern and Southern, Sui, Tang, Five Dynasties and Ten Kingdoms, Song, Yuan, Ming, Qing. The First Emperor of Qin united the six states; the Han came next.',
        quiz: [
          ['Which dynasty came after the Qin?', ['Tang', 'Zhou', 'Song', 'Han']],
          ['What comes after “Tang, Song, Yuan”?', ['Sui', 'Qin', 'Ming', 'Han']],
        ],
      },
      'pku-lunyu': {
        name: 'Classics: the Analects',
        lesson: 'The Analects record the words and deeds of Confucius and his students. “To learn and to practise in due time, is that not a joy?” “When three walk together, one can be my teacher”: there is always someone to learn from. “Do not do to others what you would not want done to you.”',
        quiz: [
          ['Where does “To learn and to practise in due time, is that not a joy?” come from?', ['The Book of Songs', 'The Analects', 'The Three Character Classic', 'Journey to the West']],
          ['What does “己所不欲，勿施于人” mean?', ['Do not do to others what you would not want done to you', 'Take everything you want', 'Do not touch other people’s things', 'Do not eat other people’s food']],
        ],
      },
    },
  },
  middle: {
    motto: 'Learn widely · Ask closely · Think carefully',
    build: 'Build a house of 2–3 storeys and 4–16 cells right by a path, leave 6 or more cells of open grass beside it and fence them in: it becomes a high school.',
    skills: {
      'mid-eq': {
        name: 'Linear equations in one unknown',
        lesson: 'Solve 2x + 3 = 11: take 3 from both sides to get 2x = 8, then divide both sides by 2 to get x = 4. The rule: an equation stays true when you add, subtract or multiply both sides by the same number, or divide both by the same number that is not 0.',
        quiz: [
          ['3x − 5 = 10. What is x?', ['3', '15', '−5', '5']],
          ['When solving an equation, you may…', ['add different numbers to each side', 'divide both sides by 0', 'divide both sides by the same non-zero number', 'change only the left side']],
        ],
      },
      'mid-photo': {
        name: 'Biology: photosynthesis',
        lesson: 'In their chloroplasts, green plants use light to turn carbon dioxide and water into organic matter such as glucose, and give off oxygen. That is why forests are called “the lungs of the Earth”.',
        quiz: [
          ['Which gas does photosynthesis give off?', ['Hydrogen', 'Oxygen', 'Carbon dioxide', 'Nitrogen']],
          ['Where in the cell does photosynthesis mainly happen?', ['The chloroplasts', 'The nucleus', 'The mitochondria', 'The cell wall']],
        ],
      },
      'mid-english': {
        name: 'English: the present continuous',
        lesson: 'The present continuous says what is happening now: am / is / are + verb-ing. I am reading. She is running. They are playing football now. Short words ending in one vowel and one consonant double that consonant: run → running, swim → swimming.',
        quiz: [
          ['They ___ playing football now.', ['is', 'am', 'be', 'are']],
          ['What is the -ing form of run?', ['runninng', 'runs', 'running', 'runing']],
        ],
      },
    },
  },
  primary: {
    motto: 'Study well and improve every day',
    build: 'Build a one-storey house of 3–9 cells right by a path, leave 4 or more cells of open grass beside it and fence them in: it becomes a primary school.',
    skills: {
      'pri-pinyin': {
        name: 'Chinese pinyin',
        lesson: 'Pinyin has 23 initials, 24 finals and 16 whole-syllable readings. There are four tones: first ā level, second á rising, third ǎ dipping, fourth à falling. 妈 mā (mum), 麻 má (hemp), 马 mǎ (horse), 骂 mà (scold).',
        quiz: [
          ['Which tone is 妈 mā?', ['Fourth', 'First', 'Second', 'Third']],
          ['How many initials does pinyin have?', ['23', '26', '10', '24']],
        ],
      },
      'pri-times': {
        name: 'Times tables',
        lesson: 'The times table from 1 × 1 to 9 × 9 is worth knowing by heart: 3 × 7 = 21, 7 × 8 = 56, 9 × 9 = 81. One fact gives you its mirror: 6 × 9 and 9 × 6 are both 54.',
        quiz: [
          ['7 × 8 = ?', ['54', '63', '48', '56']],
          ['9 × 6 = ?', ['45', '63', '54', '56']],
        ],
      },
      'pri-clock': {
        name: 'Telling the time',
        lesson: 'On a clock the short hand shows hours and the long hand minutes. One full turn of the minute hand is 60 minutes, one hour; meanwhile the hour hand moves one big step. Minute hand at 12 and hour hand at 3 is exactly 3 o’clock.',
        quiz: [
          ['The minute hand is at 12 and the hour hand at 3. What time is it?', ['3:12', '3:00', '12:15', '12:03']],
          ['How many minutes are in an hour?', ['60', '100', '24', '30']],
        ],
      },
    },
  },
  kinder: {
    motto: 'Learning through play',
    build: 'Build a small one-storey house of 1–2 cells right by a path, leave 4 or more cells of open grass beside it and fence them in, and plant 2 or more trees within 3 cells: it becomes a kindergarten.',
    skills: {
      'kin-color': {
        name: 'Colours: the three primaries',
        lesson: 'Red, yellow and blue are the primary colours of paint. Red + yellow = orange, yellow + blue = green, red + blue = purple. Mix all three and you get a very dark brown.',
        quiz: [
          ['What do yellow and blue make?', ['Purple', 'Orange', 'White', 'Green']],
          ['Which of these is a primary colour of paint?', ['Purple', 'Orange', 'Red', 'Green']],
        ],
      },
      'kin-count': {
        name: 'Counting',
        lesson: 'To count things, point at them one by one, missing none and repeating none. The last number you say is how many there are. Comparing: 7 is 3 more than 4.',
        quiz: [
          ['🍎🍎🍎🍎🍎 How many apples are there?', ['3', '5', '4', '6']],
          ['Which is more, 7 or 4, and by how many?', ['7 is more, by 3', '4 is more, by 3', 'They are the same', '7 is more, by 11']],
        ],
      },
      'kin-wash': {
        name: 'Washing hands in seven steps',
        lesson: 'Rub your palms, the backs of your hands, between your fingers, the backs of your fingers, your thumbs, your fingertips and your wrists. Rub with soap for at least 20 seconds, then rinse under running water.',
        quiz: [
          ['What do you rub first in the seven steps?', ['Wrists', 'Fingertips', 'Elbows', 'Palms']],
          ['How long should you rub with soap, at least?', ['5 minutes', 'No need to rub', '20 seconds', '2 seconds']],
        ],
      },
    },
  },
  music: {
    motto: 'Let the heart sing',
    build: 'A house of 2 or more cells with a tower of 3 or more blocks rising out of its side: it becomes a chapel, which is the music school.',
    skills: {
      'mus-staff': {
        name: 'Reading the staff',
        lesson: 'A staff has five lines and four spaces, counted from the bottom up. In the treble clef, the note on the first ledger line below is middle C (do), the first line is E (mi) and the second line is G (sol).',
        quiz: [
          ['How many lines does a staff have?', ['7', '5', '4', '6']],
          ['In the treble clef, which note is on the first ledger line below?', ['C (do)', 'G (sol)', 'A (la)', 'F (fa)']],
        ],
      },
      'mus-beat': {
        name: 'Beats and notes',
        lesson: 'In 4/4 time each bar has 4 beats and a quarter note is one beat; a half note is 2 beats, a whole note 4 and an eighth note half a beat. 3/4 time has 3 beats a bar; a waltz goes “strong, weak, weak”.',
        quiz: [
          ['In 4/4 time, how many beats is a whole note?', ['1 beat', '2 beats', 'Half a beat', '4 beats']],
          ['How many beats are in a bar of 3/4 time?', ['2', '6', '3', '4']],
        ],
      },
      'mus-scale': {
        name: 'The major scale',
        lesson: 'The C major scale, do re mi fa sol la ti do, is all white keys on a piano. The steps are whole, whole, half, whole, whole, whole, half: mi–fa and ti–do are half steps and the rest are whole.',
        quiz: [
          ['In the C major scale, which two pairs are half steps apart?', ['All of them', 'mi–fa and ti–do', 'do–re and sol–la', 're–mi and la–ti']],
          ['Which note of the scale is sol?', ['The 5th', 'The 3rd', 'The 4th', 'The 7th']],
        ],
      },
    },
  },
  sea: {
    motto: 'See the way, come home safe',
    build: 'Within 2 cells of the sea, stack 4 or more Auto blocks with no other building touching them: a lighthouse grows, with the sea school inside.',
    skills: {
      'sea-compass': {
        name: 'The compass',
        lesson: 'The N of a compass points north (magnetic north). A heading is an angle: north 0°, east 90°, south 180°, west 270°. Facing north, south is behind you, east on your right and west on your left.',
        quiz: [
          ['Which direction is a heading of 90°?', ['North', 'South', 'West', 'East']],
          ['You stand with your back to the north. You are facing…', ['west', 'north', 'south', 'east']],
        ],
      },
      'sea-knot': {
        name: 'Knots: the bowline',
        lesson: 'The bowline is called “the king of knots”. It makes a fixed loop at the end of a rope that does not tighten under load and is easy to undo; sailors use it to moor boats and rescue people. The rhyme: the rabbit comes out of its hole, goes round the tree and back down the hole.',
        quiz: [
          ['Which knot is called “the king of knots”?', ['The reef knot', 'The bowline', 'The overhand knot', 'The bow']],
          ['What is special about a bowline?', ['Its loop does not tighten under load and is easy to undo', 'It tightens until it cannot be undone', 'It is only for shoelaces', 'It falls apart at a pull']],
        ],
      },
      'sea-tide': {
        name: 'Tides',
        lesson: 'Tides are mainly caused by the pull of the Moon (and the Sun). Many shores have about two high and two low tides a day. At new moon and full moon the pulls of the Sun and Moon add up and the tides are largest: spring tides.',
        quiz: [
          ['What mainly causes the tides?', ['Wind', 'Fish swimming', 'Rain', 'The pull of the Moon']],
          ['When do spring tides usually come?', ['Every Monday', 'Only in winter', 'At new moon and full moon', 'At first quarter']],
        ],
      },
    },
  },
};

/** The schools in a language: Chinese as they are written, English words for any other. */
export function schoolsIn(lang: string): readonly School[] {
  if (lang === 'zh') return SCHOOLS;
  return SCHOOLS.map((s): School => {
    const w = EN[s.id]!;
    return {
      ...s,
      name: s.en,
      motto: w.motto,
      build: w.build,
      skills: s.skills.map((k): Skill => {
        const kw = w.skills[k.id]!;
        return { ...k, name: kw.name, lesson: kw.lesson, quiz: k.quiz.map((q, i) => ({ q: kw.quiz[i]![0], options: kw.quiz[i]![1], a: q.a })) };
      }),
    };
  });
}
