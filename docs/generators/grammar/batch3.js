// Tanda 3: in/on/at, adverbios de frecuencia, comparativos. Uso: node batch3.js <topics.json>
const { topic, C, T, E, P, O, M, R, save } = require("./lib");

// ================= IN / ON / AT =================
topic("prepositions-time-place", "In, on, at (time and place)", "At 5, on Monday, in July; in the box, on the table, at the door.",
  [
    "Tiempo: **at** + hora y momentos (at 5, at night, at Christmas); **on** + días y fechas (on Monday, on 3 May, on my birthday); **in** + meses, años, estaciones y partes del día (in July, in 2006, in summer, in the morning). || The class starts **at** nine. || See you **on** Friday. || I was born **in** 2006.",
    "Excepciones: **at night**, pero **in the morning / afternoon / evening**; **on Monday morning** (día + parte del día = on). Sin preposición con **this, next, last, every**. || I sleep badly **at** night. || **on** Sunday afternoon || See you **next** week. (~~in next week~~)",
    "Lugar: **in** = dentro (in the box, in Madrid, in the kitchen); **on** = encima, tocando una superficie (on the table, on the wall, on the floor); **at** = un punto o sitio concreto (at the door, at the bus stop, at home, at work, at school). || The keys are **in** my bag. || There's a picture **on** the wall. || I'm **at** the station.",
    "Ciudades, países y direcciones: **in** + ciudad o país; **at** + dirección con número. Se llega **to** un sitio, pero **arrive in** una ciudad y **arrive at** un edificio. || She lives **in** Peru. || She lives **at** 24 King Street. || We arrived **at** the hotel. (~~arrived to~~)",
    "Transporte: **on** the bus / train / plane, **in** the car / a taxi, **by** bus / car / train (cómo vas). || I'm **on** the bus. || She's **in** the car. || We went **by** train.",
  ],
  [
    "Time: **at** + clock times and moments (at 5, at night, at Christmas); **on** + days and dates (on Monday, on 3 May, on my birthday); **in** + months, years, seasons and parts of the day (in July, in 2006, in summer, in the morning). || The class starts **at** nine. || See you **on** Friday. || I was born **in** 2006.",
    "Exceptions: **at night**, but **in the morning / afternoon / evening**; **on Monday morning** (day + part of the day = on). No preposition with **this, next, last, every**. || I sleep badly **at** night. || **on** Sunday afternoon || See you **next** week. (~~in next week~~)",
    "Place: **in** = inside (in the box, in Madrid, in the kitchen); **on** = on top, touching a surface (on the table, on the wall, on the floor); **at** = a point or a specific place (at the door, at the bus stop, at home, at work, at school). || The keys are **in** my bag. || There's a picture **on** the wall. || I'm **at** the station.",
    "Cities, countries and addresses: **in** + city or country; **at** + an address with a number. You go **to** a place, but **arrive in** a city and **arrive at** a building. || She lives **in** Peru. || She lives **at** 24 King Street. || We arrived **at** the hotel. (~~arrived to~~)",
    "Transport: **on** the bus / train / plane, **in** the car / a taxi, **by** bus / car / train (how you travel). || I'm **on** the bus. || She's **in** the car. || We went **by** train.",
  ]);
