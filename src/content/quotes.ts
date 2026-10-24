import type { Quote } from '../domain/quotes'

/**
 * Real quotes with their real attribution, each followed by a deadpan gym punchline.
 * Keep `text` and `author` accurate; the joke lives only in `twist`. Skip quotes whose
 * attribution is disputed, however famous.
 */
export const quotes: Quote[] = [
  {
    text: 'Practice like you’ve never won, play like you’ve never lost.',
    author: 'Michael Jordan',
    twist: 'Warm up like a beginner. Lift like you mean it.',
  },
  {
    text: 'I’ve failed over and over and over again in my life. And that is why I succeed.',
    author: 'Michael Jordan',
    twist: 'Failed reps still count. Bro science says so.',
  },
  {
    text: 'Everybody has a plan until they get punched in the mouth.',
    author: 'Mike Tyson',
    twist: 'Everybody has a program until week three.',
  },
  {
    text: 'The Iron never lies to you.',
    author: 'Henry Rollins',
    source: 'Iron and the Soul',
    twist: 'The gym mirror, on the other hand, is very generous.',
  },
  {
    text: 'Two hundred pounds is always two hundred pounds.',
    author: 'Henry Rollins',
    source: 'Iron and the Soul',
    twist: 'Unless you’re telling someone at a party. Then it was two-twenty.',
  },
  {
    text: 'Everybody wants to be a bodybuilder, but don’t nobody want to lift no heavy-ass weights.',
    author: 'Ronnie Coleman',
    twist: 'Everybody wants the arms. Nobody wants the legs.',
  },
  {
    text: 'Yeah buddy! Light weight, baby!',
    author: 'Ronnie Coleman',
    twist: 'Said before the set. Never during.',
  },
  {
    text: 'Ain’t nothin’ but a peanut.',
    author: 'Ronnie Coleman',
    twist: 'Everything is a peanut once the pre-workout kicks in.',
  },
  {
    text: 'The last three or four reps is what makes the muscle grow.',
    author: 'Arnold Schwarzenegger',
    source: 'Pumping Iron',
    twist: 'The first eight are just the warm-up.',
  },
  {
    text: 'The mind is the limit.',
    author: 'Arnold Schwarzenegger',
    source: 'Pumping Iron',
    twist: 'Mind-muscle connection: established. Phone-muscle connection: also strong.',
  },
  {
    text: 'You miss 100% of the shots you don’t take.',
    author: 'Wayne Gretzky',
    twist: 'You miss 100% of the leg days you skip.',
  },
  {
    text: 'Float like a butterfly, sting like a bee.',
    author: 'Muhammad Ali',
    twist: 'Walk like you did legs yesterday.',
  },
  {
    text: 'It ain’t about how hard you hit. It’s about how hard you can get hit and keep moving forward.',
    author: 'Rocky Balboa',
    source: 'Rocky Balboa (2006)',
    twist: 'Also applies to the stairs the day after leg day.',
  },
  {
    text: 'Do. Or do not. There is no try.',
    author: 'Yoda',
    source: 'The Empire Strikes Back',
    twist: 'Do. Or do not. There is no half rep.',
  },
  {
    text: 'The impediment to action advances action. What stands in the way becomes the way.',
    author: 'Marcus Aurelius',
    source: 'Meditations',
    twist: 'What stands in the way is usually someone filming their set.',
  },
  {
    text: 'No great thing is created suddenly.',
    author: 'Epictetus',
    source: 'Discourses',
    twist: 'Neither are biceps. Give it a few years.',
  },
  {
    text: 'What does not kill me makes me stronger.',
    author: 'Friedrich Nietzsche',
    source: 'Twilight of the Idols',
    twist: 'He never tried twenty-rep squats.',
  },
  {
    text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
    author: 'Will Durant',
    source: 'The Story of Philosophy',
    twist: 'Showing up is the habit. The pump is a bonus.',
  },
  {
    text: 'The journey of a thousand miles begins with a single step.',
    author: 'Lao Tzu',
    source: 'Tao Te Ching',
    twist: 'The journey to the gym begins with finding your headphones.',
  },
  {
    text: 'If you have a body, you are an athlete.',
    author: 'Bill Bowerman',
    twist: 'If you have a shaker bottle, you are basically a bodybuilder.',
  },
  {
    text: 'Who’s gonna carry the boats?',
    author: 'David Goggins',
    twist: 'Whoever didn’t skip leg day.',
  },
  {
    text: 'To give anything less than your best is to sacrifice the gift.',
    author: 'Steve Prefontaine',
    twist: 'Even on a Monday, when every bench is taken.',
  },
  {
    text: 'Be water, my friend.',
    author: 'Bruce Lee',
    twist: 'Be water. Drink water. Ideally from a gallon jug.',
  },
  {
    text: 'No human is limited.',
    author: 'Eliud Kipchoge',
    twist: 'Except by the queue for the squat rack.',
  },
  {
    text: 'The credit belongs to the man who is actually in the arena, whose face is marred by dust and sweat and blood.',
    author: 'Theodore Roosevelt',
    source: 'Citizenship in a Republic',
    twist: 'And chalk. Mostly chalk.',
  },
  {
    text: 'Hard work beats talent when talent doesn’t work hard.',
    author: 'Tim Notke',
    twist: 'Consistency beats both. It’s just less fun to post about.',
  },
  {
    text: 'Discipline equals freedom.',
    author: 'Jocko Willink',
    source: 'Discipline Equals Freedom: Field Manual',
    twist: 'Freedom from the daily “should I go today?” debate.',
  },
  {
    text: 'Good.',
    author: 'Jocko Willink',
    twist: 'Missed the lift? Good. Now you know where you are.',
  },
  {
    text: 'It never gets easier, you just go faster.',
    author: 'Greg LeMond',
    twist: 'The weights never get lighter. You just add plates.',
  },
  {
    text: 'I hated every minute of training, but I said, “Don’t quit. Suffer now and live the rest of your life as a champion.”',
    author: 'Muhammad Ali',
    twist: 'Suffer now. Mention it in the changing room later.',
  },
  {
    text: 'I am the greatest.',
    author: 'Muhammad Ali',
    twist: 'Said after one PR. Fair enough, honestly.',
  },
  {
    text: 'Fall seven times, stand up eight.',
    author: 'Japanese proverb',
    twist: 'Fail the seventh rep. Get a spotter for the eighth.',
  },
  {
    text: 'Rome wasn’t built in a day.',
    author: 'Proverb',
    twist: 'Neither were calves. Some say they never are.',
  },
  {
    text: 'Ask not what your country can do for you — ask what you can do for your country.',
    author: 'John F. Kennedy',
    source: 'Inaugural address, 1961',
    twist: 'Ask not what the squat rack can do for you. Someone is curling in it.',
  },
  {
    text: 'That’s one small step for man, one giant leap for mankind.',
    author: 'Neil Armstrong',
    twist: 'Still more steps than most lifters’ cardio.',
  },
  {
    text: 'Veni, vidi, vici.',
    author: 'Julius Caesar',
    twist: 'I came, I saw, I took a mirror selfie.',
  },
  {
    text: 'Carpe diem.',
    author: 'Horace',
    source: 'Odes',
    twist: 'Seize the day. And a free squat rack, if you ever see one.',
  },
  {
    text: 'Fortune favours the bold.',
    author: 'Terence',
    source: 'Phormio',
    twist: 'And the ones who use a spotter.',
  },
  {
    text: 'It is not that we have a short time to live, but that we waste a lot of it.',
    author: 'Seneca',
    source: 'On the Shortness of Life',
    twist: 'Mostly between sets, scrolling.',
  },
  {
    text: 'The unexamined life is not worth living.',
    author: 'Socrates',
    source: 'Plato, Apology',
    twist: 'The unlogged set did not happen.',
  },
  {
    text: 'I think, therefore I am.',
    author: 'René Descartes',
    source: 'Discourse on the Method',
    twist: 'I lift, therefore I mention it.',
  },
  {
    text: 'Hell is other people.',
    author: 'Jean-Paul Sartre',
    source: 'No Exit',
    twist: 'Specifically the ones who don’t wipe the bench.',
  },
  {
    text: 'Slow and steady wins the race.',
    author: 'Aesop',
    source: 'The Tortoise and the Hare',
    twist: 'Three seconds down. Every rep.',
  },
  {
    text: 'Well done is better than well said.',
    author: 'Benjamin Franklin',
    source: 'Poor Richard’s Almanack',
    twist: 'Applies to reps. Not to chicken breast.',
  },
  {
    text: 'Genius is one percent inspiration and ninety-nine percent perspiration.',
    author: 'Thomas Edison',
    twist: 'Bring a towel for the ninety-nine percent.',
  },
  {
    text: 'Life is like riding a bicycle. To keep your balance you must keep moving.',
    author: 'Albert Einstein',
    source: 'letter to his son Eduard, 1930',
    twist: 'Most lifters will never find out. It’s cardio.',
  },
  {
    text: 'Stay hungry. Stay foolish.',
    author: 'Steve Jobs',
    source: 'Stanford commencement address, 2005',
    twist: 'Stay hungry. Chicken and rice at three o’clock.',
  },
  {
    text: 'You can’t stop the waves, but you can learn to surf.',
    author: 'Jon Kabat-Zinn',
    source: 'Wherever You Go, There You Are',
    twist: 'You can’t stop the soreness, but you can learn to take the stairs sideways.',
  },
  {
    text: 'To be, or not to be: that is the question.',
    author: 'William Shakespeare',
    source: 'Hamlet',
    twist: 'To bulk, or to cut: that is the question. Every January.',
  },
  {
    text: 'Once more unto the breach, dear friends, once more.',
    author: 'William Shakespeare',
    source: 'Henry V',
    twist: 'One more set. Then, obviously, one more.',
  },
  {
    text: 'Keep calm and carry on.',
    author: 'UK Ministry of Information',
    source: 'poster, 1939',
    twist: 'Farmer’s walks, ideally.',
  },
  {
    text: 'With great power comes great responsibility.',
    author: 'Uncle Ben',
    source: 'Spider-Man (2002)',
    twist: 'Re-rack your weights.',
  },
  {
    text: 'I’ll be back.',
    author: 'The Terminator',
    source: 'The Terminator (1984)',
    twist: 'Said every new member in January. Respect to the ones who meant it.',
  },
  {
    text: 'You’re gonna need a bigger boat.',
    author: 'Martin Brody',
    source: 'Jaws (1975)',
    twist: 'You’re gonna need a bigger shaker.',
  },
  {
    text: 'Life moves pretty fast. If you don’t stop and look around once in a while, you could miss it.',
    author: 'Ferris Bueller',
    source: 'Ferris Bueller’s Day Off (1986)',
    twist: 'Rest between sets, on the other hand, moves very slowly.',
  },
  {
    text: 'There’s no crying in baseball!',
    author: 'Jimmy Dugan',
    source: 'A League of Their Own (1992)',
    twist: 'Leg day is another matter.',
  },
  {
    text: 'Just keep swimming.',
    author: 'Dory',
    source: 'Finding Nemo (2003)',
    twist: 'Just keep lifting. Same idea, less chlorine.',
  },
  {
    text: 'Winter is coming.',
    author: 'Ned Stark',
    source: 'Game of Thrones',
    twist: 'So is hoodie season. Bulk accordingly.',
  },
]