C("E", "The film starts ___ eight o'clock.", ["at", "on", "in"], "Hora: at.", "Clock time: at.");
C("E", "My birthday is ___ May.", ["in", "on", "at"], "Mes: in.", "Month: in.");
C("E", "See you ___ Monday!", ["on", "in", "at"], "Día: on.", "Day: on.");
C("E", "I was born ___ 2006.", ["in", "on", "at"], "Año: in.", "Year: in.");
C("E", "The keys are ___ the box.", ["in", "on", "at"], "Dentro: in.", "Inside: in.");
C("E", "The book is ___ the table.", ["on", "in", "at"], "Encima de una superficie: on.", "On top of a surface: on.");
C("E", "She is ___ home now.", ["at", "in", "on"], "At home (en casa).", "At home.");
C("E", "We go skiing ___ winter.", ["in", "on", "at"], "Estación del año: in.", "Season: in.");
T("E", "I get up ___ seven. (in / on / at)", ["at"], "Hora: at.", "Clock time: at.");
T("E", "The cat is ___ the sofa. (in / on / at)", ["on"], "Encima del sofá: on.", "On top of the sofa: on.");
T("E", "I live ___ Madrid. (in / on / at)", ["in"], "Ciudad: in.", "City: in.");
T("E", "We have English ___ Tuesdays. (in / on / at)", ["on"], "Días: on.", "Days: on.");
T("E", "There's milk ___ the fridge. (in / on / at)", ["in"], "Dentro de la nevera: in.", "Inside the fridge: in.");
E("E", "I'll see you in Friday.", "in", "Día: on Friday.", "Day: on Friday.");
E("E", "The party is on 9 o'clock.", "on", "Hora: at 9 o'clock.", "Clock time: at 9 o'clock.");
P("E", ["I study in the evening.", "I study on the evening.", "I study at the evening."], "Parte del día: in the evening.", "Part of the day: in the evening.");
P("E", ["Wait for me at the bus stop.", "Wait for me in the bus stop.", "Wait for me on the bus stop."], "Un punto concreto: at the bus stop.", "A specific point: at the bus stop.");
O("E", "My birthday is in July.", "Mes: in July.", "Month: in July.");
M("E", ["We met at", "We met on", "We met in"], ["midnight.", "Saturday.", "August."], "At + momento (midnight), on + día, in + mes.", "At + moment (midnight), on + day, in + month.");
R("E", "The meeting is at Monday. (Correct the sentence.)", ["The meeting is on Monday."], "Día: on Monday.", "Day: on Monday.");

C("M", "I don't sleep well ___ night.", ["at", "in", "on"], "At night (excepción: no in the night).", "At night (an exception: not in the night).");
C("M", "We met ___ the morning.", ["in", "at", "on"], "In the morning.", "In the morning.");
C("M", "See you ___ Saturday morning.", ["on", "in", "at"], "Día + parte del día: on.", "Day + part of the day: on.");
C("M", "There's a beautiful picture ___ the wall.", ["on", "in", "at"], "En una superficie (la pared): on.", "On a surface (the wall): on.");
C("M", "I'm ___ the bus. I'll be there in ten minutes.", ["on", "in", "by"], "On the bus (dentro de un transporte público).", "On the bus (inside public transport).");
C("M", "She came ___ car.", ["by", "in", "on"], "Cómo vienes, sin the: by car.", "How you come, with no the: by car.");
C("M", "There's someone ___ the door.", ["at", "in", "on"], "Un punto concreto: at the door.", "A specific point: at the door.");
C("M", "Christmas Day is ___ 25 December.", ["on", "in", "at"], "Fecha: on.", "Date: on.");
C("M", "I'll call you ___ the afternoon.", ["in", "on", "at"], "In the afternoon.", "In the afternoon.");
C("M", "My office is ___ the third floor.", ["on", "in", "at"], "Piso: on the third floor.", "Floor of a building: on the third floor.");
T("M", "I'm going to see her ___ my birthday. (in / on / at)", ["on"], "Un día concreto: on my birthday.", "A specific day: on my birthday.");
T("M", "Are you ___ work? (in / on / at)", ["at"], "At work (en el trabajo).", "At work.");
T("M", "We arrived ___ the airport late. (in / at)", ["at"], "Arrive at + edificio o sitio.", "Arrive at + a building or place.");
T("M", "She sat ___ the floor. (in / on / at)", ["on"], "En el suelo (superficie): on.", "On the floor (a surface): on.");
T("M", "He's ___ the car outside. (in / on)", ["in"], "In the car (coche, taxi).", "In the car (car, taxi).");
E("M", "I'll see you on the next week.", "on", "Con next no hay preposición: next week.", "With next there's no preposition: next week.");
E("M", "We met in the bus stop.", "in", "Un punto concreto: at the bus stop.", "A specific point: at the bus stop.");
P("M", ["I'll see you next Monday.", "I'll see you on next Monday.", "I'll see you in next Monday."], "Con next no hay preposición.", "With next there's no preposition.");
O("M", "I usually read in bed at night.", "In bed (en la cama), at night.", "In bed, at night.");
R("M", "I'm on the car. (Correct the sentence.)", ["I'm in the car.", "I am in the car."], "Coche y taxi: in.", "Car and taxi: in.");

C("H", "I'll be ready ___ five minutes.", ["in", "on", "at"], "In + tiempo = dentro de: in five minutes.", "In + time = after that time: in five minutes.");
C("H", "We arrived ___ London at midnight.", ["in", "at", "to"], "Arrive in + ciudad.", "Arrive in + city.");
C("H", "They arrived ___ the station.", ["at", "in", "to"], "Arrive at + edificio o sitio. Nunca arrive to.", "Arrive at + building or place. Never arrive to.");
C("H", "He was born ___ the 5th of June.", ["on", "in", "at"], "Fecha: on.", "Date: on.");
C("H", "She lives ___ 24 King Street.", ["at", "on", "in"], "Dirección con número: at.", "Address with a number: at.");
C("H", "The museum is open ___ the evenings.", ["in", "on", "at"], "In the evening(s).", "In the evening(s).");
C("H", "I always feel tired ___ Monday mornings.", ["on", "in", "at"], "Día + parte del día: on.", "Day + part of the day: on.");
C("H", "Let's meet ___ the end of the film.", ["at", "in", "on"], "At the end (of) = al final de.", "At the end (of) = when it finishes.");
C("H", "I met him ___ a party.", ["at", "in", "on"], "En un evento: at a party.", "At an event: at a party.");
T("H", "We'll go ___ Easter. (in / on / at)", ["at"], "Fiestas (el periodo): at Easter, at Christmas.", "Holidays (the period): at Easter, at Christmas.");
T("H", "I'll see you ___ ten days. (in / on / at)", ["in"], "Dentro de diez días: in ten days.", "Ten days from now: in ten days.");
T("H", "She's ___ hospital with a broken leg. (in / at)", ["in"], "Ingresada: in hospital.", "As a patient: in hospital.");
T("H", "My flat is ___ the top floor. (in / on / at)", ["on"], "Piso: on.", "Floor: on.");
T("H", "They got married ___ the summer of 2019. (in / on / at)", ["in"], "Estación: in.", "Season: in.");
E("H", "I'll call you in Christmas Day.", "in", "Un día concreto: on Christmas Day.", "A specific day: on Christmas Day.");
E("H", "We arrived to the hotel late.", "to", "Arrive at + edificio: arrived at the hotel.", "Arrive at + building: arrived at the hotel.");
E("H", "The meeting is in Tuesday afternoon.", "in", "Día + parte del día: on Tuesday afternoon.", "Day + part of the day: on Tuesday afternoon.");
P("H", ["I'll be back in an hour.", "I'll be back on an hour.", "I'll be back at an hour."], "Dentro de una hora: in an hour.", "One hour from now: in an hour.");
P("H", ["She lives at 10 Downing Street.", "She lives on 10 Downing Street.", "She lives in 10 Downing Street."], "Dirección con número: at.", "Address with a number: at.");
O("H", "We got to the airport at midnight.", "Got to + sitio; at + midnight.", "Got to + place; at + midnight.");
R("H", "I was born at 1999. (Correct the sentence.)", ["I was born in 1999."], "Año: in.", "Year: in.");

// ================= FREQUENCY ADVERBS =================
topic("frequency-adverbs", "Always, usually, never: how often", "Always, usually, often, sometimes, hardly ever, never, and where they go in the sentence.",
  [
    "Las palabras: **always** (siempre, 100 %) → **usually** → **often** → **sometimes** → **hardly ever** → **never** (nunca, 0 %). || I **always** have breakfast. || She **never** drinks coffee.",
    "Dónde van: **antes** del verbo normal, pero **después** de be (am / is / are). || I **usually get** up at seven. || He **is always** late. (~~He always is late.~~) || We **often go** out.",
    "Con auxiliares: entre el auxiliar y el verbo: **don't / can / have** + adverbio + verbo. || I **don't often** eat meat. || She **can never** remember my name. || Do you **usually** walk?",
    "Never ya es negativo: **no** se pone not con never. || I **never** go there. (~~I don't never go there.~~) || He **is never** at home.",
    "Expresiones al final: **every day**, **once a week**, **twice a month**, **three times a year** van al **final**. Para preguntar: **How often**...? || I go swimming **twice a week**. || **How often** do you go?",
  ],
  [
    "The words: **always** (100 %) → **usually** → **often** → **sometimes** → **hardly ever** → **never** (0 %). || I **always** have breakfast. || She **never** drinks coffee.",
    "Where they go: **before** a normal verb, but **after** be (am / is / are). || I **usually get** up at seven. || He **is always** late. (~~He always is late.~~) || We **often go** out.",
    "With helper verbs: between the helper verb and the verb: **don't / can / have** + adverb + verb. || I **don't often** eat meat. || She **can never** remember my name. || Do you **usually** walk?",
    "Never is already negative: **don't** add not with never. || I **never** go there. (~~I don't never go there.~~) || He **is never** at home.",
    "Expressions at the end: **every day**, **once a week**, **twice a month**, **three times a year** go at the **end**. To ask: **How often**...? || I go swimming **twice a week**. || **How often** do you go?",
  ]);
C("E", "I ___ get up early. I'm never late.", ["always", "never", "hardly ever"], "Nunca llegas tarde porque siempre madrugas: always.", "You're never late because you always get up early: always.");
C("E", "She ___ drinks coffee. She hates it.", ["never", "always", "usually"], "Lo odia: never.", "She hates it: never.");
C("E", "We ___ go to the cinema, about once a month.", ["sometimes", "always", "never"], "Una vez al mes: sometimes.", "Once a month: sometimes.");
C("E", "He ___ late.", ["is always", "always is", "always"], "Con be, el adverbio va después: is always.", "With be, the adverb goes after: is always.");
C("E", "I ___ to school.", ["usually walk", "walk usually", "usually walks"], "Antes del verbo normal: usually walk.", "Before a normal verb: usually walk.");
C("E", "They ___ at home on Sundays.", ["are often", "often are", "often"], "Con be, después: are often.", "With be, after it: are often.");
C("E", "___ do you go to the gym?", ["How often", "How many", "How much"], "Para preguntar la frecuencia: How often.", "To ask about frequency: How often.");
C("E", "I go swimming twice ___ week.", ["a", "the", "in"], "Twice a week.", "Twice a week.");
T("E", "I ___ (always / have) breakfast at eight.", ["always have"], "Adverbio antes del verbo: always have.", "Adverb before the verb: always have.");
T("E", "She ___ (be / usually) tired after work.", ["is usually"], "Con be, después: is usually.", "With be, after it: is usually.");
T("E", "We ___ (never / eat) meat.", ["never eat"], "Antes del verbo: never eat.", "Before the verb: never eat.");
T("E", "He ___ (be / never) late.", ["is never"], "Con be, después: is never.", "With be, after it: is never.");
T("E", "They ___ (sometimes / play) tennis.", ["sometimes play"], "Antes del verbo: sometimes play.", "Before the verb: sometimes play.");
E("E", "How much do you go to the gym?", "much", "La frecuencia se pregunta con How often.", "Ask about frequency with How often.");
E("E", "He is often at home and he always have dinner at nine.", "have", "He: always has dinner.", "He: always has dinner.");
P("E", ["She is always happy.", "She always is happy.", "Always she is happy."], "Con be: is always.", "With be: is always.");
P("E", ["I usually go to bed at eleven.", "I go usually to bed at eleven.", "I go to bed usually at eleven."], "Antes del verbo: usually go.", "Before the verb: usually go.");
O("E", "I always have breakfast at home.", "Sujeto + always + verbo.", "Subject + always + verb.");
M("E", ["Always means", "Never means", "Sometimes means"], ["every time.", "not one time.", "some of the time."], "Always = siempre, never = nunca, sometimes = a veces.", "Always = every time, never = not once, sometimes = some of the time.");
R("E", "I go to the gym. (Add often.)", ["I often go to the gym."], "Antes del verbo: I often go.", "Before the verb: I often go.");

C("M", "I ___ eat meat.", ["hardly ever", "don't hardly ever", "hardly ever don't"], "Hardly ever ya es casi negativo: sin don't.", "Hardly ever is already almost negative: no don't.");
C("M", "She ___ remember my name.", ["can never", "never can", "can't never"], "Con can: can + never + verbo.", "With can: can + never + verb.");
C("M", "___ you usually walk to work?", ["Do", "Are", "Does"], "Walk es un verbo normal con you: Do you usually walk...?", "Walk is a normal verb with you: Do you usually walk...?");
C("M", "We ___ been to Paris.", ["have never", "never have", "haven't never"], "Con have: have + never + participio. Nunca haven't never.", "With have: have + never + participle. Never haven't never.");
C("M", "How often ___ she go to the gym?", ["does", "is", "do"], "How often + does + she + go.", "How often + does + she + go.");
C("M", "I visit my grandparents ___ a month.", ["once", "one", "one time"], "Una vez = once.", "One time = once.");
C("M", "He's ___ in a good mood in the morning.", ["hardly ever", "hardly ever not", "ever hardly"], "Con be, después: is hardly ever.", "With be, after it: is hardly ever.");
C("M", "They ___ late for class.", ["are often", "often are", "do often"], "Con be, después: are often.", "With be, after it: are often.");
C("M", "I ___ watch TV in the evening, but not every day.", ["often", "always", "never"], "No todos los días pero mucho: often.", "Not every day, but a lot: often.");
T("M", "She ___ (not / usually / drive) to work.", ["doesn't usually drive", "does not usually drive"], "Doesn't + usually + drive.", "Doesn't + usually + drive.");
T("M", "I ___ (can / always / find) a seat on the train.", ["can always find"], "Can + always + find.", "Can + always + find.");
T("M", "My brother ___ (hardly ever / be) at home.", ["is hardly ever"], "Con be, después: is hardly ever.", "With be, after it: is hardly ever.");
T("M", "We go to the beach three ___ a year. (time)", ["times"], "Three times a year.", "Three times a year.");
T("M", "___ do you see your friends? (how + frequency)", ["How often"], "How often = con qué frecuencia.", "How often = how many times.");
E("M", "She never doesn't eat breakfast.", "doesn't", "Never ya es negativo: She never eats breakfast.", "Never is already negative: She never eats breakfast.");
E("M", "I go to the dentist twice in year.", "in", "Twice a year.", "Twice a year.");
E("M", "My friends often comes to my house.", "comes", "My friends = they: often come.", "My friends = they: often come.");
P("M", ["Do you often go out?", "Do often you go out?", "Often do you go out?"], "Do + sujeto + often + verbo.", "Do + subject + often + verb.");
O("M", "We hardly ever watch TV.", "Sujeto + hardly ever + verbo.", "Subject + hardly ever + verb.");
R("M", "He is late. (Add never.)", ["He is never late.", "He's never late."], "Con be: is never.", "With be: is never.");

C("H", "Have you ___ been to Japan?", ["ever", "never", "always"], "En preguntas: Have you ever...? (alguna vez).", "In questions: Have you ever...?");
C("H", "I ___ wake up before seven at weekends.", ["rarely", "rare", "rarely don't"], "Rarely = casi nunca (ya es negativo).", "Rarely = almost never (already negative).");
C("H", "She's ___ on time. It's really annoying.", ["never", "always", "usually"], "Es molesto: nunca llega a tiempo.", "It's annoying: she's never on time.");
C("H", "I see him ___ week.", ["every", "all", "each of"], "Every week = cada semana.", "Every week.");
C("H", "How ___ do the buses run?", ["often", "much", "many"], "Frecuencia: How often.", "Frequency: How often.");
C("H", "You should ___ wear a seatbelt.", ["always", "ever", "hardly"], "Should + always + verbo.", "Should + always + verb.");
C("H", "I ___ my phone at home.", ["often forget", "forget often", "am often forget"], "Antes del verbo normal: often forget.", "Before a normal verb: often forget.");
C("H", "They ___ in the same place on holiday.", ["don't usually stay", "don't stay usually", "aren't usually stay"], "Don't + usually + stay.", "Don't + usually + stay.");
C("H", "We ___ argue, maybe once a year.", ["hardly ever", "often", "always"], "Una vez al año: hardly ever.", "Once a year: hardly ever.");
T("H", "I ___ (hardly ever / have) time to read.", ["hardly ever have"], "Antes del verbo: hardly ever have.", "Before the verb: hardly ever have.");
T("H", "Why ___ you ___ (always / be) so late?", ["are / always"], "Pregunta con be: Why are you always...?", "A question with be: Why are you always...?");
T("H", "She ___ (never / can / say) no.", ["can never say"], "Can + never + say.", "Can + never + say.");
T("H", "I have dinner with my family ___ a week. (2 times, one word)", ["twice"], "Dos veces = twice.", "Two times = twice.");
T("H", "Have you ___ (ever / see) a ghost?", ["ever seen"], "Have + ever + participio: ever seen.", "Have + ever + participle: ever seen.");
E("H", "I am never agree with him.", "am", "Agree es un verbo: I never agree.", "Agree is a verb: I never agree.");
E("H", "I play football three time a week.", "time", "Three times (plural).", "Three times (plural).");
E("H", "My sister hardly never calls me.", "never", "Es hardly ever (casi nunca).", "It's hardly ever.");
P("H", ["I'm always hungry after school.", "I always am hungry after school.", "I'm hungry always after school."], "Con be: I'm always.", "With be: I'm always.");
P("H", ["How often do you check your phone?", "How often you check your phone?", "How much often do you check your phone?"], "How often + do + you + verbo.", "How often + do + you + verb.");
O("H", "She doesn't usually work on Fridays.", "Doesn't + usually + work.", "Doesn't + usually + work.");
R("H", "I don't eat sweets. (Use hardly ever.)", ["I hardly ever eat sweets."], "Hardly ever va sin don't.", "Hardly ever goes without don't.");

// ================= COMPARATIVES =================
topic("comparatives", "Bigger, more expensive, the best", "Comparatives and superlatives: -er / more, the -est / the most, better and worse, as ... as.",
  [
    "Adjetivos cortos (una sílaba): + **-er** y **the -est**. || tall → **taller** → **the tallest** || cheap → **cheaper** → **the cheapest**",
    "Ortografía: big → **bigger** (dobla la letra), nice → **nicer** (solo -r), happy → **happier** (la y pasa a i). || My room is **bigger** than yours. || She's **happier** now.",
    "Adjetivos largos (dos sílabas o más): **more** y **the most**. || expensive → **more expensive** → **the most expensive** || Maths is **more difficult** than English. || (~~more tall~~, ~~expensiver~~)",
    "Irregulares: good → **better** → **the best**; bad → **worse** → **the worst**; far → **further** → **the furthest**. || This film is **better** than the book. || It's **the worst** day of my life.",
    "Than y the: comparativo + **than** (que); superlativo con **the** y normalmente **in** + un lugar o grupo. || She's taller **than** me. || He's **the** tallest **in** the class. || (~~more taller~~, ~~taller that me~~)",
    "Igual o menos: **as + adjetivo + as** = tan... como; **not as ... as** = menos... que. || He's **as** tall **as** his dad. || The train is**n't as** fast **as** the plane.",
  ],
  [
    "Short adjectives (one syllable): + **-er** and **the -est**. || tall → **taller** → **the tallest** || cheap → **cheaper** → **the cheapest**",
    "Spelling: big → **bigger** (double letter), nice → **nicer** (just -r), happy → **happier** (y becomes i). || My room is **bigger** than yours. || She's **happier** now.",
    "Long adjectives (two syllables or more): **more** and **the most**. || expensive → **more expensive** → **the most expensive** || Maths is **more difficult** than English. || (~~more tall~~, ~~expensiver~~)",
    "Irregular: good → **better** → **the best**; bad → **worse** → **the worst**; far → **further** → **the furthest**. || This film is **better** than the book. || It's **the worst** day of my life.",
    "Than and the: comparative + **than**; superlative with **the** and usually **in** + a place or group. || She's taller **than** me. || He's **the** tallest **in** the class. || (~~more taller~~, ~~taller that me~~)",
    "The same or less: **as + adjective + as** = equal; **not as ... as** = less. || He's **as** tall **as** his dad. || The train is**n't as** fast **as** the plane.",
  ]);
C("E", "My brother is ___ than me.", ["taller", "more tall", "tallest"], "Tall es corto: taller than.", "Tall is short: taller than.");
C("E", "This is ___ house in the street.", ["the oldest", "older", "the most old"], "Superlativo de old: the oldest.", "Superlative of old: the oldest.");
C("E", "A car is ___ than a bike.", ["more expensive", "expensiver", "most expensive"], "Expensive es largo: more expensive.", "Expensive is long: more expensive.");
C("E", "This test is ___ than the last one.", ["easier", "more easy", "easyer"], "Easy: la y pasa a i, easier.", "Easy: y becomes i, easier.");
C("E", "Your house is ___ than mine.", ["bigger", "biger", "more big"], "Big dobla la g: bigger.", "Big doubles the g: bigger.");
C("E", "She is ___ student in the class.", ["the best", "the better", "the goodest"], "Superlativo de good: the best.", "Superlative of good: the best.");
C("E", "Today is ___ than yesterday.", ["hotter", "hoter", "more hot"], "Hot dobla la t: hotter.", "Hot doubles the t: hotter.");
C("E", "I'm older ___ my sister.", ["than", "that", "as"], "Comparativo + than.", "Comparative + than.");
T("E", "Elephants are ___ (big) than horses.", ["bigger"], "Big → bigger.", "Big → bigger.");
T("E", "Madrid is ___ (large) than Seville.", ["larger"], "Large termina en e: solo -r, larger.", "Large ends in e: just -r, larger.");
T("E", "This is ___ (good) pizza in town.", ["the best"], "Good → the best.", "Good → the best.");
T("E", "English is ___ (easy) than Chinese.", ["easier"], "Easy → easier.", "Easy → easier.");
T("E", "My phone is ___ (expensive) than yours.", ["more expensive"], "Expensive es largo: more expensive.", "Expensive is long: more expensive.");
E("E", "She is more tall than her mum.", "more", "Tall es corto: taller (sin more).", "Tall is short: taller (no more).");
E("E", "He is taller that me.", "that", "Comparativo + than.", "Comparative + than.");
P("E", ["It's the biggest city in Spain.", "It's the bigger city in Spain.", "It's the most big city in Spain."], "Superlativo: the biggest.", "Superlative: the biggest.");
P("E", ["My car is faster than yours.", "My car is more fast than yours.", "My car is fastest than yours."], "Fast es corto: faster than.", "Fast is short: faster than.");
O("E", "My sister is younger than me.", "Younger + than.", "Younger + than.");
M("E", ["big", "good", "beautiful"], ["bigger", "better", "more beautiful"], "Big → bigger, good → better (irregular), beautiful → more beautiful.", "Big → bigger, good → better (irregular), beautiful → more beautiful.");
R("E", "Tom is 1.80 m. Ana is 1.70 m. (Tom is ... tall)", ["Tom is taller than Ana."], "Tom is taller than Ana.", "Tom is taller than Ana.");

C("M", "This film is ___ than the first one.", ["worse", "badder", "more bad"], "Bad es irregular: worse.", "Bad is irregular: worse.");
C("M", "It's ___ day of the year.", ["the hottest", "the hotter", "hottest"], "Superlativo con the: the hottest.", "Superlative with the: the hottest.");
C("M", "Who is ___ person in your family?", ["the funniest", "the funnier", "the most funny"], "Funny: y → i, the funniest.", "Funny: y → i, the funniest.");
C("M", "My new job is ___ than my old one.", ["more interesting", "interestinger", "most interesting"], "Interesting es largo: more interesting.", "Interesting is long: more interesting.");
C("M", "Is Paris ___ from here than London?", ["further", "more far", "farer"], "Far es irregular: further.", "Far is irregular: further.");
C("M", "He's ___ tall as his father.", ["as", "so", "than"], "Tan... como: as tall as.", "Equal: as tall as.");
C("M", "This bag isn't ___ heavy as that one.", ["as", "than", "more"], "Not as ... as.", "Not as ... as.");
C("M", "She's the most intelligent person ___ the world.", ["in", "of", "at"], "Superlativo + in + lugar.", "Superlative + in + place.");
C("M", "That was ___ meal I've ever had!", ["the worst", "the baddest", "worse"], "Bad → the worst.", "Bad → the worst.");
T("M", "Her English is ___ (good) than mine.", ["better"], "Good → better.", "Good → better.");
T("M", "This is ___ (beautiful) beach in the country.", ["the most beautiful"], "Beautiful es largo: the most beautiful.", "Beautiful is long: the most beautiful.");
T("M", "Today I feel ___ (bad) than yesterday.", ["worse"], "Bad → worse.", "Bad → worse.");
T("M", "He's ___ (happy) person I know.", ["the happiest"], "Happy → the happiest.", "Happy → the happiest.");
T("M", "The train is ___ (fast) than the bus.", ["faster"], "Fast → faster.", "Fast → faster.");
E("M", "This is the most cheap hotel in town.", "most", "Cheap es corto: the cheapest.", "Cheap is short: the cheapest.");
E("M", "My dog is more bigger than yours.", "more", "Nunca more + -er: bigger.", "Never more + -er: bigger.");
P("M", ["She's as clever as her brother.", "She's as clever than her brother.", "She's so clever as her brother."], "As ... as.", "As ... as.");
P("M", ["Which is the longest river in the world?", "Which is the longer river in the world?", "Which is the most long river in the world?"], "Superlativo: the longest.", "Superlative: the longest.");
O("M", "It's the most expensive restaurant in town.", "The most + adjetivo largo + in.", "The most + long adjective + in.");
R("M", "My brother is older than me. (Start: I am...)", ["I am younger than my brother.", "I'm younger than my brother."], "Lo contrario de older: younger.", "The opposite of older: younger.");

C("H", "The more you practise, the ___ you get.", ["better", "best", "good"], "The more..., the + comparativo: the better.", "The more..., the + comparative: the better.");
C("H", "It's getting ___.", ["colder and colder", "more and more cold", "colder and more cold"], "Cada vez más: comparativo + and + comparativo.", "More and more: comparative + and + comparative.");
C("H", "She's much ___ than I thought.", ["nicer", "more nice", "nicest"], "Much + comparativo: much nicer.", "Much + comparative: much nicer.");
C("H", "This is ___ interesting book I've ever read.", ["the least", "less", "the less"], "Lo contrario de the most: the least.", "The opposite of the most: the least.");
C("H", "He's not as ___ as he looks.", ["strong", "stronger", "strongest"], "As + adjetivo normal + as.", "As + plain adjective + as.");
C("H", "This exam was ___ than I expected.", ["easier", "more easier", "easiest"], "Easy → easier, sin more.", "Easy → easier, no more.");
C("H", "He drives ___ than his brother.", ["more carefully", "carefullier", "more careful"], "Con un adverbio (-ly): more carefully.", "With an adverb (-ly): more carefully.");
C("H", "It's one of ___ places in the world.", ["the most beautiful", "the more beautiful", "most beautiful"], "One of the + superlativo.", "One of the + superlative.");
C("H", "My room is ___ smaller than yours.", ["a bit", "a bit of", "very"], "A bit / much + comparativo. Very no va con comparativos.", "A bit / much + comparative. Very doesn't go with comparatives.");
T("H", "My new flat is ___ (far) from work than the old one.", ["further", "farther"], "Far → further / farther.", "Far → further / farther.");
T("H", "This is ___ (bad) film I've ever seen.", ["the worst"], "Bad → the worst.", "Bad → the worst.");
T("H", "Could you speak ___ (slowly), please?", ["more slowly"], "Adverbio en -ly: more slowly.", "An -ly adverb: more slowly.");
T("H", "She's ___ (clever) girl in her class.", ["the cleverest", "the most clever"], "Clever acepta las dos: the cleverest / the most clever.", "Clever takes both: the cleverest / the most clever.");
T("H", "The weather is getting ___ (bad) and ___ (bad).", ["worse / worse"], "Cada vez peor: worse and worse.", "More and more bad: worse and worse.");
E("H", "This is the better pizza I've ever eaten.", "better", "Superlativo: the best pizza.", "Superlative: the best pizza.");
E("H", "Your bag is heavier as mine.", "as", "Comparativo + than: heavier than.", "Comparative + than: heavier than.");
E("H", "She runs more fast than me.", "more", "Fast es corto: faster.", "Fast is short: faster.");
P("H", ["He's much taller than me.", "He's very taller than me.", "He's more taller than me."], "Much + comparativo.", "Much + comparative.");
P("H", ["It's the oldest building in the city.", "It's the most old building in the city.", "It's oldest building in the city."], "The oldest + in.", "The oldest + in.");
O("H", "The film was better than I expected.", "Better + than.", "Better + than.");
R("H", "The bus isn't as fast as the train. (Use faster.)", ["The train is faster than the bus."], "Not as fast as = el otro es faster.", "Not as fast as = the other one is faster.");

save(process.argv[2]);
